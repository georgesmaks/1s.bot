"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import { usePathname } from "next/navigation";

export type AssistantFact = string | number | boolean;

export interface AssistantPageContext {
  pathname: string;
  title: string;
  summary: string;
  facts: Record<string, AssistantFact>;
}

export type AssistantPageContextInput = {
  pathname?: unknown;
  title?: unknown;
  summary?: unknown;
  facts?: unknown;
};

type AssistantContextValue = {
  pageContext: AssistantPageContext;
  publish: (context: AssistantPageContextInput) => void;
};

const SECRET_FIELD = /(api[_-]?key|token|secret|password|authorization|cookie|credential|private|prompt|rawbody|responsebody|recordvalue)/i;
const SECRET_VALUE = /\b(?:Bearer|Basic)\s+[A-Za-z0-9._~+/-]+=*|\b(?:sk-(?:ant-|or-)?|gsk_|xai-|hf_)[A-Za-z0-9_-]{12,}|\bAIza[A-Za-z0-9_-]{20,}|\beyJ[A-Za-z0-9_-]{20,}\.[A-Za-z0-9_-]{10,}\.[A-Za-z0-9_-]{10,}\b/gi;
const MAX_CONTEXT_CHARS = 1_200;

function sanitizeText(value: unknown, limit: number): string {
  if (typeof value !== "string") return "";
  return value
    .replace(/https?:\/\/[^\s?#]+(?:\?[^\s#]*)?(?:#[^\s]*)?/gi, (url) => {
      try {
        const parsed = new URL(url);
        return parsed.origin + parsed.pathname;
      } catch {
        return "[redacted URL]";
      }
    })
    .replace(SECRET_VALUE, "[redacted]")
    .slice(0, limit);
}

export function sanitizeAssistantText(value: string, limit = 4_000): string {
  return sanitizeText(value, limit).replace(
    /(["']?(?:api[_-]?key|access[_-]?token|token|secret|password|authorization|client_secret)["']?\s*[:=]\s*["']?)([^"'&\s,}]+)/gi,
    "$1[redacted]",
  );
}

function routeDetails(pathname: string): { title: string; summary: string } {
  if (pathname === "/") return { title: "API Check", summary: "SYN home dashboard for inspecting public API endpoints and navigating developer diagnostics." };
  if (pathname.startsWith("/developers/api-inspector")) return { title: "API Inspector", summary: "Inspect a public HTTP or HTTPS endpoint, review its response status, latency, format and security checks." };
  if (pathname.startsWith("/developers")) return { title: "Developer Tools", summary: "Developer utilities for inspecting API endpoints and working with SYN diagnostics." };
  if (pathname.startsWith("/providers")) return { title: "Providers", summary: "Manage AI provider selections, validate credentials manually and discover supported provider capabilities." };
  if (pathname.startsWith("/playground")) return { title: "AI Playground", summary: "Run controlled prompts against a selected AI provider and model; credentials are handled by the provider form, not Ask Syn." };
  if (pathname.startsWith("/status")) return { title: "Service Status", summary: "Review the public SYN service health endpoint and current diagnostic status." };
  if (pathname.startsWith("/docs")) return { title: "Documentation", summary: "Read SYN API Check documentation, setup guidance and supported workflows." };
  if (pathname.startsWith("/dns")) return { title: "DNS Manager", summary: "Review DNSHE zones and DNS records through the read-only DNS management integration." };
  if (pathname.startsWith("/privacy")) return { title: "Privacy & Security", summary: "Review how SYN handles credentials, requests, diagnostic data and account security." };
  if (pathname.startsWith("/faq")) return { title: "FAQ", summary: "Find answers to common questions about SYN API Check and its integrations." };
  if (pathname.startsWith("/about")) return { title: "About SYN", summary: "Learn about SYN API Check, its purpose and developer diagnostic capabilities." };
  return { title: "SYN API Check", summary: "SYN API Check developer diagnostics. Ask Syn can explain available features and safe read-only checks." };
}

export function getDefaultAssistantPageContext(pathname: string): AssistantPageContext {
  const normalizedPath = typeof pathname === "string" && pathname.startsWith("/") ? pathname.slice(0, 120) : "/";
  const details = routeDetails(normalizedPath);
  return sanitizeAssistantContext({
    pathname: normalizedPath,
    title: details.title,
    summary: details.summary,
    facts: {},
  });
}

export function sanitizeAssistantContext(input: AssistantPageContextInput): AssistantPageContext {
  const facts: Record<string, AssistantFact> = {};
  if (input.facts && typeof input.facts === "object" && !Array.isArray(input.facts)) {
    for (const [key, value] of Object.entries(input.facts).slice(0, 24)) {
      if (SECRET_FIELD.test(key)) continue;
      if (typeof value === "string") {
        facts[key.slice(0, 48)] = sanitizeText(value, 180);
      } else if (typeof value === "number" && Number.isFinite(value)) {
        facts[key.slice(0, 48)] = value;
      } else if (typeof value === "boolean") {
        facts[key.slice(0, 48)] = value;
      }
      if (Object.keys(facts).length >= 8) break;
    }
  }

  const context: AssistantPageContext = {
    pathname: sanitizeText(input.pathname ?? "/", 120) || "/",
    title: sanitizeText(input.title ?? "SYN API Check", 80) || "SYN API Check",
    summary: sanitizeText(input.summary ?? "SYN API Check developer diagnostics.", 240),
    facts,
  };

  while (JSON.stringify(context).length > MAX_CONTEXT_CHARS && Object.keys(context.facts).length > 0) {
    const lastKey = Object.keys(context.facts).at(-1);
    if (lastKey) delete context.facts[lastKey];
  }
  if (JSON.stringify(context).length > MAX_CONTEXT_CHARS) {
    context.summary = context.summary.slice(0, Math.max(40, MAX_CONTEXT_CHARS - JSON.stringify({ ...context, summary: "" }).length));
  }
  return context;
}


function recordOf(value: unknown): Record<string, unknown> {
  return value && typeof value === "object" && !Array.isArray(value) ? value as Record<string, unknown> : {};
}

function safeCount(value: unknown): number {
  return typeof value === "number" && Number.isFinite(value) && value >= 0 ? Math.min(100_000, Math.floor(value)) : 0;
}

function safeEndpointReference(value: unknown): string {
  if (typeof value !== "string" || value.length > 2_048) return "No endpoint selected";
  try {
    const url = new URL(value);
    if ((url.protocol !== "http:" && url.protocol !== "https:") || url.username || url.password) return "No public endpoint selected";
    return url.origin + url.pathname;
  } catch {
    return "No valid endpoint selected";
  }
}

export function buildInspectorContext(url: unknown, result: unknown): AssistantPageContextInput {
  const inspection = recordOf(result);
  const http = recordOf(inspection.http);
  const security = recordOf(inspection.security);
  const checks = Array.isArray(inspection.checks) ? inspection.checks : [];
  const status = typeof inspection.status === "string" && ["healthy", "warning", "error"].includes(inspection.status)
    ? inspection.status
    : "not_run";
  return {
    facts: {
      endpoint: safeEndpointReference(url),
      inspectionStatus: status,
      ...(typeof http.status === "number" ? { httpStatus: http.status } : {}),
      ...(typeof http.durationMs === "number" ? { latencyMs: safeCount(http.durationMs) } : {}),
      ...(typeof security.https === "boolean" ? { https: security.https } : {}),
      ...(typeof security.redirects === "number" ? { redirects: safeCount(security.redirects) } : {}),
      ...(checks.length ? { checkCount: Math.min(checks.length, 20) } : {}),
    },
  };
}

export function buildProviderContext(provider: unknown, validated: boolean, modelCount: unknown): AssistantPageContextInput {
  return {
    facts: {
      provider: typeof provider === "string" ? provider.slice(0, 48) : "not_selected",
      validationStatus: validated ? "verified" : "not_verified",
      modelCount: safeCount(modelCount),
    },
  };
}

export function buildPlaygroundContext(
  provider: unknown,
  model: unknown,
  validated: boolean,
  hasOutput: boolean,
  busy: boolean,
): AssistantPageContextInput {
  return {
    facts: {
      provider: typeof provider === "string" ? provider.slice(0, 48) : "not_selected",
      model: typeof model === "string" ? model.slice(0, 100) : "not_selected",
      validated,
      hasOutput,
      busy,
    },
  };
}

export function buildDnsContext(
  authenticated: boolean,
  zoneCount: unknown,
  zoneSelected: boolean,
  recordCount: unknown,
  loading: boolean,
): AssistantPageContextInput {
  return {
    facts: {
      authenticated,
      zoneCount: safeCount(zoneCount),
      zoneSelected,
      recordCount: safeCount(recordCount),
      loading,
    },
  };
}

export function buildStatusContext(monitoringActive: boolean, officialSourceCount: unknown): AssistantPageContextInput {
  return {
    facts: {
      monitoringStatus: monitoringActive ? "active" : "not_active",
      officialSourceCount: safeCount(officialSourceCount),
    },
  };
}

const AssistantContext = createContext<AssistantContextValue | null>(null);

export function AssistantContextProvider({ children }: { children: ReactNode }) {
  const pathname = usePathname() || "/";
  const [published, setPublished] = useState<{ pathname: string; context: AssistantPageContextInput } | null>(null);
  const pageContext = useMemo(() => {
    const defaults = getDefaultAssistantPageContext(pathname);
    const dynamic = published?.pathname === pathname ? published.context : {};
    return sanitizeAssistantContext({ ...defaults, ...dynamic, pathname });
  }, [pathname, published]);
  const publish = useCallback((context: AssistantPageContextInput) => {
    const defaults = getDefaultAssistantPageContext(pathname);
    const safeContext = sanitizeAssistantContext({ ...defaults, ...context, pathname });
    setPublished({ pathname, context: safeContext });
  }, [pathname]);
  const value = useMemo(() => ({ pageContext, publish }), [pageContext, publish]);

  return <AssistantContext.Provider value={value}>{children}</AssistantContext.Provider>;
}

export function useAssistantPageContext(): AssistantPageContext {
  const value = useContext(AssistantContext);
  if (!value) throw new Error("useAssistantPageContext must be used inside AssistantContextProvider.");
  return value.pageContext;
}

export function usePublishAssistantContext(context: AssistantPageContextInput): void {
  const value = useContext(AssistantContext);
  if (!value) throw new Error("usePublishAssistantContext must be used inside AssistantContextProvider.");
  const publish = value.publish;
  useEffect(() => {
    publish(context);
  }, [publish, context]);
}
