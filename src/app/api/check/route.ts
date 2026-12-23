import { after, NextResponse } from "next/server";
import { inspectApi } from "@/lib/inspect";
import { flushApiCheckLogs, logApiCheck } from "@/lib/posthog-logs";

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
      logApiCheck("info", "api check rejected: invalid request", { reason: "missing_url" });
      after(flushApiCheckLogs);
      return NextResponse.json({ error: "Provide a valid API URL." }, { status: 400 });
    }

    const result = await inspectApi(data.url);
    logApiCheck("info", "api check completed", {
      check_status: result.status,
      http_status: result.http.status ?? -1,
      duration_ms: result.http.durationMs,
    });
    after(flushApiCheckLogs);
    return NextResponse.json(result, {
      headers: { "Cache-Control": "no-store" },
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Invalid request.";
    logApiCheck("error", "api check failed", {
      error_type: error instanceof Error ? error.name : "unknown",
    });
    after(flushApiCheckLogs);
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
