export type AiRoutingProvider = "gemini" | "groq";
export type AiModelCapability = "streaming" | "toolCalling" | "structuredOutput";
export type AiErrorKind = "quota" | "transient" | "non_retryable";

export interface AiRoutingCandidate {
  id: string;
  provider: AiRoutingProvider;
  model: string;
  freeTier: true;
  capabilities: readonly AiModelCapability[];
  priority: number;
}

export interface AiRoutingMetadata {
  provider: AiRoutingProvider;
  model: string;
  candidateId: string;
  attemptCount: number;
  fallbackUsed: boolean;
  skippedCoolingDown: string[];
  attemptedModels: string[];
}

export interface AiFallbackResult<T> {
  value: T;
  route: AiRoutingMetadata;
}

/**
 * Ordered free-tier-only candidate catalog.
 * - Gemini models run through Firebase AI Logic (no raw API key in client code).
 * - Groq models are only selected when a connected server-side Groq adapter is available.
 */
export const DEFAULT_FREE_AI_CANDIDATES: readonly AiRoutingCandidate[] = [
  {
    id: "gemini-primary",
    provider: "gemini",
    model: "gemini-3.8-flash",
    freeTier: true,
    capabilities: ["streaming", "toolCalling", "structuredOutput"],
    priority: 10,
  },
  {
    id: "gemini-flash-fallback",
    provider: "gemini",
    model: "gemini-2.5-flash",
    freeTier: true,
    capabilities: ["streaming", "toolCalling", "structuredOutput"],
    priority: 20,
  },
  {
    id: "gemini-flash-lite-fallback",
    provider: "gemini",
    model: "gemini-2.5-flash-lite",
    freeTier: true,
    capabilities: ["streaming", "toolCalling", "structuredOutput"],
    priority: 30,
  },
  {
    id: "groq-llama-versatile",
    provider: "groq",
    model: "llama-3.3-70b-versatile",
    freeTier: true,
    capabilities: ["streaming", "toolCalling", "structuredOutput"],
    priority: 40,
  },
  {
    id: "groq-llama-instant",
    provider: "groq",
    model: "llama-3.1-8b-instant",
    freeTier: true,
    capabilities: ["streaming", "structuredOutput"],
    priority: 50,
  },
];

function extractStatus(error: unknown): number | null {
  if (!error || typeof error !== "object") return null;
  const record = error as Record<string, unknown>;
  for (const key of ["status", "statusCode", "httpStatus"]) {
    const val = record[key];
    if (typeof val === "number" && Number.isInteger(val)) return val;
  }
  return null;
}

function extractMessage(error: unknown): string {
  if (error instanceof Error) return error.message;
  if (typeof error === "string") return error;
  if (error && typeof error === "object") {
    const record = error as Record<string, unknown>;
    if (typeof record.message === "string") return record.message;
    if (typeof record.code === "string") return record.code;
  }
  return "";
}

export function classifyRoutingError(error: unknown): AiErrorKind {
  const status = extractStatus(error);
  const message = extractMessage(error).toLowerCase();

  if (status === 400 || status === 401 || status === 403 || status === 404) {
    return "non_retryable";
  }

  if (
    status === 429 ||
    /resource_exhausted|rate[_\s-]?limit|quota|too many requests|exceeded your current quota/.test(message)
  ) {
    return "quota";
  }

  if (
    status === 408 ||
    status === 500 ||
    status === 502 ||
    status === 503 ||
    status === 504 ||
    /unavailable|deadline_exceeded|timed out|timeout|overloaded|econnreset|network/.test(message)
  ) {
    return "transient";
  }

  if (/invalid[_\s-]?argument|unauthenticated|permission[_\s-]?denied|api[_\s-]?key|safety|blocked/.test(message)) {
    return "non_retryable";
  }

  return "non_retryable";
}

export function parseRetryAfterMs(error: unknown, maxDelayMs: number): number | null {
  if (!error || typeof error !== "object") return null;
  const record = error as Record<string, unknown>;

  if (typeof record.retryAfterMs === "number" && Number.isFinite(record.retryAfterMs) && record.retryAfterMs >= 0) {
    return Math.min(maxDelayMs, Math.round(record.retryAfterMs));
  }

  const retryAfter = record.retryAfter;
  if (typeof retryAfter === "number" && Number.isFinite(retryAfter) && retryAfter >= 0) {
    return Math.min(maxDelayMs, Math.round(retryAfter * 1_000));
  }
  if (typeof retryAfter === "string") {
    const seconds = Number(retryAfter.trim());
    if (Number.isFinite(seconds) && seconds >= 0) {
      return Math.min(maxDelayMs, Math.round(seconds * 1_000));
    }
  }

  return null;
}

export class ModelCooldownStore {
  private readonly untilById = new Map<string, number>();

  isCoolingDown(candidateId: string, now = Date.now()): boolean {
    return this.getRemainingMs(candidateId, now) > 0;
  }

  getRemainingMs(candidateId: string, now = Date.now()): number {
    const until = this.untilById.get(candidateId);
    if (!until) return 0;
    const remaining = until - now;
    if (remaining <= 0) {
      this.untilById.delete(candidateId);
      return 0;
    }
    return remaining;
  }

  markCooldown(candidateId: string, durationMs: number, now = Date.now()): void {
    if (!Number.isFinite(durationMs) || durationMs <= 0) return;
    const nextUntil = now + Math.round(durationMs);
    const current = this.untilById.get(candidateId) ?? 0;
    if (nextUntil > current) {
      this.untilById.set(candidateId, nextUntil);
    }
  }

  clear(candidateId?: string): void {
    if (candidateId) this.untilById.delete(candidateId);
    else this.untilById.clear();
  }
}

export interface SelectCandidatesOptions {
  requiredCapabilities?: readonly AiModelCapability[];
  availableProviders?: ReadonlySet<AiRoutingProvider>;
  cooldowns?: ModelCooldownStore;
  now?: number;
}

export function selectEligibleCandidates(
  candidates: readonly AiRoutingCandidate[],
  options: SelectCandidatesOptions = {},
): { eligible: AiRoutingCandidate[]; skippedCoolingDown: string[] } {
  const required = options.requiredCapabilities ?? [];
  const availableProviders = options.availableProviders;
  const cooldowns = options.cooldowns;
  const now = options.now ?? Date.now();
  const skippedCoolingDown: string[] = [];

  const eligible = candidates
    .filter((candidate) => {
      if (candidate.freeTier !== true) return false;
      if (availableProviders && !availableProviders.has(candidate.provider)) return false;
      if (!required.every((cap) => candidate.capabilities.includes(cap))) return false;
      if (cooldowns?.isCoolingDown(candidate.id, now)) {
        skippedCoolingDown.push(candidate.id);
        return false;
      }
      return true;
    })
    .slice()
    .sort((a, b) => a.priority - b.priority);

  return { eligible, skippedCoolingDown };
}

export interface ExecuteFallbackOptions extends SelectCandidatesOptions {
  maxRetriesPerModel?: number;
  maxTotalAttempts?: number;
  baseDelayMs?: number;
  maxDelayMs?: number;
  quotaCooldownMs?: number;
  transientCooldownMs?: number;
  sleep?: (ms: number) => Promise<void>;
  random?: () => number;
  nowFn?: () => number;
}

const defaultSleep = (ms: number) => new Promise<void>((resolve) => {
  setTimeout(resolve, ms);
});

export async function executeWithModelFallback<T>(
  candidates: readonly AiRoutingCandidate[],
  runner: (candidate: AiRoutingCandidate, attempt: number) => Promise<T>,
  options: ExecuteFallbackOptions = {},
): Promise<AiFallbackResult<T>> {
  const nowFn = options.nowFn ?? Date.now;
  const sleep = options.sleep ?? defaultSleep;
  const random = options.random ?? Math.random;
  const maxRetriesPerModel = Math.max(0, options.maxRetriesPerModel ?? 1);
  const maxTotalAttempts = Math.max(1, options.maxTotalAttempts ?? 6);
  const baseDelayMs = Math.max(0, options.baseDelayMs ?? 250);
  const maxDelayMs = Math.max(baseDelayMs, options.maxDelayMs ?? 2_000);
  const quotaCooldownMs = Math.max(0, options.quotaCooldownMs ?? 60_000);
  const transientCooldownMs = Math.max(0, options.transientCooldownMs ?? 15_000);

  const { eligible, skippedCoolingDown } = selectEligibleCandidates(candidates, {
    requiredCapabilities: options.requiredCapabilities,
    availableProviders: options.availableProviders,
    cooldowns: options.cooldowns,
    now: nowFn(),
  });

  if (eligible.length === 0) {
    const suffix = skippedCoolingDown.length
      ? " Eligible models are currently in rate-limit cooldown."
      : "";
    throw new Error(`No eligible free-tier AI model is currently available.${suffix}`);
  }

  let totalAttempts = 0;
  const attemptedModels: string[] = [];
  let lastError: unknown;

  for (let idx = 0; idx < eligible.length; idx += 1) {
    const candidate = eligible[idx];
    const maxAttemptsForThis = candidate ? maxRetriesPerModel + 1 : 0;

    for (let modelAttempt = 0; modelAttempt < maxAttemptsForThis; modelAttempt += 1) {
      if (totalAttempts >= maxTotalAttempts) {
        throw lastError instanceof Error
          ? lastError
          : new Error("AI routing reached the maximum retry budget.");
      }

      totalAttempts += 1;
      attemptedModels.push(`${candidate.provider}:${candidate.model}`);

      try {
        const value = await runner(candidate, modelAttempt);
        return {
          value,
          route: {
            provider: candidate.provider,
            model: candidate.model,
            candidateId: candidate.id,
            attemptCount: totalAttempts,
            fallbackUsed: idx > 0 || modelAttempt > 0,
            skippedCoolingDown,
            attemptedModels,
          },
        };
      } catch (error) {
        lastError = error;
        const kind = classifyRoutingError(error);

        if (kind === "non_retryable") {
          throw error;
        }

        if (kind === "quota") {
          options.cooldowns?.markCooldown(candidate.id, quotaCooldownMs, nowFn());
          // Move straight to the next eligible model instead of burning quota retries.
          break;
        }

        const hasMoreRetries = modelAttempt < maxRetriesPerModel && totalAttempts < maxTotalAttempts;
        if (hasMoreRetries) {
          const retryAfter = parseRetryAfterMs(error, maxDelayMs);
          const exponential = Math.min(maxDelayMs, baseDelayMs * 2 ** modelAttempt);
          const jitter = Math.round(exponential * 0.2 * random());
          const delay = retryAfter ?? Math.min(maxDelayMs, exponential + jitter);
          if (delay > 0) await sleep(delay);
          continue;
        }

        options.cooldowns?.markCooldown(candidate.id, transientCooldownMs, nowFn());
      }
    }
  }

  throw lastError instanceof Error
    ? lastError
    : new Error("All eligible free-tier AI models failed or are rate-limited.");
}
