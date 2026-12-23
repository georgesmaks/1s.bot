import type { Content, FunctionCall, Part } from "firebase/ai";
import { executeAssistantTool, type AssistantToolResult } from "./assistant-tools";
import { sanitizeAssistantContext, sanitizeAssistantText, type AssistantPageContextInput } from "./assistant-context";
import { captureAiGeneration, captureAiSpan } from "./ai-observability";

// AI Observability context for one assistant turn: one trace per turn, one session per conversation.
export type AssistantTelemetry = { traceId: string; sessionId: string; provider: string; model: string; maxTokens?: number; temperature?: number };

export type AssistantHistoryMessage = { role: "user" | "assistant"; text: string };

export type AssistantHistoryContent = Content;
export type AssistantFunctionCall = FunctionCall;
export type AssistantFunctionResponsePart = Extract<Part, { type: "functionResponse" }>;

export interface AssistantChatResponse {
  text(): string;
  functionCalls(): AssistantFunctionCall[] | undefined;
}

export interface AssistantStreamChunk {
  text(): string;
}

export interface AssistantStreamResult {
  stream: AsyncIterable<AssistantStreamChunk>;
  response: Promise<AssistantChatResponse>;
}

export interface AssistantChatSession {
  sendMessageStream(input: string | Array<string | Part>): Promise<AssistantStreamResult>;
}

export type AssistantUpdate =
  | { type: "text"; text: string }
  | { type: "tool-start"; name: string }
  | { type: "tool-result"; name: string; result: AssistantToolResult }
  | { type: "error"; message: string };

export type AssistantToolExecutor = (name: string, args: unknown) => Promise<AssistantToolResult>;

const MAX_HISTORY_MESSAGES = 12;
const MAX_HISTORY_MESSAGE_CHARS = 2_500;
const MAX_TOOL_CALLS_PER_TURN = 3;
const MAX_TOOL_ROUNDS = 5;
const MAX_ASSISTANT_TEXT_CHARS = 10_000;

export function buildAssistantHistory(messages: AssistantHistoryMessage[]): AssistantHistoryContent[] {
  const completeTurns: AssistantHistoryContent[][] = [];
  let pendingUser: AssistantHistoryContent | null = null;

  for (const message of messages) {
    const text = sanitizeAssistantText(message.text, MAX_HISTORY_MESSAGE_CHARS).trim();
    if (!text) {
      if (message.role === "assistant") pendingUser = null;
      continue;
    }

    const content: AssistantHistoryContent = {
      role: message.role === "assistant" ? "model" : "user",
      parts: [{ type: "text", text }],
    };

    if (message.role === "user") {
      pendingUser = content;
    } else if (pendingUser) {
      completeTurns.push([pendingUser, content]);
      pendingUser = null;
    }
  }

  return completeTurns.slice(-(MAX_HISTORY_MESSAGES / 2)).flat();
}

export function buildAssistantPrompt(question: string, context: AssistantPageContextInput): string {
  const safeContext = sanitizeAssistantContext(context);
  const facts = JSON.stringify(safeContext.facts);
  return [
    "Current SYN page: " + safeContext.title + " (" + safeContext.pathname + ").",
    "Page summary: " + safeContext.summary,
    "Sanitized page facts: " + facts,
    "User request: " + sanitizeAssistantText(question, 4_000),
  ].join("\n");
}

export function getAllowedAssistantTools(question: string): ReadonlySet<string> {
  const text = sanitizeAssistantText(question, 4_000).toLowerCase();
  const allowed = new Set<string>();
  const inspectionAction = /\b(inspect|test|check|probe|verify|ping|run)\b|افحص|فحص|اختبر|اختبار|تحقق|جرب|جرّب/i.test(text);
  const explicitTarget = /https?:\/\/\S+|\b(api|endpoint|url|link)\b|رابط|نطاق|عنوان/i.test(text);
  if (inspectionAction && explicitTarget) {
    allowed.add("inspect_public_endpoint");
  }

  const mentionsProviders = /\bproviders?\b|مزود(?:ين|ي|ات)?/i.test(text);
  const asksForProviders = /\b(which|what|list|show|support|supported|available)\b|ما هي|ايه|اذكر|قائمة/i.test(text);
  if (mentionsProviders && asksForProviders) {
    allowed.add("list_supported_providers");
  }

  const asksAboutHealth = /\b(health|status|uptime|availability|online|reachable|up|working|healthy)\b|صحة|حالة|متاح|متصل|شغال|يعمل/i.test(text);
  const mentionsService = /\b(syn|service|site|app|server)\b|خدمة|موقع|السيرفر|الخادم/i.test(text);
  const explicitHealthRequest = /\b(check|test|show|get|report|verify|current|now|right now)\b|افحص|فحص|تحقق|هل|حالي|الآن/i.test(text);
  const asksLiveAvailability = /\b(is|are)\s+(?:syn|the syn service)?\s*(?:online|reachable|up|working|healthy|available)\b/i.test(text);
  if (asksAboutHealth && mentionsService && (explicitHealthRequest || asksLiveAvailability)) {
    allowed.add("check_syn_service_health");
  }

  return allowed;
}

export async function runAssistantToolLoop(
  chat: AssistantChatSession,
  initialMessage: string,
  onUpdate: (update: AssistantUpdate) => void,
  options: { executeTool?: AssistantToolExecutor; allowedToolNames?: ReadonlySet<string>; telemetry?: AssistantTelemetry } = {},
): Promise<string> {
  const executeTool = options.executeTool ?? executeAssistantTool;
  const allowedToolNames = options.allowedToolNames ?? new Set<string>();
  let input: string | AssistantFunctionResponsePart[] = initialMessage;
  let completeText = "";
  let executedCalls = 0;

  for (let round = 0; round < MAX_TOOL_ROUNDS; round += 1) {
    const telemetry = options.telemetry;
    const roundStartedAt = performance.now();
    const roundInput = typeof input === "string" ? input : JSON.stringify(input);
    let firstChunkAt: number | undefined;
    let streamedThisRound = "";
    let response: AssistantChatResponse;

    try {
      const result = await chat.sendMessageStream(input);

      for await (const chunk of result.stream) {
        const part = chunk.text();
        if (!part) continue;
        firstChunkAt ??= performance.now();
        streamedThisRound += part;
        completeText = (completeText + part).slice(0, MAX_ASSISTANT_TEXT_CHARS);
        onUpdate({ type: "text", text: completeText });
      }

      response = await result.response;
    } catch (error) {
      if (telemetry) {
        captureAiGeneration({
          ...telemetry, spanName: "ask_syn_generation", input: [{ role: "user", content: roundInput }],
          output: streamedThisRound || undefined, latencyMs: performance.now() - roundStartedAt, stream: true,
          error: error instanceof Error ? error.message.slice(0, 300) : "Model request failed",
        });
      }
      throw error;
    }

    if (telemetry) {
      const usage = (response as { usageMetadata?: { promptTokenCount?: number; candidatesTokenCount?: number } }).usageMetadata;
      captureAiGeneration({
        ...telemetry, spanName: "ask_syn_generation", input: [{ role: "user", content: roundInput }],
        output: streamedThisRound || undefined, latencyMs: performance.now() - roundStartedAt, stream: true,
        timeToFirstTokenMs: firstChunkAt === undefined ? undefined : firstChunkAt - roundStartedAt,
        usage: { inputTokens: usage?.promptTokenCount, outputTokens: usage?.candidatesTokenCount },
      });
    }
    if (!streamedThisRound) {
      const responseText = response.text();
      if (responseText) {
        completeText = (completeText + responseText).slice(0, MAX_ASSISTANT_TEXT_CHARS);
        onUpdate({ type: "text", text: completeText });
      }
    }

    const calls = response.functionCalls() ?? [];
    if (calls.length === 0) {
      return completeText.trim() || "Syn did not return a text response.";
    }

    const functionResponses: AssistantFunctionResponsePart[] = [];
    for (const call of calls) {
      if (!allowedToolNames.has(call.name)) {
        const denied: AssistantToolResult = { ok: false, error: "This tool was not explicitly requested by the user." };
        onUpdate({ type: "tool-result", name: call.name, result: denied });
        functionResponses.push({
          type: "functionResponse",
          functionResponse: {
            name: call.name,
            response: { ok: false, error: denied.error },
          },
        });
        continue;
      }

      if (executedCalls >= MAX_TOOL_CALLS_PER_TURN) {
        const limited: AssistantToolResult = { ok: false, error: "Tool call limit reached for this turn." };
        onUpdate({ type: "tool-result", name: call.name, result: limited });
        functionResponses.push({
          type: "functionResponse",
          functionResponse: {
            name: call.name,
            response: { ok: false, error: limited.error },
          },
        });
        continue;
      }

      executedCalls += 1;
      onUpdate({ type: "tool-start", name: call.name });
      let toolResult: AssistantToolResult;
      const toolStartedAt = performance.now();
      try {
        toolResult = await executeTool(call.name, call.args);
      } catch {
        toolResult = { ok: false, error: "Tool execution failed." };
      }
      if (telemetry) {
        captureAiSpan({
          traceId: telemetry.traceId, sessionId: telemetry.sessionId, spanName: call.name,
          input: call.args, output: toolResult.ok ? toolResult.data : undefined,
          latencyMs: performance.now() - toolStartedAt, error: toolResult.ok ? undefined : toolResult.error,
        });
      }
      onUpdate({ type: "tool-result", name: call.name, result: toolResult });
      functionResponses.push({
        type: "functionResponse",
        functionResponse: {
          name: call.name,
          response: toolResult.ok
            ? { ok: true, data: toolResult.data }
            : { ok: false, error: toolResult.error },
        },
      });
    }

    input = functionResponses;
  }

  const message = "Syn reached the tool-call limit before returning a final answer. Ask for one specific read-only check.";
  onUpdate({ type: "error", message });
  return completeText.trim() || message;
}
