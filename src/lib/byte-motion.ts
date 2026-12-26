export type ByteIdleGesture = "double-blink" | "blink" | "glance";

function normalizeRandom(random: () => number): number {
  const value = random();
  if (!Number.isFinite(value)) return 0.5;
  return Math.min(0.999999, Math.max(0, value));
}

export function getByteIdleDelay(random: () => number = Math.random): number {
  return Math.round(2800 + normalizeRandom(random) * 4800);
}

export function getByteIdleGesture(random: () => number = Math.random): ByteIdleGesture {
  const value = normalizeRandom(random);
  if (value < 0.12) return "double-blink";
  if (value < 0.72) return "blink";
  return "glance";
}
