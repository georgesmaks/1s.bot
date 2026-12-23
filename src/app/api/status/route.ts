import { NextResponse } from "next/server";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const revalidate = 0;

type ServiceState = "operational" | "degraded" | "unavailable";

type ServiceSignal = {
  name: "Syn";
  state: ServiceState;
  responseTimeMs?: number;
  httpStatus?: number;
  checkedAt: string;
  detail: string;
};

export async function GET(request: Request) {
  const checkedAt = new Date().toISOString();
  const startedAt = performance.now();
  let service: ServiceSignal;

  try {
    const healthUrl = new URL("/api/health", request.url);
    const response = await fetch(healthUrl, {
      method: "GET",
      cache: "no-store",
      headers: { accept: "application/json" },
      signal: AbortSignal.timeout(2500),
    });

    const payload: unknown = await response.json().catch(() => null);
    const isHealthyPayload =
      typeof payload === "object" &&
      payload !== null &&
      "status" in payload &&
      "service" in payload &&
      "checks" in payload &&
      payload.status === "ok" &&
      payload.service === "syn-api-check" &&
      typeof payload.checks === "object" &&
      payload.checks !== null &&
      "application" in payload.checks &&
      payload.checks.application === "ok";

    service = {
      name: "Syn",
      state: response.ok && isHealthyPayload ? "operational" : "degraded",
      responseTimeMs: Math.round(performance.now() - startedAt),
      httpStatus: response.status,
      checkedAt,
      detail: response.ok && isHealthyPayload
        ? "The live Syn health endpoint returned a valid operational response."
        : "The live health endpoint responded, but its health result was not successful.",
    };
  } catch {
    service = {
      name: "Syn",
      state: "unavailable",
      responseTimeMs: Math.round(performance.now() - startedAt),
      checkedAt,
      detail: "The live Syn health endpoint could not be reached from this request.",
    };
  }

  return NextResponse.json(
    { checkedAt, service },
    { headers: { "Cache-Control": "no-store, max-age=0", "X-Content-Type-Options": "nosniff" } },
  );
}
