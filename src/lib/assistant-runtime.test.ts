import { describe, expect, it, vi } from "vitest";
import {
  buildAssistantHistory,
  buildAssistantPrompt,
  getAllowedAssistantTools,
  runAssistantToolLoop,
  type AssistantChatResponse,
  type AssistantChatSession,
  type AssistantStreamResult,
} from "./assistant-runtime";
import type { AssistantToolResult } from "./assistant-tools";

type ToolCall = { name: string; args: object };

async function* streamOf(...parts: string[]) {
  for (const part of parts) yield { text: () => part };
}

function streamResult(parts: string[], calls: ToolCall[] = []): AssistantStreamResult {
  return {
    stream: streamOf(...parts),
    response: Promise.resolve({
      text: () => parts.join(""),
      functionCalls: () => calls,
    } satisfies AssistantChatResponse),
  };
}

function fakeChat(results: AssistantStreamResult[]) {
  const sendMessageStream = vi.fn<AssistantChatSession["sendMessageStream"]>(async () => {
    const next = results.shift();
    if (!next) throw new Error("No fake model response remains.");
    return next;
  });
  return { chat: { sendMessageStream } as unknown as AssistantChatSession, sendMessageStream };
}

describe("buildAssistantHistory", () => {
  it("keeps the last six complete turns and preserves Firebase chat role order", () => {
    const history = buildAssistantHistory(Array.from({ length: 15 }, (_, index) => ({
      role: index % 2 === 0 ? "user" as const : "assistant" as const,
      text: "message-" + index,
    })));

    expect(history).toHaveLength(12);
    expect(history[0]).toMatchObject({ role: "user", parts: [{ text: "message-2" }] });
    expect(history[11]).toMatchObject({ role: "model", parts: [{ text: "message-13" }] });
    expect(history.every((item, index) => item.role === (index % 2 === 0 ? "user" : "model"))).toBe(true);
  });

  it("drops a trailing user message when the previous assistant turn failed", () => {
    const history = buildAssistantHistory([
      { role: "user", text: "first question" },
      { role: "assistant", text: "first answer" },
      { role: "user", text: "request that failed" },
    ]);

    expect(history).toHaveLength(2);
    expect(history.map((item) => item.role)).toEqual(["user", "model"]);
  });

  it("drops an empty assistant response and its incomplete user turn", () => {
    const history = buildAssistantHistory([
      { role: "user", text: "first question" },
      { role: "assistant", text: "first answer" },
      { role: "user", text: "second question" },
      { role: "assistant", text: "" },
    ]);

    expect(history).toHaveLength(2);
    expect(history.map((item) => item.role)).toEqual(["user", "model"]);
  });

  it("redacts credential-like text from conversation history", () => {
    const history = buildAssistantHistory([{ role: "user", text: "My api_key=very-secret and Bearer abcdef123456" }, { role: "assistant", text: "I can help without the key." }]);
    const serialized = JSON.stringify(history);
    expect(serialized).not.toContain("very-secret");
    expect(serialized).not.toContain("abcdef123456");
    expect(serialized).toContain("[redacted]");
  });
});

describe("buildAssistantPrompt", () => {
  it("includes the current page summary and sanitized facts without query credentials", () => {
    const prompt = buildAssistantPrompt(
      "Inspect https://api.example.com/health?token=private",
      {
        pathname: "/developers/api-inspector",
        title: "API Inspector",
        summary: "Inspect a public endpoint.",
        facts: { endpoint: "https://api.example.com/health?api_key=secret", inspectionStatus: "not_run" },
      },
    );

    expect(prompt).toContain("API Inspector");
    expect(prompt).toContain("Inspect a public endpoint.");
    expect(prompt).toContain("https://api.example.com/health");
    expect(prompt).not.toContain("private");
    expect(prompt).not.toContain("secret");
  });
});

describe("runAssistantToolLoop", () => {
  it("streams a normal response when no tool is requested", async () => {
    const { chat, sendMessageStream } = fakeChat([streamResult(["The ", "service ", "is healthy."])]);
    const updates: unknown[] = [];
    const answer = await runAssistantToolLoop(chat, "Explain health", (update) => updates.push(update));

    expect(answer).toBe("The service is healthy.");
    expect(sendMessageStream).toHaveBeenCalledWith("Explain health");
    expect(updates).toEqual([
      { type: "text", text: "The " },
      { type: "text", text: "The service " },
      { type: "text", text: "The service is healthy." },
    ]);
  });

  it("executes a declared tool and sends the real function response back to Gemini", async () => {
    const { chat, sendMessageStream } = fakeChat([
      streamResult([], [{ name: "check_syn_service_health", args: {} }]),
      streamResult(["SYN health is ok."]),
    ]);
    const executeTool = vi.fn<(...args: [string, unknown]) => Promise<AssistantToolResult>>()
      .mockResolvedValue({ ok: true, data: { status: "ok" } });
    const updates: unknown[] = [];

    const answer = await runAssistantToolLoop(chat, "Check SYN", (update) => updates.push(update), { executeTool, allowedToolNames: new Set(["check_syn_service_health"]) });

    expect(answer).toBe("SYN health is ok.");
    expect(executeTool).toHaveBeenCalledWith("check_syn_service_health", {});
    expect(sendMessageStream).toHaveBeenNthCalledWith(2, [{
      type: "functionResponse", functionResponse: { name: "check_syn_service_health", response: { ok: true, data: { status: "ok" } } },
    }]);
    expect(updates).toContainEqual({ type: "tool-start", name: "check_syn_service_health" });
    expect(updates).toContainEqual({ type: "tool-result", name: "check_syn_service_health", result: { ok: true, data: { status: "ok" } } });
  });

  it("executes at most three tools per user turn and returns a limit response for extras", async () => {
    const calls = ["list_supported_providers", "check_syn_service_health", "inspect_public_endpoint", "unknown_fourth"]
      .map((name) => ({ name, args: name === "inspect_public_endpoint" ? { url: "https://example.com" } : {} }));
    const { chat, sendMessageStream } = fakeChat([
      streamResult([], calls),
      streamResult(["Only three checks were run."]),
    ]);
    const executeTool = vi.fn<(...args: [string, unknown]) => Promise<AssistantToolResult>>()
      .mockResolvedValue({ ok: true, data: { status: "ok" } });

    const answer = await runAssistantToolLoop(chat, "Run checks", () => {}, { executeTool, allowedToolNames: new Set(["list_supported_providers", "check_syn_service_health", "inspect_public_endpoint", "unknown_fourth"]) });

    expect(answer).toBe("Only three checks were run.");
    expect(executeTool).toHaveBeenCalledTimes(3);
    const responseParts = sendMessageStream.mock.calls[1]?.[0];
    expect(Array.isArray(responseParts)).toBe(true);
    if (!Array.isArray(responseParts)) throw new Error("Expected function response parts.");
    expect(responseParts).toHaveLength(4);
    expect(responseParts[3]).toEqual({
      type: "functionResponse",
      functionResponse: { name: "unknown_fourth", response: { ok: false, error: "Tool call limit reached for this turn." } },
    });
  });

  it("returns failed tool results to the model without converting them to success", async () => {
    const { chat, sendMessageStream } = fakeChat([
      streamResult([], [{ name: "list_supported_providers", args: {} }]),
      streamResult(["The provider list could not be loaded."]),
    ]);
    const executeTool = vi.fn<(...args: [string, unknown]) => Promise<AssistantToolResult>>()
      .mockResolvedValue({ ok: false, error: "SYN tool endpoint returned HTTP 503." });

    await runAssistantToolLoop(chat, "List providers", () => {}, { executeTool, allowedToolNames: new Set(["list_supported_providers"]) });

    expect(sendMessageStream).toHaveBeenNthCalledWith(2, [{
      type: "functionResponse", functionResponse: { name: "list_supported_providers", response: { ok: false, error: "SYN tool endpoint returned HTTP 503." } },
    }]);
  });

  it("converts thrown tool errors into explicit failures", async () => {
    const { chat, sendMessageStream } = fakeChat([
      streamResult([], [{ name: "check_syn_service_health", args: {} }]),
      streamResult(["The check failed."]),
    ]);
    const executeTool = vi.fn().mockRejectedValue(new Error("internal exception"));

    await runAssistantToolLoop(chat, "Check status", () => {}, { executeTool, allowedToolNames: new Set(["check_syn_service_health"]) });

    expect(sendMessageStream).toHaveBeenNthCalledWith(2, [{
      type: "functionResponse", functionResponse: { name: "check_syn_service_health", response: { ok: false, error: "Tool execution failed." } },
    }]);
  });
});

describe("getAllowedAssistantTools", () => {
  it("does not authorize live tools for a general explanation", () => {
    expect([...getAllowedAssistantTools("Explain this page")]).toEqual([]);
  });

  it("authorizes endpoint inspection only for an explicit action and target", () => {
    expect([...getAllowedAssistantTools("Please test https://example.com/health")]).toEqual(["inspect_public_endpoint"]);
    expect([...getAllowedAssistantTools("Test the current endpoint")]).toEqual(["inspect_public_endpoint"]);
    expect([...getAllowedAssistantTools("What does https://example.com/health do?")]).toEqual([]);
  });

  it("authorizes provider discovery only when the user asks for provider information", () => {
    expect([...getAllowedAssistantTools("Which providers does SYN support?")]).toEqual(["list_supported_providers"]);
    expect([...getAllowedAssistantTools("Explain provider setup")]).toEqual([]);
  });

  it("authorizes health checks only when the user asks about SYN service health", () => {
    expect([...getAllowedAssistantTools("Check SYN service health")]).toEqual(["check_syn_service_health"]);
    expect([...getAllowedAssistantTools("Explain the service status page")]).toEqual([]);
    expect([...getAllowedAssistantTools("What is the current status of SYN right now?")]).toEqual(["check_syn_service_health"]);
  });
  
  it("does not inspect a selected endpoint when the user only asks for SYN health", () => {
    expect([...getAllowedAssistantTools("Check SYN service health")]).toEqual(["check_syn_service_health"]);
  });

  it("does not poll health for a conceptual question about the status page", () => {
    expect([...getAllowedAssistantTools("What is the SYN status page?")]).toEqual([]);
  });

  it("authorizes a direct live availability question", () => {
    expect([...getAllowedAssistantTools("Is SYN online?")]).toEqual(["check_syn_service_health"]);
  });
});

describe("tool policy enforcement", () => {
  it("does not execute a model-requested tool unless the user's request authorized it", async () => {
    const { chat, sendMessageStream } = fakeChat([
      streamResult([], [{ name: "inspect_public_endpoint", args: { url: "https://example.com" } }]),
      streamResult(["I can explain the endpoint without running a check."]),
    ]);
    const executeTool = vi.fn<(...args: [string, unknown]) => Promise<AssistantToolResult>>()
      .mockResolvedValue({ ok: true, data: { status: "healthy" } });

    const answer = await runAssistantToolLoop(chat, "Explain this URL", () => {}, { executeTool, allowedToolNames: new Set() });

    expect(answer).toBe("I can explain the endpoint without running a check.");
    expect(executeTool).not.toHaveBeenCalled();
    const responseParts = sendMessageStream.mock.calls[1]?.[0];
    expect(Array.isArray(responseParts)).toBe(true);
    if (!Array.isArray(responseParts)) throw new Error("Expected a denied function response.");
    expect(responseParts[0]).toMatchObject({
      type: "functionResponse",
      functionResponse: { response: { ok: false, error: "This tool was not explicitly requested by the user." } },
    });
  });
});
