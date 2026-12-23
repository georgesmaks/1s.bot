import { describe, expect, it } from "vitest";
import { sanitizeHistoryUrl } from "./history-url";

describe("sanitizeHistoryUrl", () => {
  it("removes query parameters and fragments before history persistence", () => {
    expect(sanitizeHistoryUrl("https://api.example.com/v1/check?token=secret&region=eu#result"))
      .toBe("https://api.example.com/v1/check");
  });

  it("removes embedded credentials", () => {
    expect(sanitizeHistoryUrl("https://user:secret@api.example.com/health"))
      .toBe("https://api.example.com/health");
  });

  it("returns an empty string for malformed input", () => {
    expect(sanitizeHistoryUrl("not a URL")).toBe("");
  });
});
