import { describe, expect, it } from "vitest";
import { buildCheckHistoryPayload, loadHistory, sanitizeCheckHistoryUrl, saveCheck, deleteCheck } from "@/lib/history";
import type { ApiCheckResult } from "@/lib/inspect";

function makeResult(overrides: Partial<ApiCheckResult> = {}): ApiCheckResult {
  return {
    url: "https://api.example.com/v1/health?api_key=sk-secret-123&token=abc#debug",
    checkedAt: "2026-12-24T12:00:00.000Z",
    status: "healthy",
    summary: "Endpoint responded with HTTP 200 OK.",
    http: {
      status: 200,
      statusText: "OK",
      ok: true,
      durationMs: 142.6,
      contentType: "application/json; charset=utf-8",
      contentLength: "120",
      server: "cloudflare",
      poweredBy: null,
      cacheControl: "no-store",
    },
    security: { https: true, tls: "https", redirects: 0 },
    response: { kind: "json", preview: "{\"ok\":true}", validJson: true, topLevelKeys: ["ok"] },
    headers: { authorization: "should-never-be-saved" },
    checks: [{ name: "Reachability", status: "healthy", detail: "HTTP 200" }],
    ...overrides,
  };
}

describe("history helpers", () => {
  it("strips credentials, query strings, and fragments from stored URLs", () => {
    expect(
      sanitizeCheckHistoryUrl("https://user:pass@api.example.com/v1/check?key=secret&foo=bar#frag"),
    ).toBe("https://api.example.com/v1/check");
  });

  it("rejects non-HTTP(S) URLs", () => {
    expect(() => sanitizeCheckHistoryUrl("javascript:alert(1)")).toThrow(/HTTP and HTTPS/i);
    expect(() => sanitizeCheckHistoryUrl("file:///etc/passwd")).toThrow(/HTTP and HTTPS/i);
  });

  it("builds metadata-only payloads without headers, response bodies, or query secrets", () => {
    const payload = buildCheckHistoryPayload(makeResult());
    expect(payload).toEqual({
      url: "https://api.example.com/v1/health",
      status: "healthy",
      httpStatus: 200,
      durationMs: 143,
      checkedAt: "2026-12-24T12:00:00.000Z",
      contentType: "application/json; charset=utf-8",
      summary: "Endpoint responded with HTTP 200 OK.",
    });
    expect(Object.keys(payload).sort()).toEqual([
      "checkedAt",
      "contentType",
      "durationMs",
      "httpStatus",
      "status",
      "summary",
      "url",
    ]);
  });

  it("clamps durationMs, truncates long fields, and rejects out-of-range httpStatus", () => {
    const payload = buildCheckHistoryPayload(makeResult({
      summary: "s".repeat(400),
      http: {
        status: 999,
        statusText: "Invalid",
        ok: false,
        durationMs: 999_999,
        contentType: "text/plain;".repeat(40),
        contentLength: null,
        server: null,
        poweredBy: null,
        cacheControl: null,
      },
    }));

    expect(payload.httpStatus).toBeNull();
    expect(payload.durationMs).toBe(120000);
    expect(payload.contentType?.length).toBe(200);
    expect(payload.summary.length).toBe(300);
  });

  it("no-ops safely when Firebase is not configured in node environment", async () => {
    await expect(saveCheck(makeResult())).resolves.toBeUndefined();
    await expect(loadHistory()).resolves.toEqual([]);
    await expect(deleteCheck("doc-1")).resolves.toBeUndefined();
  });
});
