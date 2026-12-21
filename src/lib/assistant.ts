"use client";
import { firebaseApp } from "@/lib/firebase";
async function model() {
  if (!firebaseApp) throw new Error("Firebase is not configured.");
  if (!process.env.NEXT_PUBLIC_RECAPTCHA_ENTERPRISE_SITE_KEY) throw new Error("Firebase App Check is not configured for this domain.");
  const { getAI, GoogleAIBackend, getGenerativeModel } = await import("firebase/ai");
  return getGenerativeModel(getAI(firebaseApp, { backend: new GoogleAIBackend() }), {
    model: "gemini-3.8-flash",
    systemInstruction: "You are Ask Syn, the developer assistant inside SYN API Check. Help with API inspection, provider setup, HTTP errors, Firebase, DNS and MCP. Never request secrets. Never claim to have tested or changed anything unless a SYN tool returned that result. Explain unavailable capabilities. Require explicit confirmation before external or destructive actions. Prefer safe read-only diagnostics and never invent results.",
    generationConfig: { maxOutputTokens: 1000, temperature: 0.25 },
  });
}
export async function askSyn(question: string): Promise<string> {
  const m = await model(); const r = await m.generateContent(question.slice(0, 5000));
  return r.response.text().trim() || "Syn did not return a text response.";
}
export async function streamSyn(question: string, context: { pathname: string; pageTitle: string; summary?: string; facts?: Record<string, string | number | boolean> }, history: Array<{ role: "user" | "assistant"; text: string }>, onChunk: (text: string) => void): Promise<string> {
  const m = await model();
  const transcript = history.slice(-12).map(item => (item.role === "user" ? "User: " : "Syn: ") + item.text.slice(0, 2500)).join("\n");
  const prompt = "Current page: " + context.pageTitle + " (" + context.pathname + ").\nRecent conversation:\n" + transcript + "\nUser request: " + question.slice(0, 4000);
  const r = await m.generateContentStream(prompt); let answer = "";
  for await (const chunk of r.stream) { const part = chunk.text(); if (part) { answer += part; onChunk(answer); } }
  await r.response; return answer.trim() || "Syn did not return a text response.";
}