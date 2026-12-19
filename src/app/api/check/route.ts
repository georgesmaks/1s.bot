import { NextResponse } from "next/server";
import { inspectApi } from "@/lib/inspect";

export const runtime = "nodejs";

export async function POST(request: Request) {
  try {
    const data: unknown = await request.json();

    if (
      !data ||
      typeof data !== "object" ||
      !("url" in data) ||
      typeof data.url !== "string" ||
      data.url.length > 2048
    ) {
      return NextResponse.json({ error: "Provide a valid API URL." }, { status: 400 });
    }

    const result = await inspectApi(data.url);
    return NextResponse.json(result, {
      headers: { "Cache-Control": "no-store" },
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Invalid request.";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
