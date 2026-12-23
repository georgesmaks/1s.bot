import posthog from "posthog-js";

// Manual AI Observability capture. Every LLM call in this app is made from the browser
// (Firebase AI Logic for Ask Syn) or proxied through /api/providers (the playground), and
// neither goes through a provider SDK that PostHog can wrap. The posthog-js client that
// instrumentation-client.ts initialises carries the identity, so events join the user's person.
//
// Privacy mode: prompt and completion text is captured in $ai_input / $ai_output_choices.
// To stop storing it, delete those two properties in captureAiGeneration below (or send them
// only when a user setting allows it). See https://posthog.com/docs/ai-observability/privacy-mode

export type AiMessage = { role: "system" | "user" | "assistant"; content: string };

export type AiUsage = { inputTokens?: number; outputTokens?: number };

export function newAiId(): string {
  return typeof crypto !== "undefined" && "randomUUID" in crypto
    ? crypto.randomUUID()
    : `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 12)}`;
}

function send(event: string, properties: Record<string, unknown>) {
  try {
    if (typeof window === "undefined" || !posthog.__loaded) return;
    posthog.capture(event, properties);
  } catch {
    // Observability must never break an LLM call.
  }
}

export function captureAiGeneration(args: {
  traceId: string;
  sessionId: string | null;
  spanName: string;
  provider: string;
  model: string;
  input: AiMessage[];
  output?: string;
  latencyMs: number;
  usage?: AiUsage;
  error?: string;
  httpStatus?: number;
  stream?: boolean;
  timeToFirstTokenMs?: number;
  maxTokens?: number;
  temperature?: number;
}) {
  send("$ai_generation", {
    $ai_trace_id: args.traceId,
    $ai_session_id: args.sessionId,
    $ai_span_name: args.spanName,
    $ai_provider: args.provider,
    $ai_model: args.model,
    $ai_input: args.input,
    $ai_output_choices: args.output === undefined ? [] : [{ role: "assistant", content: args.output }],
    $ai_input_tokens: args.usage?.inputTokens,
    $ai_output_tokens: args.usage?.outputTokens,
    $ai_latency: args.latencyMs / 1000,
    $ai_http_status: args.httpStatus,
    $ai_stream: args.stream,
    $ai_time_to_first_token: args.timeToFirstTokenMs === undefined ? undefined : args.timeToFirstTokenMs / 1000,
    $ai_max_tokens: args.maxTokens,
    $ai_temperature: args.temperature,
    $ai_is_error: Boolean(args.error),
    $ai_error: args.error,
  });
}

export function captureAiSpan(args: {
  traceId: string;
  sessionId: string | null;
  spanName: string;
  input: unknown;
  output?: unknown;
  latencyMs: number;
  error?: string;
}) {
  send("$ai_span", {
    $ai_trace_id: args.traceId,
    $ai_session_id: args.sessionId,
    $ai_span_id: newAiId(),
    $ai_parent_id: args.traceId,
    $ai_span_name: args.spanName,
    $ai_input_state: args.input,
    $ai_output_state: args.output,
    $ai_latency: args.latencyMs / 1000,
    $ai_is_error: Boolean(args.error),
    $ai_error: args.error,
  });
}
