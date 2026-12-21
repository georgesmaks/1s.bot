import type { FunctionDeclaration } from "firebase/ai";
import { sanitizeAssistantText } from "@/lib/assistant-context";

export type AssistantToolResult =
  | { ok: true; data: unknown }
  | { ok: false; error: string };

const TOOL_OUTPUT_LIMIT = 1_500;
const ARGUMENT_LIMIT = 2_048;
const SECRET_QUERY_PARAMETER = /(api[_-]?key|access[_-]?token|token|secret|password|authorization|signature|credential|session)/i;

export const assistantToolDeclarations: FunctionDeclaration[] = [
  {
    name: "inspect_public_endpoint",
    description:
      "Inspect a public HTTP or HTTPS endpoint with SYN's safe API Inspector. Use only when the user explicitly asks to inspect or test an endpoint. Do not include credentials or secret query parameters.",
    parameters: {
      type: "object",
      properties: {
        url: {
          type: "string",
          description: "An absolute public HTTP or HTTPS endpoint URL without embedded credentials or secret query parameters.",
        },
      },
      required: ["url"],
    },
  },
  {
    name: "list_supported_providers",
    description:
      "List SYN's supported API providers and their public capabilities. This does not validate a key or access private account data.",
  },
  {
    name: "check_syn_service_health",
    description:
      "Read the public SYN application health endpoint. Use this to verify whether the SYN API Check service is responding.",
  },
];

function isRecord(value: unknown): value is Record<string, unknown> {
  return Boolean(value) && typeof value === "object" && !Array.isArray(value);
}

function safeText(value: unknown, limit = 240): string | undefined {
  if (typeof value !== "string") return undefined;
  return sanitizeAssistantText(value, limit);
}

function boundedData(data: unknown): unknown {
  const serialized = JSON.stringify(data);
  if (serialized.length <= TOOL_OUTPUT_LIMIT) return data;
  return {
    truncated: true,
    preview: serialized.slice(0, TOOL_OUTPUT_LIMIT - 100),
  };
}

function validateEndpointUrl(value: unknown): string | null {
  if (typeof value !== "string" || !value.trim() || value.length > ARGUMENT_LIMIT) return null;
  try {
    const url = new URL(value);
    if (url.protocol !== "http:" && url.protocol !== "https:") return null;
    if (url.username || url.password) return null;
    if (url.hostname === "localhost" || url.hostname.endsWith(".localhost") ||
        url.hostname.endsWith(".local") || url.hostname.endsWith(".internal")) return null;
    for (const key of url.searchParams.keys()) {
      if (SECRET_QUERY_PARAMETER.test(key)) return null;
    }
    return url.toString();
  } catch {
    return null;
  }
}

function normalizeInspectorResult(value: unknown): unknown {
  if (!isRecord(value)) return { status: "error", summary: "SYN returned an invalid inspection result." };
  const http = isRecord(value.http) ? value.http : {};
  const security = isRecord(value.security) ? value.security : {};
  const response = isRecord(value.response) ? value.response : {};
  const checks = Array.isArray(value.checks) ? value.checks.slice(0, 8) : [];

  return {
    status: safeText(value.status, 24) ?? "unknown",
    summary: safeText(value.summary, 240) ?? "The inspection completed without a summary.",
    http: {
      status: typeof http.status === "number" ? http.status : null,
      statusText: safeText(http.statusText, 80) ?? "",
      ok: typeof http.ok === "boolean" ? http.ok : false,
      durationMs: typeof http.durationMs === "number" ? http.durationMs : null,
      contentType: safeText(http.contentType, 100) ?? null,
    },
    security: {
      https: typeof security.https === "boolean" ? security.https : false,
      redirects: typeof security.redirects === "number" ? security.redirects : 0,
    },
    response: {
      kind: safeText(response.kind, 24) ?? "unknown",
      validJson: typeof response.validJson === "boolean" ? response.validJson : null,
      topLevelKeys: Array.isArray(response.topLevelKeys)
        ? response.topLevelKeys
            .filter((item): item is string => typeof item === "string" && !/(api[_-]?key|token|secret|password|authorization|credential|cookie)/i.test(item))
            .slice(0, 20)
            .map((item) => safeText(item, 60) ?? "")
        : [],
    },
    checks: checks.map((item) => {
      const check = isRecord(item) ? item : {};
      return {
        name: safeText(check.name, 80) ?? "Check",
        status: safeText(check.status, 24) ?? "unknown",
        detail: safeText(check.detail, 180) ?? "",
      };
    }),
  };
}

function normalizeProviders(value: unknown): unknown {
  if (!isRecord(value) || !Array.isArray(value.providers)) {
    return { providers: [], message: "SYN did not return a provider catalog." };
  }
  return {
    providers: value.providers.slice(0, 20).flatMap((item) => {
      if (!isRecord(item)) return [];
      const id = safeText(item.id, 48);
      const name = safeText(item.name, 80);
      if (!id || !name) return [];
      return [{
        id,
        name,
        description: safeText(item.description, 200) ?? "",
        capabilities: Array.isArray(item.capabilities)
          ? item.capabilities.filter((capability): capability is string => typeof capability === "string").slice(0, 10).map((capability) => safeText(capability, 60) ?? "")
          : [],
      }];
    }),
  };
}

function normalizeHealth(value: unknown): unknown {
  if (!isRecord(value)) return { status: "unknown", message: "SYN returned an invalid health response." };
  const checks = isRecord(value.checks) ? value.checks : {};
  return {
    status: safeText(value.status, 24) ?? "unknown",
    service: safeText(value.service, 80) ?? "unknown",
    checks: {
      application: safeText(checks.application, 24) ?? "unknown",
    },
  };
}

async function requestTool(path: string, init: RequestInit): Promise<AssistantToolResult> {
  try {
    const response = await fetch(path, {
      ...init,
      cache: "no-store",
      credentials: "omit",
      signal: AbortSignal.timeout(15_000),
    });
    if (!response.ok) {
      return { ok: false, error: `SYN tool endpoint returned HTTP ${response.status}.` };
    }
    const data: unknown = await response.json().catch(() => null);
    if (data === null) return { ok: false, error: "SYN tool endpoint returned an invalid response." };
    return { ok: true, data };
  } catch {
    return { ok: false, error: "SYN tool request failed. Check the connection and retry." };
  }
}

export async function executeAssistantTool(name: string, args: unknown): Promise<AssistantToolResult> {
  if (name === "inspect_public_endpoint") {
    const input = isRecord(args) ? args : {};
    const url = validateEndpointUrl(input.url);
    if (!url) return { ok: false, error: "The endpoint URL is invalid or contains credentials or secret query parameters." };
    const result = await requestTool("/api/check", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ url }),
    });
    if (!result.ok) return result;
    return { ok: true, data: boundedData(normalizeInspectorResult(result.data)) };
  }

  if (name === "list_supported_providers") {
    if (isRecord(args) && Object.keys(args).length > 0) {
      return { ok: false, error: "This tool does not accept arguments." };
    }
    const result = await requestTool("/api/providers", { method: "GET" });
    return result.ok
      ? { ok: true, data: boundedData(normalizeProviders(result.data)) }
      : result;
  }

  if (name === "check_syn_service_health") {
    if (isRecord(args) && Object.keys(args).length > 0) {
      return { ok: false, error: "This tool does not accept arguments." };
    }
    const result = await requestTool("/api/health", { method: "GET" });
    return result.ok
      ? { ok: true, data: boundedData(normalizeHealth(result.data)) }
      : result;
  }

  return { ok: false, error: "This assistant tool is not available." };
}
