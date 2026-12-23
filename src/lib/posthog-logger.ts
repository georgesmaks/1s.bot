import { SeverityNumber, type Logger } from "@opentelemetry/api-logs";
import { OTLPLogExporter } from "@opentelemetry/exporter-logs-otlp-http";
import { resourceFromAttributes } from "@opentelemetry/resources";
import { BatchLogRecordProcessor, LoggerProvider } from "@opentelemetry/sdk-logs";

// Server-only. A dedicated logger for PostHog Logs: only lines emitted through
// `posthogLog` are exported; the app's existing logging is not attached to it.

let provider: LoggerProvider | null | undefined;
let logger: Logger | null = null;

function init(): Logger | null {
  if (provider !== undefined) return logger;

  const token = process.env.NEXT_PUBLIC_POSTHOG_PROJECT_TOKEN;
  const host = process.env.NEXT_PUBLIC_POSTHOG_HOST;
  const missing = [
    !token && "NEXT_PUBLIC_POSTHOG_PROJECT_TOKEN",
    !host && "NEXT_PUBLIC_POSTHOG_HOST",
  ].filter(Boolean) as string[];

  if (missing.length > 0) {
    provider = null;
    if (process.env.NODE_ENV !== "production") {
      for (const name of missing) {
        console.warn(
          `${name} variable required by PostHog is missing or un-configured, this causes events to be silently missed. This error stops appearing once ${name} is configured`,
        );
      }
    }
    return null;
  }

  try {
    provider = new LoggerProvider({
      resource: resourceFromAttributes({ "service.name": "1s-bot-syn-api-check" }),
      processors: [
        new BatchLogRecordProcessor({
          exporter: new OTLPLogExporter({
            url: `${host!.replace(/\/+$/, "")}/i/v1/logs`,
            headers: {
              Authorization: `Bearer ${token}`,
              "Content-Type": "application/json",
            },
          }),
        }),
      ],
    });
    logger = provider.getLogger("api-check");
  } catch {
    provider = null;
    logger = null;
  }
  return logger;
}

export function posthogLog(
  level: "info" | "warn" | "error",
  body: string,
  attributes: Record<string, string | number | boolean> = {},
): void {
  try {
    init()?.emit({
      body,
      severityNumber:
        level === "error"
          ? SeverityNumber.ERROR
          : level === "warn"
            ? SeverityNumber.WARN
            : SeverityNumber.INFO,
      severityText: level.toUpperCase(),
      attributes,
    });
  } catch {
    // Logging must never affect the request.
  }
}

// Bounded flush; never throws. Call from `after()` so the response isn't delayed.
export async function flushPosthogLogs(): Promise<void> {
  try {
    if (!provider) return;
    await Promise.race([
      provider.forceFlush(),
      new Promise<void>((resolve) => setTimeout(resolve, 3000)),
    ]);
  } catch {
    // ignore
  }
}
