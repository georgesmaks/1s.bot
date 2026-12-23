import { lookup as resolveDns } from "node:dns/promises";
import { request as httpRequest, type RequestOptions } from "node:http";
import { request as httpsRequest } from "node:https";
import { Readable } from "node:stream";
import { isIP } from "node:net";

export type CheckStatus = "healthy" | "warning" | "error";
export interface ApiCheckResult {
  url: string;
  checkedAt: string;
  status: CheckStatus;
  summary: string;
  http: {
    status: number | null; statusText: string; ok: boolean; durationMs: number;
    contentType: string | null; contentLength: string | null; server: string | null;
    poweredBy: string | null; cacheControl: string | null;
  };
  security: { https: boolean; tls: "https" | "not-applicable"; redirects: number };
  response: {
    kind: "json" | "text" | "empty" | "unknown"; preview: string;
    validJson: boolean | null; topLevelKeys: string[];
  };
  headers: Record<string, string>;
  checks: Array<{ name: string; status: CheckStatus; detail: string }>;
  error?: string;
}

const MAX_BODY_BYTES = 12_000;
const TIMEOUT_MS = 12_000;
const MAX_REDIRECTS = 3;
const REDIRECT_CODES = new Set([301, 302, 303, 307, 308]);

function isPrivateIpv4(ip: string): boolean {
  const octets = ip.split(".").map(Number);
  if (octets.length !== 4 || octets.some((n) => !Number.isInteger(n) || n < 0 || n > 255)) return true;
  const [a, b, c] = octets;
  return (
    a === 0 || a === 10 || a === 127 || a >= 224 ||
    (a === 100 && b >= 64 && b <= 127) ||
    (a === 169 && b === 254) ||
    (a === 172 && b >= 16 && b <= 31) ||
    (a === 192 && b === 168) ||
    (a === 192 && b === 0) ||
    (a === 192 && b === 2) ||
    (a === 192 && b === 88 && c === 99) ||
    (a === 198 && (b === 18 || b === 19)) ||
    (a === 198 && b === 51 && c === 100) ||
    (a === 203 && b === 0 && c === 113)
  );
}

function isPrivateIpv6(ip: string): boolean {
  const address = ip.toLowerCase().split("%")[0];
  if (address === "::" || address === "::1") return true;
  // Non-global unicast, link-local, unique-local, site-local and multicast.
  if (/^(fc|fd|fe[89ab]|fec[0-9a-f]|ff)/.test(address)) return true;

  // IPv4-mapped IPv6 must inherit the embedded IPv4 address policy.
  if (address.startsWith("::ffff:")) {
    const mapped = address.slice(7);
    if (isIP(mapped) === 4) return isPrivateIpv4(mapped);
    return true;
  }

  // Reject IPv4-compatible, NAT64 translation, deprecated 6to4 and
  // protocol-assignment space that can tunnel or represent non-public hosts.
  if (address.startsWith("::")) return true;
  if (/^64:ff9b:(?::|1:)/.test(address) || address.startsWith("2002:") || address.startsWith("5f00:")) return true;
  if (address.startsWith("2001:db8:") || address.startsWith("3fff:")) return true;

  // IANA 2001::/23 protocol-assignment block (includes Teredo and benchmarking).
  if (address.startsWith("2001:")) {
    const parts = address.split("::");
    const left = parts[0] ? parts[0].split(":") : [];
    const right = parts.length > 1 && parts[1] ? parts[1].split(":") : [];
    const second = left[1] ?? (left.length === 1 ? right[0] : undefined) ?? "0";
    const secondWord = Number.parseInt(second || "0", 16);
    if (Number.isFinite(secondWord) && secondWord <= 0x01ff) return true;
  }
  return false;
}

function isPublicAddress(ip: string): boolean {
  const family = isIP(ip);
  return family === 4 ? !isPrivateIpv4(ip) : family === 6 ? !isPrivateIpv6(ip) : false;
}

export function validateApiUrl(input: string): URL {
  const raw = input.trim();
  if (!raw || raw.length > 2048) throw new Error("Enter an API URL (maximum 2048 characters).");

  let url: URL;
  try {
    url = new URL(/^[a-z][a-z\d+.-]*:\/\//i.test(raw) ? raw : `https://${raw}`);
  } catch {
    throw new Error("That address is not a valid URL.");
  }

  if (!["http:", "https:"].includes(url.protocol)) throw new Error("Only HTTP and HTTPS endpoints are supported.");
  if (url.username || url.password) throw new Error("URLs containing embedded credentials are not accepted.");

  const hostname = url.hostname.toLowerCase().replace(/^\[|\]$/g, "");
  if (
    hostname === "localhost" || hostname.endsWith(".localhost") ||
    hostname.endsWith(".local") || hostname.endsWith(".internal") ||
    hostname === "metadata.google.internal"
  ) throw new Error("Private and local network destinations are blocked.");

  if (isIP(hostname) && !isPublicAddress(hostname)) {
    throw new Error("Private and reserved IP addresses are blocked.");
  }
  return url;
}

async function withAbort<T>(operation: Promise<T>, signal: AbortSignal): Promise<T> {
  if (signal.aborted) throw new DOMException("The operation was aborted.", "AbortError");
  let onAbort: (() => void) | undefined;
  const aborted = new Promise<never>((_, reject) => {
    onAbort = () => reject(new DOMException("The operation was aborted.", "AbortError"));
    signal.addEventListener("abort", onAbort, { once: true });
  });
  try {
    return await Promise.race([operation, aborted]);
  } finally {
    if (onAbort) signal.removeEventListener("abort", onAbort);
  }
}

async function resolvePublicDestination(url: URL): Promise<{ address: string; family: number }> {
  const hostname = url.hostname.replace(/^\[|\]$/g, "");
  if (isIP(hostname)) {
    if (!isPublicAddress(hostname)) throw new Error("Private and reserved IP addresses are blocked.");
    return { address: hostname, family: isIP(hostname) };
  }
  let addresses: Array<{ address: string; family: number }>;
  try {
    addresses = await resolveDns(hostname, { all: true, verbatim: true });
  } catch {
    throw new Error("The hostname could not be resolved.");
  }
  if (!addresses.length || addresses.some(({ address }) => !isPublicAddress(address))) {
    throw new Error("The hostname resolves to a private or reserved network address. Request blocked.");
  }
  return addresses[0];
}

async function requestPinned(url: URL, signal: AbortSignal): Promise<Response> {
  const { address, family } = await withAbort(resolvePublicDestination(url), signal);
  const request = url.protocol === "https:" ? httpsRequest : httpRequest;
  const pinnedLookup = ((...args: unknown[]) => {
    const options = args[1] as { all?: boolean } | undefined;
    const callback = args[args.length - 1] as (...values: unknown[]) => void;
    if (options?.all) callback(null, [{ address, family }]);
    else callback(null, address, family);
  }) as NonNullable<RequestOptions["lookup"]>;
  return new Promise((resolve, reject) => {
    const outgoing = request(url, {
      method: "GET",
      headers: {
        accept: "application/json, application/problem+json, text/plain, */*",
        "user-agent": "Syn-API-Check/1.0",
      },
      lookup: pinnedLookup,
      signal,
    }, (incoming) => {
      const headers = new Headers();
      for (const [name, value] of Object.entries(incoming.headers)) {
        if (typeof value === "string") headers.set(name, value);
        else if (Array.isArray(value)) headers.set(name, value.join(", "));
      }
      const body = incoming.statusCode === 204 || incoming.statusCode === 304
        ? null
        : Readable.toWeb(incoming) as ReadableStream<Uint8Array>;
      resolve(new Response(body, {
        status: incoming.statusCode ?? 502,
        statusText: incoming.statusMessage ?? "",
        headers,
      }));
    });
    outgoing.once("error", reject);
    outgoing.end();
  });
}

function getHeaders(headers: Headers): Record<string, string> {
  const names = [
    "content-type", "content-length", "cache-control", "server", "date",
    "access-control-allow-origin", "access-control-allow-methods",
    "access-control-allow-headers", "x-request-id", "x-ratelimit-limit",
    "x-ratelimit-remaining", "retry-after", "www-authenticate", "x-powered-by",
    "strict-transport-security", "x-content-type-options",
  ];
  return Object.fromEntries(
    names
      .map((name) => [name, headers.get(name)])
      .filter((entry): entry is [string, string] => Boolean(entry[1]))
      .map(([name, value]) => [name, value.slice(0, 500)]),
  );
}

function parseResponse(type: string | null, body: string) {
  if (!body.trim()) return { kind: "empty" as const, validJson: null, topLevelKeys: [] as string[] };
  if (type?.includes("json") || /^[\s]*[\[{]/.test(body)) {
    try {
      const value: unknown = JSON.parse(body);
      return {
        kind: "json" as const,
        validJson: true,
        topLevelKeys: value && typeof value === "object" && !Array.isArray(value)
          ? Object.keys(value as object).slice(0, 30)
          : [],
      };
    } catch {
      return { kind: "json" as const, validJson: false, topLevelKeys: [] as string[] };
    }
  }
  return { kind: "text" as const, validJson: null, topLevelKeys: [] as string[] };
}

async function readLimitedBody(response: Response): Promise<string> {
  if (!response.body) return "";
  const reader = response.body.getReader();
  const decoder = new TextDecoder();
  let result = "";
  let bytesRead = 0;

  try {
    while (bytesRead < MAX_BODY_BYTES) {
      const { done, value } = await reader.read();
      if (done) break;
      const limited = value.subarray(0, MAX_BODY_BYTES - bytesRead);
      bytesRead += limited.byteLength;
      result += decoder.decode(limited, { stream: true });
      if (limited.byteLength < value.byteLength) break;
    }
    result += decoder.decode();
  } finally {
    await reader.cancel().catch(() => undefined);
  }
  return result;
}

async function fetchWithSafeRedirects(initialUrl: URL, signal: AbortSignal) {
  let current = new URL(initialUrl);
  let redirects = 0;
  while (true) {
    const response = await requestPinned(current, signal);
    if (!REDIRECT_CODES.has(response.status)) return { response, redirects, finalUrl: current.href };
    const location = response.headers.get("location");
    await response.body?.cancel().catch(() => undefined);
    if (!location) throw new Error("The endpoint returned a redirect without a Location header.");
    if (redirects >= MAX_REDIRECTS) throw new Error("The endpoint exceeded the redirect limit.");
    current = new URL(location, current);
    if (!["http:", "https:"].includes(current.protocol) || current.username || current.password) {
      throw new Error("The redirect points to an unsupported or unsafe destination.");
    }
    const hostname = current.hostname.toLowerCase().replace(/^\[|\]$/g, "");
    if (hostname === "localhost" || hostname.endsWith(".localhost") || hostname.endsWith(".local") ||
      hostname.endsWith(".internal") || hostname === "metadata.google.internal") {
      throw new Error("Private and local network destinations are blocked.");
    }
    redirects += 1;
  }
}

export async function inspectApi(input: string): Promise<ApiCheckResult> {
  const url = validateApiUrl(input);
  const startedAt = Date.now();
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), TIMEOUT_MS);
  let response: Response | null = null;
  let body = "";
  let error: string | undefined;
  let redirects = 0;
  let finalUrl = url.href;

  try {
    const fetched = await fetchWithSafeRedirects(url, controller.signal);
    response = fetched.response;
    redirects = fetched.redirects;
    finalUrl = fetched.finalUrl;
    if (response.status !== 204 && response.status !== 304) body = await readLimitedBody(response);
  } catch (cause) {
    error = cause instanceof Error
      ? cause.name === "AbortError" ? "The endpoint timed out after 12 seconds." : cause.message
      : "The endpoint could not be reached.";
  } finally {
    clearTimeout(timer);
  }

  const durationMs = Date.now() - startedAt;
  const contentType = response?.headers.get("content-type") ?? null;
  const parsed = parseResponse(contentType, body);
  const ok = Boolean(response?.ok);
  const status: CheckStatus = !response ? "error" : ok ? "healthy" : "warning";
  const checks: ApiCheckResult["checks"] = [
    { name: "HTTP connection", status: response ? (ok ? "healthy" : "warning") : "error", detail: response ? `HTTP ${response.status} ${response.statusText}` : error ?? "Connection failed" },
    { name: "HTTPS", status: url.protocol === "https:" ? "healthy" : "warning", detail: url.protocol === "https:" ? "Encrypted HTTPS request" : "HTTP is not encrypted" },
    { name: "Response format", status: parsed.validJson === false ? "warning" : parsed.kind === "json" ? "healthy" : response ? "warning" : "error", detail: parsed.validJson === false ? "Malformed JSON" : parsed.kind === "json" ? "JSON response detected" : parsed.kind === "empty" ? "Empty response body" : "No JSON response detected" },
    { name: "Latency", status: durationMs < 1500 ? "healthy" : durationMs < 4000 ? "warning" : "error", detail: `${durationMs} ms` },
  ];
  if (response?.status === 401 || response?.status === 403) checks.push({ name: "Authentication", status: "warning", detail: "Credentials or permission required." });
  if (response?.status === 404) checks.push({ name: "Endpoint", status: "warning", detail: "Path not found." });
  if (response?.status === 429) checks.push({ name: "Rate limit", status: "warning", detail: "Rate limit reached." });

  return {
    url: response ? finalUrl : url.href,
    checkedAt: new Date().toISOString(),
    status,
    summary: error ?? (ok ? "The endpoint responded successfully." : `Server responded with HTTP ${response?.status}.`),
    http: {
      status: response?.status ?? null,
      statusText: response?.statusText ?? "",
      ok,
      durationMs,
      contentType,
      contentLength: response?.headers.get("content-length") ?? null,
      server: response?.headers.get("server") ?? null,
      poweredBy: response?.headers.get("x-powered-by") ?? null,
      cacheControl: response?.headers.get("cache-control") ?? null,
    },
    security: { https: url.protocol === "https:", tls: url.protocol === "https:" ? "https" : "not-applicable", redirects },
    response: { kind: parsed.kind, preview: body.slice(0, 2200), validJson: parsed.validJson, topLevelKeys: parsed.topLevelKeys },
    headers: response ? getHeaders(response.headers) : {},
    checks,
    ...(error ? { error } : {}),
  };
}

