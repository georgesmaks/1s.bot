import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { executeAssistantTool } from "./assistant-tools";

const fetchMock = vi.fn();

function jsonResponse(data: unknown, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: { "Content-Type": "application/json" },
  });
}

beforeEach(() => {
  fetchMock.mockReset();
  vi.stubGlobal("fetch", fetchMock);
});

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("executeAssistantTool", () => {
  it("rejects unknown tool names without fetching", async () => {
    const result = await executeAssistantTool("delete_dns_record", {});
    expect(result).toEqual({ ok: false, error: "This assistant tool is not available." });
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("rejects invalid or credential-bearing endpoint URL arguments", async () => {
    for (const args of [
      {},
      { url: 42 },
      { url: "https://example.com/?api_key=do-not-send" },
      { url: "https://user:password@example.com/health" },
      { url: "https://example.com/" + "a".repeat(2050) },
    ]) {
      const result = await executeAssistantTool("inspect_public_endpoint", args);
      expect(result.ok).toBe(false);
    }
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("calls only the existing API check route and omits response bodies and headers", async () => {
    fetchMock.mockResolvedValueOnce(jsonResponse({
      url: "https://example.com/health?token=private",
      checkedAt: "2026-12-21T00:00:00.000Z",
      status: "healthy",
      summary: "The endpoint responded successfully. Authorization: Bearer private-summary-token.",
      http: { status: 200, statusText: "OK", ok: true, durationMs: 93, contentType: "application/json", contentLength: "100", server: "Vercel", poweredBy: null, cacheControl: "no-store" },
      security: { https: true, tls: "https", redirects: 0 },
      response: { kind: "json", preview: "{\"token\":\"must-not-reach-model\"}", validJson: true, topLevelKeys: ["status", "api_key", "secret"] },
      headers: { authorization: "Bearer must-not-reach-model" },
      checks: [{ name: "HTTP connection", status: "healthy", detail: "HTTP 200 OK" }],
    }));

    const result = await executeAssistantTool("inspect_public_endpoint", { url: "https://example.com/health" });

    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(fetchMock).toHaveBeenCalledWith("/api/check", expect.objectContaining({
      method: "POST",
      headers: { "Content-Type": "application/json" },
      cache: "no-store",
      credentials: "omit",
      body: JSON.stringify({ url: "https://example.com/health" }),
    }));
    expect(result).toMatchObject({
      ok: true,
      data: {
        status: "healthy",
        http: { status: 200, durationMs: 93, contentType: "application/json" },
        security: { https: true, redirects: 0 },
        response: { topLevelKeys: ["status"] },
      },
    });
    expect(JSON.stringify(result)).not.toContain("must-not-reach-model");
    expect(JSON.stringify(result)).not.toContain("authorization");
    expect(JSON.stringify(result)).not.toContain("token=private");
    expect(JSON.stringify(result)).not.toContain("private-summary-token");
  });

  it("lists public provider metadata without sending credentials", async () => {
    fetchMock.mockResolvedValueOnce(jsonResponse({
      providers: [{ id: "gemini", name: "Google Gemini", description: "Multimodal models", capabilities: ["Generate Content", "gsk_abcdefghijklmnopqrstuv"], website: "https://ai.google.dev", docs: "https://ai.google.dev/docs" }],
    }));

    const result = await executeAssistantTool("list_supported_providers", {});

    expect(fetchMock).toHaveBeenCalledWith("/api/providers", expect.objectContaining({ method: "GET", cache: "no-store", credentials: "omit" }));
    expect(result).toMatchObject({ ok: true, data: { providers: [{ id: "gemini", name: "Google Gemini" }] } });
    expect(JSON.stringify(result)).not.toContain("apiKey");
    expect(JSON.stringify(result)).not.toContain("gsk_abcdefghijklmnopqrstuv");
  });

  it("reads service health only from the SYN health endpoint", async () => {
    fetchMock.mockResolvedValueOnce(jsonResponse({
      status: "ok",
      service: "syn-api-check",
      timestamp: "2026-12-21T00:00:00.000Z",
      checks: { application: "ok" },
    }));

    const result = await executeAssistantTool("check_syn_service_health", {});

    expect(fetchMock).toHaveBeenCalledWith("/api/health", expect.objectContaining({ method: "GET", cache: "no-store", credentials: "omit" }));
    expect(result).toMatchObject({ ok: true, data: { status: "ok", service: "syn-api-check", checks: { application: "ok" } } });
  });

  it("bounds large tool responses and reports non-2xx responses as failures", async () => {
    fetchMock.mockResolvedValueOnce(jsonResponse({
      providers: Array.from({ length: 20 }, (_, index) => ({ id: "large-" + index, name: "x".repeat(80), description: "y".repeat(200), capabilities: Array.from({ length: 10 }, () => "capability") })),
    }));
    const large = await executeAssistantTool("list_supported_providers", {});
    expect(large.ok).toBe(true);
    expect(JSON.stringify(large).length).toBeLessThanOrEqual(1700);
    expect(JSON.stringify(large)).toContain("truncated");

    fetchMock.mockResolvedValueOnce(jsonResponse({ error: "Too many requests." }, 429));
    const limited = await executeAssistantTool("list_supported_providers", {});
    expect(limited).toEqual({ ok: false, error: "SYN tool endpoint returned HTTP 429." });
  });
});
