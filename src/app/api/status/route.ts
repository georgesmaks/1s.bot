import { NextResponse } from "next/server";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

type ServiceState = "operational" | "degraded" | "unavailable" | "unmonitored";

type ServiceSignal = {
  state: ServiceState;
  label: string;
  latencyMs?: number;
  httpStatus?: number;
  detail: string;
};

export async function GET() {
  const checkedAt = new Date().toISOString();

  // If this handler is responding, the current Vercel deployment is serving traffic.
  const vercel: ServiceSignal = {
    state: "operational",
    label: "Vercel",
    detail: "This SYN status endpoint is responding from the current deployment.",
  };

  let cloudflare: ServiceSignal;
  const startedAt = Date.now();

  try {
    const response = await fetch("https://synai.loc.cc/api/health", {
      method: "GET",
      cache: "no-store",
      headers: { accept: "application/json" },
      signal: AbortSignal.timeout(3500),
    });
    const payload: unknown = await response.json();
    const isSynHealth =
      typeof payload === "object" &&
      payload !== null &&
      "status" in payload &&
      "service" in payload &&
      payload.status === "ok" &&
      payload.service === "syn-api-check";

    cloudflare = {
      state: response.ok && isSynHealth ? "operational" : "degraded",
      label: "Cloudflare Edge",
      latencyMs: Date.now() - startedAt,
      httpStatus: response.status,
      detail: isSynHealth
        ? "The synai.loc.cc reverse-proxy path reached the SYN health endpoint."
        : "The proxy responded, but the SYN health payload did not match the expected service.",
    };
  } catch {
    cloudflare = {
      state: "unavailable",
      label: "Cloudflare Edge",
      latencyMs: Date.now() - startedAt,
      detail: "The synai.loc.cc health path could not be reached from this deployment.",
    };
  }

  // No independent Firebase health probe is configured. Never infer health from
  // client configuration or the presence of Firebase environment variables.
  const firebase: ServiceSignal = {
    state: "unmonitored",
    label: "Firebase",
    detail: "No independent Firebase service probe is configured.",
  };

  return NextResponse.json(
    { status: "ok", checkedAt, services: { vercel, cloudflare, firebase } },
    { headers: { "Cache-Control": "no-store", "X-Content-Type-Options": "nosniff" } },
  );
}
