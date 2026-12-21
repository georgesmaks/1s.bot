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
      "/dns",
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
      pathname: "/dns",
      title: "DNS Manager",
      summary: "Read-only DNS dashboard",
      facts: {
        zone: "example.com",
        records: [{ name: "@", value: "private-record" }],
        nested: { token: "secret" },
      },
    });

    expect(context.facts).toEqual({ zone: "example.com" });
    expect(JSON.stringify(context)).not.toContain("private-record");
    expect(JSON.stringify(context)).not.toContain("secret");
  });
});
