import type { AssistantUpdate } from "./assistant-runtime";
import type { AssistantToolResult } from "./assistant-tools";

export type AskSynToolEventStatus = "running" | "success" | "warning" | "error";

export type AskSynToolEvent = {
  name: string;
  label: string;
  status: AskSynToolEventStatus;
  detail?: string;
};

export type AskSynMessage = {
  role: "user" | "assistant";
  text: string;
  toolEvents?: AskSynToolEvent[];
};

function asRecord(value: unknown): Record<string, unknown> {
  return value && typeof value === "object" && !Array.isArray(value) ? value as Record<string, unknown> : {};
}

export function toolLabel(name: string): string {
  if (name === "inspect_public_endpoint") return "Inspecting public endpoint";
  if (name === "list_supported_providers") return "Loading supported providers";
  if (name === "check_syn_service_health") return "Checking SYN health";
  return "SYN diagnostic tool";
}

function summarizeToolResult(name: string, result: AssistantToolResult): Pick<AskSynToolEvent, "status" | "detail"> {
  if (!result.ok) return { status: "error", detail: result.error.slice(0, 180) };

  const data = asRecord(result.data);
  if (name === "inspect_public_endpoint") {
    const http = asRecord(data.http);
    const status = typeof data.status === "string" ? data.status : "unknown";
    const httpStatus = typeof http.status === "number" ? String(http.status) : "—";
    const duration = typeof http.durationMs === "number" ? String(http.durationMs) : "—";
    return {
      status: status === "healthy" ? "success" : "warning",
      detail: `Endpoint status: ${status} · HTTP ${httpStatus} · ${duration} ms`,
    };
  }

  if (name === "list_supported_providers") {
    const providers = Array.isArray(data.providers) ? data.providers : [];
    return { status: "success", detail: `${providers.length} supported providers returned` };
  }

  if (name === "check_syn_service_health") {
    const status = typeof data.status === "string" ? data.status : "unknown";
    return {
      status: status === "ok" ? "success" : "warning",
      detail: `SYN status: ${status}`,
    };
  }

  return { status: "success", detail: "Tool completed." };
}

export function applyAssistantUpdate(messages: AskSynMessage[], update: AssistantUpdate): AskSynMessage[] {
  let assistantIndex = -1;
  for (let index = messages.length - 1; index >= 0; index -= 1) {
    if (messages[index].role === "assistant") {
      assistantIndex = index;
      break;
    }
  }
  if (assistantIndex < 0) return messages;

  const next = messages.slice();
  const current = messages[assistantIndex];
  const toolEvents = [...(current.toolEvents ?? [])];

  if (update.type === "text") {
    next[assistantIndex] = { ...current, text: update.text };
    return next;
  }

  if (update.type === "tool-start") {
    toolEvents.push({
      name: update.name,
      label: toolLabel(update.name),
      status: "running",
    });
    next[assistantIndex] = { ...current, toolEvents };
    return next;
  }

  if (update.type === "tool-result") {
    const summary = summarizeToolResult(update.name, update.result);
    let eventIndex = -1;
    for (let index = toolEvents.length - 1; index >= 0; index -= 1) {
      if (toolEvents[index].name === update.name && toolEvents[index].status === "running") {
        eventIndex = index;
        break;
      }
    }

    if (eventIndex >= 0) {
      toolEvents[eventIndex] = { ...toolEvents[eventIndex], ...summary };
    } else {
      toolEvents.push({
        name: update.name,
        label: toolLabel(update.name),
        ...summary,
      });
    }

    next[assistantIndex] = { ...current, toolEvents };
    return next;
  }

  return messages;
}
