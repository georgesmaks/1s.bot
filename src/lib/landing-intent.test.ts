import { describe, expect, it } from "vitest";
import { classifyLandingTarget } from "./landing-intent";

describe("classifyLandingTarget", () => {
  it("recognizes public HTTP and HTTPS URLs as endpoints", () => {
    expect(classifyLandingTarget("https://api.example.com/health")).toBe("endpoint");
    expect(classifyLandingTarget("http://status.example.org")).toBe("endpoint");
  });

  it("routes MCP endpoint URLs and MCP transport inputs to the MCP workflow", () => {
    expect(classifyLandingTarget("https://example.com/mcp")).toBe("mcp");
    expect(classifyLandingTarget("https://example.com/mcp/tools")).toBe("mcp");
    expect(classifyLandingTarget("stdio:node server.js")).toBe("mcp");
    expect(classifyLandingTarget("MCP server")).toBe("mcp");
  });

  it("recognizes common model identifiers", () => {
    expect(classifyLandingTarget("gpt-4.1")).toBe("model");
    expect(classifyLandingTarget("claude-sonnet-4")).toBe("model");
    expect(classifyLandingTarget("gemini-2.5-pro")).toBe("model");
    expect(classifyLandingTarget("@cf/meta/llama")).toBe("model");
  });

  it("recognizes supported provider names", () => {
    expect(classifyLandingTarget("OpenAI")).toBe("provider");
    expect(classifyLandingTarget("Cloudflare Workers AI")).toBe("provider");
    expect(classifyLandingTarget("OpenRouter")).toBe("provider");
  });

  it("keeps unrecognized input in the safe unknown state", () => {
    expect(classifyLandingTarget("not a service")).toBe("unknown");
    expect(classifyLandingTarget("")).toBe("unknown");
  });
});
