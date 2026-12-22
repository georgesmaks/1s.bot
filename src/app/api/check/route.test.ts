import { describe, expect, it } from "vitest";
import { POST } from "./route";

describe("API inspector route", () => {
  it("rejects malformed JSON", async () => {
    const response = await POST(new Request("https://syn.test/api/check", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: "{",
    }));
    expect(response.status).toBe(400);
  });

  it("rejects a missing URL", async () => {
    const response = await POST(new Request("https://syn.test/api/check", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({}),
    }));
    expect(response.status).toBe(400);
  });

  it("rejects local network destinations", async () => {
    const response = await POST(new Request("https://syn.test/api/check", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ url: "http://127.0.0.1" }),
    }));
    expect(response.status).toBe(400);
  });

  it("rejects request bodies above the byte limit", async () => {
    const response = await POST(new Request("https://syn.test/api/check", {
      method: "POST",
      headers: { "content-type": "application/json", "x-real-ip": "198.51.100.11" },
      body: JSON.stringify({ url: "https://example.com", extra: "x".repeat(5_000) }),
    }));
    expect(response.status).toBe(413);
  });

  it("rate limits repeated checks from the same client", async () => {
    const clientIp = "198.51.100.12";
    let lastResponse: Response | undefined;
    for (let index = 0; index < 13; index += 1) {
      lastResponse = await POST(new Request("https://syn.test/api/check", {
        method: "POST",
        headers: { "content-type": "application/json", "x-real-ip": clientIp },
        body: JSON.stringify({ url: "http://127.0.0.1" }),
      }));
    }
    expect(lastResponse?.status).toBe(429);
    expect(lastResponse?.headers.get("retry-after")).toBe("60");
  });
});
