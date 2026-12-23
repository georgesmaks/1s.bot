import { afterEach, describe, expect, it, vi } from "vitest";
import { GET } from "./route";

afterEach(() => {
  vi.restoreAllMocks();
});

describe("public SYN status route", () => {
  it("reports the running Vercel app, probes the Cloudflare proxy and does not invent Firebase health", async () => {
    const fetchMock = vi.spyOn(globalThis, "fetch").mockResolvedValue(
      Response.json({
        status: "ok",
        service: "syn-api-check",
        checks: { application: "ok" },
      }),
    );

    const response = await GET();
    const body = await response.json();

    expect(response.status).toBe(200);
    expect(response.headers.get("cache-control")).toContain("no-store");
    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(fetchMock).toHaveBeenCalledWith(
      "https://synai.loc.cc/api/health",
      expect.objectContaining({
        method: "GET",
        cache: "no-store",
        headers: { accept: "application/json" },
        signal: expect.any(AbortSignal),
      }),
    );
    expect(body.services.vercel.state).toBe("operational");
    expect(body.services.cloudflare.state).toBe("operational");
    expect(body.services.cloudflare.httpStatus).toBe(200);
    expect(body.services.firebase.state).toBe("unmonitored");
  });

  it("marks the Cloudflare proxy degraded when it returns a non-health response", async () => {
    vi.spyOn(globalThis, "fetch").mockResolvedValue(
      Response.json({ status: "error", service: "other" }, { status: 200 }),
    );

    const response = await GET();
    const body = await response.json();

    expect(response.status).toBe(200);
    expect(body.services.vercel.state).toBe("operational");
    expect(body.services.cloudflare.state).toBe("degraded");
    expect(body.services.firebase.state).toBe("unmonitored");
  });

  it("keeps the status response available when the Cloudflare proxy cannot be reached", async () => {
    vi.spyOn(globalThis, "fetch").mockRejectedValue(new Error("network unavailable"));

    const response = await GET();
    const body = await response.json();

    expect(response.status).toBe(200);
    expect(body.status).toBe("ok");
    expect(body.services.cloudflare.state).toBe("unavailable");
  });
});
