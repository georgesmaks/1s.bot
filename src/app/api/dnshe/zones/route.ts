import { NextRequest, NextResponse } from "next/server";
const DNSHE_ENDPOINT = "https://api005.dnshe.com/index.php";

async function authorized(request: NextRequest): Promise<boolean> {
  const apiKey = process.env.NEXT_PUBLIC_FIREBASE_API_KEY;
  const auth = request.headers.get("authorization") || "";
  const idToken = auth.startsWith("Bearer ") ? auth.slice(7) : "";
  const allowlist = (process.env.DNSHE_ALLOWED_EMAILS || "").split(",").map(x => x.trim().toLowerCase()).filter(Boolean);
  if (!apiKey || !idToken || allowlist.length === 0) return false;
  try {
    const response = await fetch("https://identitytoolkit.googleapis.com/v1/accounts:lookup?key=" + encodeURIComponent(apiKey), {
      method: "POST", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ idToken }), cache: "no-store", signal: AbortSignal.timeout(8000),
    });
    if (!response.ok) return false;
    const body = await response.json() as { users?: Array<{ email?: string; emailVerified?: boolean }> };
    const user = body.users?.[0];
    return Boolean(user?.email && user.emailVerified && allowlist.includes(user.email.toLowerCase()));
  } catch { return false; }
}

export async function GET(request: NextRequest) {
  if (!(await authorized(request))) return NextResponse.json({ error: "Sign in with an authorized Google account to access DNS management." }, { status: 401 });
  const token = process.env.DNSHE_API_TOKEN;
  if (!token) return NextResponse.json({ configured: false, error: "DNSHE is not connected. Create an API token in DNSHE API Management and add it to Vercel as DNSHE_API_TOKEN." }, { status: 503 });
  const page = Math.max(1, Math.min(100000, Number(request.nextUrl.searchParams.get("page") || 1) || 1));
  const perPage = Math.max(1, Math.min(100, Number(request.nextUrl.searchParams.get("per_page") || 20) || 20));
  const query = (request.nextUrl.searchParams.get("q") || "").trim().slice(0, 253);
  const url = new URL(DNSHE_ENDPOINT); url.searchParams.set("m", "dns"); url.searchParams.set("api_route", "/v1/zones"); url.searchParams.set("page", String(page)); url.searchParams.set("per_page", String(perPage)); if (query) url.searchParams.set("q", query);
  try {
    const upstream = await fetch(url, { method: "GET", headers: { Authorization: "Bearer " + token, Accept: "application/json" }, cache: "no-store", signal: AbortSignal.timeout(12000) });
    const body = await upstream.json().catch(() => null);
    if (!upstream.ok) {
      const err = body && typeof body === "object" && "error" in body ? (body as {error?:{code?:string}}).error : undefined;
      const status = upstream.status === 401 ? 401 : upstream.status === 403 ? 403 : upstream.status === 429 ? 429 : upstream.status >= 500 ? 502 : 400;
      return NextResponse.json({ configured: true, error: "DNSHE rejected the request.", code: err?.code || "dnshe_request_failed", retryAfter: upstream.headers.get("retry-after") }, { status });
    }
    return NextResponse.json({ configured: true, data: body && typeof body === "object" && "data" in body ? body.data : body }, { headers: { "Cache-Control": "private, no-store", "Vary": "Authorization" } });
  } catch (error) {
    const timedOut = error instanceof Error && error.name === "TimeoutError";
    return NextResponse.json({ configured: true, error: timedOut ? "DNSHE request timed out. Check current zone state before retrying." : "Could not reach DNSHE. Try again later." }, { status: 502 });
  }
}