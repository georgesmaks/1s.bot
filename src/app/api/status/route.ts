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

  // A successful response from this handler proves the SYN core is serving traffic.
  const core: ServiceSignal = {
    state: "operational",
    label: "SYN Core",
    detail: "The core SYN application is responding from the active release.",
  };

  let edge: ServiceSignal;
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

    edge = {
      state: response.ok && isSynHealth ? "operational" : "degraded",
      label: "SYN Edge",
      latencyMs: Date.now() - startedAt,
      httpStatus: response.status,
      detail: isSynHealth
        ? "The SYN edge path reached the application health endpoint."
        : "The edge path responded, but the SYN health check did not match the expected result.",
    };
  } catch {
    edge = {
      state: "unavailable",
      label: "SYN Edge",
      latencyMs: Date.now() - startedAt,
      detail: "The SYN edge health path could not be reached from the active release.",
    };
  }

  // No independent data-service probe is configured. Do not infer health from
  // browser configuration, environment variables, or an unrelated endpoint.
  const data: ServiceSignal = {
    state: "unmonitored",
    label: "SYN Data",
    detail: "A dedicated SYN data-service probe is not configured yet.",
  };

  return NextResponse.json(
    { status: "ok", checkedAt, services: { core, edge, data } },
    { headers: { "Cache-Control": "no-store", "X-Content-Type-Options": "nosniff" } },
  );
}
