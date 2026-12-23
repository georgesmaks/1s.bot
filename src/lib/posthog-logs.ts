import { SeverityNumber, type AnyValueMap } from "@opentelemetry/api-logs";
import { BatchLogRecordProcessor, LoggerProvider } from "@opentelemetry/sdk-logs";
import { OTLPLogExporter } from "@opentelemetry/exporter-logs-otlp-http";
import { resourceFromAttributes } from "@opentelemetry/resources";

// Dedicated PostHog logger. Only lines emitted through logToPostHog() are exported;
// the app's other logs (console etc.) are not routed here.
// To also send existing loggers/console output to PostHog, register this provider
// globally with `logs.setGlobalLoggerProvider(provider)` (from @opentelemetry/api-logs).

const SERVICE_NAME = "1s-bot-syn-api-check";

let provider: LoggerProvider | null | undefined;

function getProvider(): LoggerProvider | null {
  if (provider !== undefined) return provider;

  const token = process.env.NEXT_PUBLIC_POSTHOG_PROJECT_TOKEN;
  const host = process.env.NEXT_PUBLIC_POSTHOG_HOST;
  if (!token || !host) {
    if (process.env.NODE_ENV !== "production") {
      const missing = !token ? "NEXT_PUBLIC_POSTHOG_PROJECT_TOKEN" : "NEXT_PUBLIC_POSTHOG_HOST";
      console.warn(
        `${missing} variable required by PostHog is missing or un-configured, this causes events to be silently missed. This error stops appearing once ${missing} is configured`,
      );
    }
    provider = null;
    return provider;
  }

  provider = new LoggerProvider({
    resource: resourceFromAttributes({ "service.name": SERVICE_NAME }),
    processors: [
      new BatchLogRecordProcessor({
        exporter: new OTLPLogExporter({
          url: `${host.replace(/\/$/, "")}/i/v1/logs`,
          headers: {
            Authorization: `Bearer ${token}`,
            "Content-Type": "application/json",
          },
          timeoutMillis: 3000,
        }),
      }),
    ],
  });
  return provider;
}

type Level = "info" | "warn" | "error";

const SEVERITY: Record<Level, SeverityNumber> = {
  info: SeverityNumber.INFO,
  warn: SeverityNumber.WARN,
  error: SeverityNumber.ERROR,
};

/** Emit a log line to PostHog. Never throws and never waits on delivery. */
export function logToPostHog(level: Level, body: string, attributes: AnyValueMap = {}): void {
  try {
    const logger = getProvider()?.getLogger(SERVICE_NAME);
    logger?.emit({
      body,
      severityNumber: SEVERITY[level],
      severityText: level.toUpperCase(),
      attributes,
    });
  } catch {
    // Logging must never break the app.
  }
}

/** Flush buffered log lines. Call after the response is sent (e.g. in `after()`). */
export async function flushPostHogLogs(): Promise<void> {
  try {
    await getProvider()?.forceFlush();
  } catch {
    // Ignore delivery errors.
  }
}
