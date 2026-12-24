import { describe, expect, it } from "vitest";
import { getByteIdleDelay, getByteIdleGesture } from "./byte-motion";

describe("Byte idle motion", () => {
  it("varies the next idle interval within the calm range", () => {
    expect(getByteIdleDelay(() => 0)).toBe(2800);
    expect(getByteIdleDelay(() => 0.5)).toBe(5200);
    expect(getByteIdleDelay(() => 0.999)).toBe(7595);
  });

  it("does not use one repeating eye gesture", () => {
    expect(getByteIdleGesture(() => 0.04)).toBe("double-blink");
    expect(getByteIdleGesture(() => 0.4)).toBe("blink");
    expect(getByteIdleGesture(() => 0.9)).toBe("glance");
  });

  it("clamps out-of-range random sources safely", () => {
    expect(getByteIdleDelay(() => -1)).toBe(2800);
    expect(getByteIdleDelay(() => 2)).toBe(7600);
  });
});
