import { describe, expect, it } from "vitest";
import { NextRequest } from "next/server";
import { GET } from "./route";

describe("DNSHE zones route", () => {
  it("rejects requests without an authenticated Google user", async () => {
    const response = await GET(new NextRequest("https://syn.example/api/dnshe/zones"));
    expect(response.status).toBe(401);
    await expect(response.json()).resolves.toMatchObject({ error: "Sign in with an authorized Google account to access DNS management." });
  });
});
