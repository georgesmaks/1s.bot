import { describe, expect, it } from "vitest";
import { getDefaultAssistantPageContext, sanitizeAssistantContext } from "./assistant-context";

describe("getDefaultAssistantPageContext", () => {
  it("returns a useful title and summary for every known SYN route", () => {
    const routes = [
      "/",
      "/developers",
      "/developers/api-inspector",
      "/providers",
      "/playground",
      "/status",
      "/docs",
      "/privacy",
      "/faq",
      "/about",
    ];

    for (const route of routes) {
      const context = getDefaultAssistantPageContext(route);
      expect(context.pathname).toBe(route);
      expect(context.title.length).toBeGreaterThan(0);
      expect(context.summary.length).toBeGreaterThan(20);
    }
  });

  it("matches the API Inspector route before the broader Developer Tools route", () => {
    expect(getDefaultAssistantPageContext("/developers/api-inspector").title).toBe("API Inspector");
    expect(getDefaultAssistantPageContext("/developers/api-inspector/history").title).toBe("API Inspector");
  });

  it("uses a safe fallback for unknown routes", () => {
    const context = getDefaultAssistantPageContext("/unexpected-route");
    expect(context.title).toBe("SYN API Check");
    expect(context.summary).toContain("SYN API Check");
  });
});

describe("sanitizeAssistantContext", () => {
  it("drops secret-like fact keys and redacts secret values", () => {
    const context = sanitizeAssistantContext({
      pathname: "/providers",
      title: "Providers",
      summary: "Provider diagnostics",
      facts: {
        provider: "gemini",
        apiKey: "sk-super-secret-value",
        authorization: "Bearer private-token",
        status: "valid",
        endpoint: "https://example.com/health?api_key=secret#fragment",
        note: "Key was sk-abcdefghijklmnopqrstuvwxyz",
      },
    });

    expect(context.facts).toEqual({
      provider: "gemini",
      status: "valid",
      endpoint: "https://example.com/health",
      note: "Key was [redacted]",
    });
    expect(JSON.stringify(context)).not.toContain("secret");
    expect(JSON.stringify(context)).not.toContain("private-token");
  });

  it("caps individual strings and the complete serialized context", () => {
    const context = sanitizeAssistantContext({
      pathname: "/providers",
      title: "P".repeat(500),
      summary: "S".repeat(5000),
      facts: Object.fromEntries(Array.from({ length: 30 }, (_, index) => ["fact" + index, "x".repeat(500)])),
    });

    expect(context.title.length).toBeLessThanOrEqual(80);
    expect(context.summary.length).toBeLessThanOrEqual(240);
    expect(Object.keys(context.facts).length).toBeLessThanOrEqual(8);
    expect(JSON.stringify(context).length).toBeLessThanOrEqual(1200);
  });


  it("does not retain unsupported object or array values", () => {
    const context = sanitizeAssistantContext({
      pathname: "/providers",
      title: "Providers",
      summary: "Provider diagnostics",
      facts: {
        provider: "gemini",
        unsupported: [{ nested: "private-value" }],
        nested: { token: "secret" },
        status: "ready",
      },
    });

    expect(context.facts).toEqual({ provider: "gemini", status: "ready" });
    expect(JSON.stringify(context)).not.toContain("private-value");
    expect(JSON.stringify(context)).not.toContain("secret");
  });

  it("redacts credentials and secret query parameters from user-authored text", async () => {
    const { sanitizeAssistantText } = await import("./assistant-context");
    const text = sanitizeAssistantText("Inspect https://example.com/health?token=private and api_key=very-secret with Bearer abcdef123456, gsk_abcdefghijklmnopqrstuv, xai-abcdefghijklmnopqrstuv, hf_abcdefghijklmnopqrstuv and eyJabcdefghijklmnopqrstuv.abcdefghijklmnop.abcdefghijklmnop.");
    expect(text).toContain("https://example.com/health");
    expect(text).not.toContain("private");
    expect(text).not.toContain("very-secret");
    expect(text).not.toContain("abcdef123456");
    expect(text).not.toContain("gsk_abcdefghijklmnopqrstuv");
    expect(text).not.toContain("xai-abcdefghijklmnopqrstuv");
    expect(text).not.toContain("hf_abcdefghijklmnopqrstuv");
    expect(text).not.toContain("eyJabcdefghijklmnopqrstuv");
    expect(text).toContain("[redacted]");
  });

  it("does not retain unsupported object or array values", () => {
    const context = sanitizeAssistantContext({
      pathname: "/providers",
      title: "Providers",
      summary: "Provider diagnostics",
      facts: {
        provider: "gemini",
        unsupported: [{ nested: "private-value" }],
        nested: { token: "secret" },
        status: "ready",
      },
    });

    expect(context.facts).toEqual({ provider: "gemini", status: "ready" });
    expect(JSON.stringify(context)).not.toContain("private-value");
    expect(JSON.stringify(context)).not.toContain("secret");
  });
});

describe("dynamic page context builders", () => {
  it("shares only the safe endpoint reference and inspection summary", async () => {
    const { buildInspectorContext } = await import("./assistant-context");
    const context = buildInspectorContext(
      "https://api.example.com/health?api_key=secret-value#private",
      {
        status: "healthy",
        http: { status: 200, durationMs: 93 },
        security: { https: true, redirects: 1 },
        checks: [{ name: "HTTP connection", status: "healthy", detail: "HTTP 200 OK" }],
        response: { preview: "{\"private\":\"body\"}" },
        headers: { authorization: "Bearer hidden-token" },
      },
    );
    expect(context.facts).toEqual({
      endpoint: "https://api.example.com/health",
      inspectionStatus: "healthy",
      httpStatus: 200,
      latencyMs: 93,
      https: true,
      redirects: 1,
      checkCount: 1,
    });
    expect(JSON.stringify(context)).not.toContain("secret-value");
    expect(JSON.stringify(context)).not.toContain("hidden-token");
    expect(JSON.stringify(context)).not.toContain("private");
  });

  it("shares provider identity and validation status but never a credential", async () => {
    const { buildProviderContext } = await import("./assistant-context");
    const context = buildProviderContext("gemini", true, 4);
    expect(context.facts).toEqual({ provider: "gemini", validationStatus: "verified", modelCount: 4 });
  });

  it("shares Playground provider/model state without prompt or output content", async () => {
    const { buildPlaygroundContext } = await import("./assistant-context");
    const context = buildPlaygroundContext("openai", "gpt-5", true, true, false);
    expect(context.facts).toEqual({ provider: "openai", model: "gpt-5", validated: true, hasOutput: true, busy: false });
    expect(JSON.stringify(context)).not.toContain("prompt");
    expect(JSON.stringify(context)).not.toContain("model-output");
  });

  it("shares only the public status coverage state", async () => {
    const { buildStatusContext } = await import("./assistant-context");
    const context = buildStatusContext(false, 4);
    expect(context.facts).toEqual({ monitoringStatus: "not_active", officialSourceCount: 4 });
  });
});
