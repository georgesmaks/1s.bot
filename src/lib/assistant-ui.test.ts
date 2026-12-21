import { describe, expect, it } from "vitest";
import { applyAssistantUpdate, toolLabel, type AskSynMessage } from "./assistant-ui";

describe("applyAssistantUpdate", () => {
  it("adds a running tool event without mutating existing messages", () => {
    const messages: AskSynMessage[] = [{ role: "assistant", text: "Checking." }];
    const next = applyAssistantUpdate(messages, { type: "tool-start", name: "check_syn_service_health" });

    expect(next[0].toolEvents).toEqual([{ name: "check_syn_service_health", label: "Checking SYN health", status: "running" }]);
    expect(messages[0].toolEvents).toBeUndefined();
  });

  it("updates the matching running event with a verified health result", () => {
    const messages: AskSynMessage[] = [{
      role: "assistant",
      text: "",
      toolEvents: [{ name: "check_syn_service_health", label: "Checking SYN health", status: "running" }],
    }];
    const next = applyAssistantUpdate(messages, {
      type: "tool-result",
      name: "check_syn_service_health",
      result: { ok: true, data: { status: "ok", service: "syn-api-check" } },
    });

    expect(next[0].toolEvents?.[0]).toMatchObject({ status: "success", detail: "SYN status: ok" });
  });

  it("shows an unhealthy endpoint result as a warning, not a successful check", () => {
    const messages: AskSynMessage[] = [{
      role: "assistant",
      text: "",
      toolEvents: [{ name: "inspect_public_endpoint", label: "Inspecting public endpoint", status: "running" }],
    }];
    const next = applyAssistantUpdate(messages, {
      type: "tool-result",
      name: "inspect_public_endpoint",
      result: { ok: true, data: { status: "error", http: { status: 503, durationMs: 40 } } },
    });

    expect(next[0].toolEvents?.[0]).toMatchObject({ status: "warning", detail: "Endpoint status: error · HTTP 503 · 40 ms" });
  });

  it("shows failed tool execution as an error", () => {
    const messages: AskSynMessage[] = [{
      role: "assistant",
      text: "",
      toolEvents: [{ name: "list_supported_providers", label: "Loading supported providers", status: "running" }],
    }];
    const next = applyAssistantUpdate(messages, {
      type: "tool-result",
      name: "list_supported_providers",
      result: { ok: false, error: "SYN tool endpoint returned HTTP 429." },
    });

    expect(next[0].toolEvents?.[0]).toMatchObject({ status: "error", detail: "SYN tool endpoint returned HTTP 429." });
  });

  it("preserves tool activity when streamed assistant text changes", () => {
    const messages: AskSynMessage[] = [{
      role: "assistant",
      text: "Checking.",
      toolEvents: [{ name: "check_syn_service_health", label: "Checking SYN health", status: "success", detail: "SYN status: ok" }],
    }];
    const next = applyAssistantUpdate(messages, { type: "text", text: "SYN is healthy." });

    expect(next[0].text).toBe("SYN is healthy.");
    expect(next[0].toolEvents).toEqual(messages[0].toolEvents);
  });

  it("uses a safe generic label for unknown tool names", () => {
    expect(toolLabel("unexpected_tool")).toBe("SYN diagnostic tool");
  });
});
