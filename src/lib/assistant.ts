"use client";

import { firebaseApp } from "@/lib/firebase";

let appCheckInitialized = false;

export async function askSyn(question: string): Promise<string> {
  if (!firebaseApp) {
    throw new Error("Firebase is not configured for this deployment. Configure the Firebase web app settings first.");
  }

  const siteKey = process.env.NEXT_PUBLIC_RECAPTCHA_ENTERPRISE_SITE_KEY;
  if (!siteKey) {
    throw new Error("Ask Syn needs a reCAPTCHA Enterprise site key. Add NEXT_PUBLIC_RECAPTCHA_ENTERPRISE_SITE_KEY in Vercel and register this domain in Firebase App Check. The assistant stays locked until App Check is configured.");
  }

  const [{ getAI, GoogleAIBackend, getGenerativeModel }, { initializeAppCheck, ReCaptchaEnterpriseProvider }] = await Promise.all([
    import("firebase/ai"),
    import("firebase/app-check"),
  ]);

  if (!appCheckInitialized) {
    try {
      initializeAppCheck(firebaseApp, {
        provider: new ReCaptchaEnterpriseProvider(siteKey),
        isTokenAutoRefreshEnabled: true,
      });
    } catch (error) {
      const message = error instanceof Error ? error.message : "";
      if (!/already initialized|already exists/i.test(message)) throw error;
    }
    appCheckInitialized = true;
  }

  const ai = getAI(firebaseApp, { backend: new GoogleAIBackend() });
  const model = getGenerativeModel(ai, {
    model: "gemini-3.8-flash",
    systemInstruction: "You are Ask Syn, the developer assistant inside Syn. Help with API integration, authentication, provider identification, model discovery, HTTP errors, API design, and Model Context Protocol (MCP). Be precise and concise. Never ask users to paste secrets. Never repeat, store, or request API keys or tokens. When information is uncertain, say so and direct the user to official provider documentation. For custom providers, help the user identify official website, API documentation, auth method, model-list endpoint and supported request format, then ask them to confirm the provider before saving its profile.",
  });

  const result = await model.generateContent({
    contents: [{ role: "user", parts: [{ text: question.slice(0, 3000) }] }],
    generationConfig: { maxOutputTokens: 900, temperature: 0.3 },
  });
  return result.response.text().trim() || "Syn did not return a text response. Please try again.";
}
