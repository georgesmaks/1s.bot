import { describe, expect, it, vi } from "vitest";
import {
  classifyRoutingError,
  DEFAULT_FREE_AI_CANDIDATES,
  executeWithModelFallback,
  ModelCooldownStore,
  parseRetryAfterMs,
  selectEligibleCandidates,
} from "@/lib/ai-routing";

describe("ai-routing capability-aware free-tier fallback", () => {
  it("keeps every default candidate strictly on freeTier", () => {
    expect(DEFAULT_FREE_AI_CANDIDATES.length).toBeGreaterThanOrEqual(4);
    for (const candidate of DEFAULT_FREE_AI_CANDIDATES) {
      expect(candidate.freeTier).toBe(true);
    }
  });

  it("filters candidates by required capabilities and available providers", () => {
    const { eligible } = selectEligibleCandidates(DEFAULT_FREE_AI_CANDIDATES, {
      requiredCapabilities: ["streaming", "toolCalling"],
      availableProviders: new Set(["gemini", "groq"]),
    });

    expect(eligible.some((c) => c.id === "groq-llama-instant")).toBe(false);
    expect(eligible.some((c) => c.id === "groq-llama-versatile")).toBe(true);
    expect(eligible[0].id).toBe("gemini-primary");
  });

  it("skips cooling-down models until cooldown expires", () => {
    const cooldowns = new ModelCooldownStore();
    cooldowns.markCooldown("gemini-primary", 60_000, 1_000);

    const duringCooldown = selectEligibleCandidates(DEFAULT_FREE_AI_CANDIDATES, {
      requiredCapabilities: ["streaming", "toolCalling"],
      availableProviders: new Set(["gemini"]),
      cooldowns,
      now: 10_000,
    });
    expect(duringCooldown.skippedCoolingDown).toEqual(["gemini-primary"]);
    expect(duringCooldown.eligible[0].id).toBe("gemini-flash-fallback");

    const afterCooldown = selectEligibleCandidates(DEFAULT_FREE_AI_CANDIDATES, {
      requiredCapabilities: ["streaming", "toolCalling"],
      availableProviders: new Set(["gemini"]),
      cooldowns,
      now: 62_000,
    });
    expect(afterCooldown.skippedCoolingDown).toEqual([]);
    expect(afterCooldown.eligible[0].id).toBe("gemini-primary");
  });

  it("classifies quota, transient, and non-retryable errors accurately", () => {
    expect(classifyRoutingError({ status: 429, message: "RESOURCE_EXHAUSTED" })).toBe("quota");
    expect(classifyRoutingError(new Error("Rate limit exceeded"))).toBe("quota");
    expect(classifyRoutingError({ status: 503, message: "Service unavailable" })).toBe("transient");
    expect(classifyRoutingError(new Error("Request timed out"))).toBe("transient");
    expect(classifyRoutingError({ status: 401, message: "Unauthorized" })).toBe("non_retryable");
    expect(classifyRoutingError({ status: 400, message: "Invalid argument" })).toBe("non_retryable");
  });

  it("clamps Retry-After hints within maxDelayMs", () => {
    expect(parseRetryAfterMs({ retryAfter: "3" }, 2_000)).toBe(2_000);
    expect(parseRetryAfterMs({ retryAfter: 1 }, 2_000)).toBe(1_000);
    expect(parseRetryAfterMs({ retryAfterMs: 450 }, 2_000)).toBe(450);
    expect(parseRetryAfterMs(new Error("none"), 2_000)).toBeNull();
  });

  it("falls back from rate-limited Gemini models to connected Groq free model and records cooldown", async () => {
    const cooldowns = new ModelCooldownStore();
    const runner = vi.fn(async (candidate) => {
      if (candidate.provider === "gemini") {
        const err = new Error("RESOURCE_EXHAUSTED: quota exceeded") as Error & { status?: number };
        err.status = 429;
        throw err;
      }
      return `answered-by:${candidate.model}`;
    });

    const result = await executeWithModelFallback(DEFAULT_FREE_AI_CANDIDATES, runner, {
      requiredCapabilities: ["streaming", "toolCalling"],
      availableProviders: new Set(["gemini", "groq"]),
      cooldowns,
      nowFn: () => 1_000,
    });

    expect(result.value).toBe("answered-by:llama-3.3-70b-versatile");
    expect(result.route.provider).toBe("groq");
    expect(result.route.fallbackUsed).toBe(true);
    expect(cooldowns.isCoolingDown("gemini-primary", 5_000)).toBe(true);
    expect(cooldowns.isCoolingDown("gemini-flash-fallback", 5_000)).toBe(true);
    expect(cooldowns.isCoolingDown("gemini-flash-lite-fallback", 5_000)).toBe(true);
    // Quota error jumps directly to the next model without retrying the exhausted one.
    expect(runner).toHaveBeenCalledTimes(4);
  });

  it("retries transient errors with bounded backoff before falling back", async () => {
    const sleep = vi.fn(async () => {});
    const cooldowns = new ModelCooldownStore();
    let calls = 0;

    const result = await executeWithModelFallback(DEFAULT_FREE_AI_CANDIDATES, async (candidate) => {
      calls += 1;
      if (candidate.id === "gemini-primary") {
        const err = new Error("Temporarily unavailable") as Error & { status?: number };
        err.status = 503;
        throw err;
      }
      return candidate.id;
    }, {
      requiredCapabilities: ["streaming", "toolCalling"],
      availableProviders: new Set(["gemini"]),
      cooldowns,
      maxRetriesPerModel: 1,
      baseDelayMs: 100,
      maxDelayMs: 500,
      sleep,
      random: () => 0,
      nowFn: () => 1_000,
    });

    expect(result.value).toBe("gemini-flash-fallback");
    expect(calls).toBe(3); // 2 attempts on primary (initial + 1 retry) + 1 on fallback
    expect(sleep).toHaveBeenCalledTimes(1);
    expect(sleep).toHaveBeenCalledWith(100);
    expect(cooldowns.isCoolingDown("gemini-primary", 2_000)).toBe(true);
  });

  it("fails fast on non-retryable errors without burning retries or cascading", async () => {
    const runner = vi.fn(async () => {
      const err = new Error("Permission denied") as Error & { status?: number };
      err.status = 403;
      throw err;
    });

    await expect(
      executeWithModelFallback(DEFAULT_FREE_AI_CANDIDATES, runner, {
        requiredCapabilities: ["streaming", "toolCalling"],
        availableProviders: new Set(["gemini", "groq"]),
      }),
    ).rejects.toThrow("Permission denied");

    expect(runner).toHaveBeenCalledTimes(1);
  });
});
