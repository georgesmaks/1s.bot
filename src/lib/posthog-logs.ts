import { SeverityNumber, type AnyValueMap, type Logger } from "@opentelemetry/api-logs";
import { OTLPLogExporter } from "@opentelemetry/exporter-logs-otlp-http";
import { resourceFromAttributes } from "@opentelemetry/resources";
import { BatchLogRecordProcessor, LoggerProvider } from "@opentelemetry/sdk-logs";
import { after } from "next/server";

// Dedicated PostHog logger. Only lines emitted through `postHogLog` leave the
// app; the app's existing console/other loggers are not routed here.
const TOKEN_VAR = "NEXT_PUBLIC_POSTHOG_PROJECT_TOKEN";
const HOST_VAR = "NEXT_PUBLIC_POSTHOG_HOST";

let provider: LoggerProvider | null | undefined;
let logger: Logger | null = null;

function getProvider(): LoggerProvider | null {
  if (provider !== undefined) return provider;

  const token = process.env[TOKEN_VAR];
  const host = process.env[HOST_VAR]?.replace(/\/+$/, "");
  if (!token || !host) {
    if (process.env.NODE_ENV !== "production") {
      const missing = !token ? TOKEN_VAR : HOST_VAR;
      console.warn(
        `${missing} variable required by PostHog is missing or un-configured, this causes events to be silently missed. This error stops appearing once ${missing} is configured`,
      );
    }
    provider = null;
    return provider;
  }

  try {
    provider = new LoggerProvider({
      resource: resourceFromAttributes({ "service.name": "1s-bot-syn-api-check" }),
      processors: [
        new BatchLogRecordProcessor({
          exporter: new OTLPLogExporter({
            url: `${host}/i/v1/logs`,
            headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
          }),
        }),
      ],
    });
    // Take the logger from the provider we built, not the global logs API.
    logger = provider.getLogger("1s-bot-syn-api-check");
  } catch {
    provider = null;
  }
  return provider;
}

/**
 * Emit a structured log line to PostHog Logs. Never throws and never waits on
 * delivery: the batch is flushed after the response has been sent.
 */
export function postHogLog(
  severity: "info" | "warn" | "error",
  body: string,
  attributes: AnyValueMap = {},
): void {
  try {
    const activeProvider = getProvider();
    if (!activeProvider || !logger) return;
    logger.emit({
      body,
      severityNumber:
        severity === "error"
          ? SeverityNumber.ERROR
          : severity === "warn"
            ? SeverityNumber.WARN
            : SeverityNumber.INFO,
      severityText: severity.toUpperCase(),
      attributes,
    });
    after(async () => {
      await activeProvider.forceFlush().catch(() => {});
    });
  } catch {
    // Logging must never break the request.
  }
}
