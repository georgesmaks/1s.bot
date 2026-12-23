import { NextResponse } from "next/server";
import { z } from "zod";
import { inspectApi } from "@/lib/inspect";

export const runtime = "nodejs";

const MAX_REQUEST_BYTES = 4_096;
const requestSchema = z.object({
  url: z.string().trim().min(1).max(2_048),
}).strict();

async function readBoundedJson(request: Request): Promise<unknown> {
  const declaredLength = Number(request.headers.get("content-length") ?? 0);
  if (Number.isFinite(declaredLength) && declaredLength > MAX_REQUEST_BYTES) {
    throw new RangeError("REQUEST_TOO_LARGE");
  }
  if (!request.body) throw new SyntaxError("EMPTY_BODY");

  const reader = request.body.getReader();
  const decoder = new TextDecoder();
  let bytes = 0;
  let body = "";

  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      bytes += value.byteLength;
      if (bytes > MAX_REQUEST_BYTES) throw new RangeError("REQUEST_TOO_LARGE");
      body += decoder.decode(value, { stream: true });
    }
    body += decoder.decode();
  } finally {
    await reader.cancel().catch(() => undefined);
  }

  return JSON.parse(body);
}

export async function POST(request: Request) {
  let data: unknown;
  try {
    data = await readBoundedJson(request);
  } catch (error) {
    if (error instanceof RangeError && error.message === "REQUEST_TOO_LARGE") {
      return NextResponse.json({ error: "Request body is too large." }, { status: 413 });
    }
    return NextResponse.json({ error: "Provide a valid JSON request body." }, { status: 400 });
  }

  const parsed = requestSchema.safeParse(data);
  if (!parsed.success) {
    return NextResponse.json({ error: "Provide a valid API URL (maximum 2048 characters)." }, { status: 400 });
  }

  try {
    const result = await inspectApi(parsed.data.url);
    return NextResponse.json(result, {
      headers: { "Cache-Control": "no-store" },
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : "";
    const isInputError = /URL|address|HTTP|HTTPS|credentials|private|reserved|localhost|network destinations/i.test(message);
    return NextResponse.json(
      { error: isInputError ? message : "The inspection service encountered an internal error." },
      { status: isInputError ? 400 : 500, headers: { "Cache-Control": "no-store" } },
    );
  }
}
