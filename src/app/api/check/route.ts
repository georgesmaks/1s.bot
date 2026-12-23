import { after, NextResponse } from "next/server";
import { inspectApi } from "@/lib/inspect";
import { flushPosthogLogs, posthogLog } from "@/lib/posthog-logger";

export const runtime = "nodejs";

export async function POST(request: Request) {
  try {
    const data: unknown = await request.json();

    if (
      !data ||
      typeof data !== "object" ||
      !("url" in data) ||
      typeof data.url !== "string"
    ) {
      posthogLog("warn", "api check rejected: invalid request", { route: "/api/check" });
      after(flushPosthogLogs);
      return NextResponse.json({ error: "Provide a valid API URL." }, { status: 400 });
    }

    const result = await inspectApi(data.url);
    posthogLog("info", "api check completed", {
      route: "/api/check",
      check_status: result.status,
      http_status: result.http.status ?? 0,
      duration_ms: result.http.durationMs,
      https: result.security.https,
      redirects: result.security.redirects,
    });
    after(flushPosthogLogs);
    return NextResponse.json(result, {
      headers: { "Cache-Control": "no-store" },
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Invalid request.";
    posthogLog("error", "api check failed", {
      route: "/api/check",
      error_type: error instanceof Error ? error.name : "unknown",
    });
    after(flushPosthogLogs);
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
