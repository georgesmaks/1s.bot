import { describe, expect, it } from "vitest";
import { detectProvider, getProvider, providers } from "./providers";

describe("provider registry", () => {
  it("includes the supported provider adapters", () => {
    expect(providers.map(provider => provider.id)).toEqual([
      "openai", "gemini", "anthropic", "groq", "mistral", "xai", "openrouter", "cloudflare",
    ]);
  });

  it("recognizes high-confidence provider key signatures", () => {
    expect(detectProvider("sk-ant-api03-example-token").provider?.id).toBe("anthropic");
    expect(detectProvider("gsk_exampletoken").provider?.id).toBe("groq");
    expect(detectProvider("sk-or-v1-" + "a".repeat(64)).provider?.id).toBe("openrouter");
    expect(detectProvider("sk-proj-example-project-key").provider?.id).toBe("openai");
    expect(detectProvider("AIzaSyExampleLegacyGeminiKey").provider?.id).toBe("gemini");
    expect(detectProvider("cfk_" + "A".repeat(40) + "0").provider?.id).toBe("cloudflare");
    expect(detectProvider("cfut_" + "A".repeat(40) + "0").provider?.id).toBe("cloudflare");
    expect(detectProvider("cfat_" + "A".repeat(40) + "0").provider?.id).toBe("cloudflare");
  });

  it("recognizes the newer Google authorization-key family", () => {
    const result = detectProvider("AQ." + "A".repeat(64));
    expect(result.provider?.id).toBe("gemini");
    expect(result.confidence).toBe("high");
  });

  it("does not guess OpenAI from a generic sk prefix", () => {
    const result = detectProvider("sk-" + "x".repeat(48));
    expect(result.provider).toBeNull();
    expect(result.confidence).toBe("low");
  });

  it("does not guess Mistral, xAI or Cloudflare from arbitrary tokens", () => {
    expect(detectProvider("some-long-placeholder-token-value").provider).toBeNull();
    expect(detectProvider("random-token-12345678901234567890").provider).toBeNull();
  });

  it("returns null for unknown provider ids", () => {
    expect(getProvider("made-up")).toBeNull();
  });
});
