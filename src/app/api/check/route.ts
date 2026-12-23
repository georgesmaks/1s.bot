import { NextResponse } from "next/server";
import { inspectApi } from "@/lib/inspect";
import { postHogLog } from "@/lib/posthog-logs";

export const runtime = "nodejs";

const WINDOW_MS = 60_000;
const MAX_REQUESTS_PER_WINDOW = 12;
const MAX_BODY_BYTES = 4_096;
const MAX_BUCKETS = 10_000;
const requestBuckets = new Map<string, { count: number; resetAt: number }>();

function getClientKey(request: Request): string {
  // Vercel supplies x-real-ip at its trusted edge. Do not trust arbitrary
  // client-supplied forwarding chains as the primary identity.
  return request.headers.get("x-real-ip")?.trim() || "unknown";
}

function isRateLimited(request: Request): boolean {
  const now = Date.now();
  const key = getClientKey(request);
  const current = requestBuckets.get(key);

  if (!current || now >= current.resetAt) {
    if (requestBuckets.size >= MAX_BUCKETS) {
      for (const [bucketKey, bucket] of requestBuckets) {
        if (now >= bucket.resetAt) requestBuckets.delete(bucketKey);
      }
      if (requestBuckets.size >= MAX_BUCKETS) {
        const oldestKey = requestBuckets.keys().next().value;
        if (oldestKey) requestBuckets.delete(oldestKey);
      }
    }
    requestBuckets.set(key, { count: 1, resetAt: now + WINDOW_MS });
    return false;
  }

  if (current.count >= MAX_REQUESTS_PER_WINDOW) return true;
  current.count += 1;
  return false;
}

async function readBoundedJson(request: Request): Promise<unknown> {
  const declaredLength = Number(request.headers.get("content-length") || "0");
  if (declaredLength > MAX_BODY_BYTES) {
    throw new Error("Request is too large.");
  }
  if (!request.body) throw new Error("Invalid request.");

  const reader = request.body.getReader();
  const chunks: Uint8Array[] = [];
  let total = 0;
  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      total += value.byteLength;
      if (total > MAX_BODY_BYTES) {
        await reader.cancel();
        throw new Error("Request is too large.");
      }
      chunks.push(value);
    }
  } finally {
    reader.releaseLock();
  }

  const raw = new TextDecoder().decode(Buffer.concat(chunks.map((chunk) => Buffer.from(chunk))));
  try {
    return JSON.parse(raw) as unknown;
  } catch {
    throw new Error("Invalid request.");
  }
}

export async function POST(request: Request) {
  if (isRateLimited(request)) {
    postHogLog("warn", "api_check_rate_limited", { route: "/api/check" });
    return NextResponse.json(
      { error: "Too many checks. Please retry in one minute." },
      { status: 429, headers: { "Retry-After": "60", "Cache-Control": "no-store" } },
    );
  }

  try {
    const data = await readBoundedJson(request);
    if (
      !data ||
      typeof data !== "object" ||
      !("url" in data) ||
      typeof data.url !== "string" ||
      data.url.length > 2048
    ) {
      return NextResponse.json({ error: "Provide a valid API URL." }, { status: 400 });
    }

    const result = await inspectApi(data.url);
    postHogLog("info", "api_check_completed", {
      route: "/api/check",
      health_status: result.status,
      http_status: result.http.status ?? -1,
      duration_ms: result.http.durationMs,
    });
    return NextResponse.json(result, {
      headers: { "Cache-Control": "no-store", "X-Content-Type-Options": "nosniff" },
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Invalid request.";
    const status = message === "Request is too large." ? 413 : 400;
    postHogLog("error", "api_check_failed", { route: "/api/check", http_status: status });
    return NextResponse.json({ error: status === 413 ? message : "Invalid API check request." }, {
      status,
      headers: { "Cache-Control": "no-store", "X-Content-Type-Options": "nosniff" },
    });
  }
}
