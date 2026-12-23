import { after, NextResponse } from "next/server";
import { inspectApi } from "@/lib/inspect";
import { flushPostHogLogs, logToPostHog } from "@/lib/posthog-logs";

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
      logToPostHog("warn", "api_check_rejected", { endpoint: "/api/check", reason: "invalid_payload" });
      after(flushPostHogLogs);
      return NextResponse.json({ error: "Provide a valid API URL." }, { status: 400 });
    }

    const result = await inspectApi(data.url);
    logToPostHog("info", "api_check_completed", {
      endpoint: "/api/check",
      check_status: result.status,
      http_status: result.http.status ?? -1,
      duration_ms: result.http.durationMs,
    });
    after(flushPostHogLogs);
    return NextResponse.json(result, {
      headers: { "Cache-Control": "no-store" },
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Invalid request.";
    logToPostHog("error", "api_check_failed", {
      endpoint: "/api/check",
      error_type: error instanceof Error ? error.name : "unknown",
    });
    after(flushPostHogLogs);
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
