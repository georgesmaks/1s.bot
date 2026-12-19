"use client";

import { firebaseApp } from "@/lib/firebase";

export async function askSyn(question: string): Promise<string> {
  if (!firebaseApp) {
    throw new Error("Firebase is not configured for this deployment. Configure the Firebase web app settings first.");
  }

  if (!process.env.NEXT_PUBLIC_RECAPTCHA_ENTERPRISE_SITE_KEY) {
    throw new Error("Ask Syn needs Firebase App Check. Configure the reCAPTCHA Enterprise site key and register this domain in Firebase App Check.");
  }

  const { getAI, GoogleAIBackend, getGenerativeModel } = await import("firebase/ai");
  const ai = getAI(firebaseApp, { backend: new GoogleAIBackend() });
  const model = getGenerativeModel(ai, {
    model: "gemini-3.8-flash",
    systemInstruction: "You are Ask Syn, the developer assistant inside Syn. Help with API integration, authentication, provider identification, model discovery, HTTP errors, API design, and Model Context Protocol (MCP). Be precise and concise. Never ask users to paste secrets. Never repeat, store, or request API keys or tokens. When information is uncertain, say so and direct the user to official provider documentation. For custom providers, help the user identify official website, API documentation, auth method, model-list endpoint and supported request format, then ask them to confirm the provider before saving its profile.",
    generationConfig: { maxOutputTokens: 900, temperature: 0.3 },
  });

  const result = await model.generateContent(question.slice(0, 3000));
  return result.response.text().trim() || "Syn did not return a text response. Please try again.";
}
