import { afterEach, describe, expect, it, vi } from "vitest";
import { GET } from "./route";

afterEach(() => {
  vi.restoreAllMocks();
});

describe("public Syn service status", () => {
  it("reports one healthy Syn service signal from the active deployment", async () => {
    const fetchMock = vi.spyOn(globalThis, "fetch").mockResolvedValue(
      Response.json({
        status: "ok",
        service: "syn-api-check",
        checks: { application: "ok" },
      }),
    );

    const response = await GET(new Request("https://preview.syn.example/api/status"));
    const body = await response.json();

    expect(response.status).toBe(200);
    expect(response.headers.get("cache-control")).toContain("no-store");
    expect(fetchMock).toHaveBeenCalledWith(
      new URL("https://preview.syn.example/api/health"),
      expect.objectContaining({
        method: "GET",
        cache: "no-store",
        headers: { accept: "application/json" },
        signal: expect.any(AbortSignal),
      }),
    );
    expect(body.service.name).toBe("Syn");
    expect(body.service.state).toBe("operational");
    expect(body.service.httpStatus).toBe(200);
    expect(body.service.responseTimeMs).toEqual(expect.any(Number));
    expect(body.services).toBeUndefined();
    expect(JSON.stringify(body)).not.toMatch(/vercel|cloudflare|firebase/i);
  });

  it("marks Syn as degraded when the health endpoint returns a failed payload", async () => {
    vi.spyOn(globalThis, "fetch").mockResolvedValue(
      Response.json({ status: "error", service: "other" }, { status: 200 }),
    );

    const response = await GET(new Request("https://preview.syn.example/api/status"));
    const body = await response.json();

    expect(response.status).toBe(200);
    expect(body.service.name).toBe("Syn");
    expect(body.service.state).toBe("degraded");
  });

  it("keeps the status route available and marks Syn unavailable when the health probe fails", async () => {
    vi.spyOn(globalThis, "fetch").mockRejectedValue(new Error("network unavailable"));

    const response = await GET(new Request("https://preview.syn.example/api/status"));
    const body = await response.json();

    expect(response.status).toBe(200);
    expect(body.service.name).toBe("Syn");
    expect(body.service.state).toBe("unavailable");
    expect(body.service.detail).toContain("Syn");
  });
});
