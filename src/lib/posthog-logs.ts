import { SeverityNumber, type AnyValueMap, type Logger } from "@opentelemetry/api-logs";
import { OTLPLogExporter } from "@opentelemetry/exporter-logs-otlp-http";
import { resourceFromAttributes } from "@opentelemetry/resources";
import { BatchLogRecordProcessor, LoggerProvider } from "@opentelemetry/sdk-logs";

// Dedicated PostHog logger. Only lines emitted through `logApiCheck` are exported;
// the app's existing console/logging output is not routed here.
const token = process.env.NEXT_PUBLIC_POSTHOG_PROJECT_TOKEN;
const host = process.env.NEXT_PUBLIC_POSTHOG_HOST || "https://us.i.posthog.com";

let loggerProvider: LoggerProvider | null = null;
let logger: Logger | null = null;

if (token) {
  loggerProvider = new LoggerProvider({
    resource: resourceFromAttributes({ "service.name": "1s-bot-syn-api-check" }),
    processors: [
      new BatchLogRecordProcessor({
        exporter: new OTLPLogExporter({
          url: `${host.replace(/\/$/, "")}/i/v1/logs`,
          headers: {
            Authorization: `Bearer ${token}`,
            "Content-Type": "application/json",
          },
        }),
      }),
    ],
  });
  // Take the logger from the provider we built, not from the global `logs` API.
  logger = loggerProvider.getLogger("api-check");
} else if (process.env.NODE_ENV !== "production") {
  console.warn(
    "NEXT_PUBLIC_POSTHOG_PROJECT_TOKEN variable required by PostHog is missing or un-configured, this causes events to be silently missed. This error stops appearing once NEXT_PUBLIC_POSTHOG_PROJECT_TOKEN is configured",
  );
}

export function logApiCheck(
  severity: "info" | "error",
  body: string,
  attributes: AnyValueMap = {},
): void {
  logger?.emit({
    body,
    severityNumber: severity === "error" ? SeverityNumber.ERROR : SeverityNumber.INFO,
    severityText: severity.toUpperCase(),
    attributes,
  });
}

// Flush buffered lines without ever failing or stalling the caller.
export async function flushApiCheckLogs(): Promise<void> {
  try {
    await loggerProvider?.forceFlush();
  } catch {
    // Ignore delivery errors.
  }
}
