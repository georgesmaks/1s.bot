export type LandingTargetKind = "endpoint" | "provider" | "model" | "mcp" | "unknown";

export function classifyLandingTarget(value: string): LandingTargetKind {
  const input = value.trim();
  if (!input) return "unknown";
  if (/^https?:\/\//i.test(input)) {
    return /\/mcp(?:\/|$|\?)/i.test(input) ? "mcp" : "endpoint";
  }
  if (/^(mcp|stdio):/i.test(input) || /\bmcp\b/i.test(input)) return "mcp";
  if (/^(gpt-|claude-|gemini-|llama-|mistral-|deepseek-|qwen-|grok-|@cf\/)/i.test(input)) return "model";
  if (/openai|gemini|anthropic|claude|groq|mistral|openrouter|cerebras|sambanova|cloudflare|z\.ai|grok|xai/i.test(input)) {
    return "provider";
  }
  return "unknown";
}
