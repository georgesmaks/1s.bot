# Syn — Personal Website

Syn is a personal, non-commercial website. It is not a business, is not intended to generate revenue or profit, and is not offered as a commercial service. Its developer utilities are personal-use features of this website.

## Developer tools

- **Main Syn home** — a dedicated platform landing page that leads into the workspace.
- **Developer tools workspace** — a separate overview with tools grouped by purpose.
- **API Inspector** — server-side diagnostics for public HTTP/HTTPS endpoints, response status, latency, TLS, headers and bounded JSON previews.
- **API Keys & Tokens** — provider fingerprinting, manual provider selection, official credential validation, accessible model listing, and a prompt playground.
- **Provider directory** — stores provider profiles (name, description, official site and API docs). User credentials are never stored in the provider catalog, Firestore history, URLs or browser storage.
- **Ask Syn** — Firebase AI Logic client integration using the Gemini Developer API, App Check attestation and a current stable Gemini model. It displays a clear setup state until Firebase AI Logic and reCAPTCHA Enterprise are configured.
- **MCP Explorer** — documentation of STDIO, Streamable HTTP and OAuth. A remote MCP handshake, tool discovery and OAuth flow are not implemented in this iteration.

## Current provider adapters

Live credential validation, model listing and prompt playground adapters are implemented for OpenAI, Google Gemini, Anthropic Claude, Groq and Mistral. Auto-detection uses recognizable key formats only; uncertain or unknown formats require manual provider selection. Custom provider profiles can be added to the directory, but custom adapters must be implemented before those providers can be validated.

Provider model access is determined from the provider's authenticated model endpoint. A successful credential check does not guarantee quota or every model capability.

## Secrets and security

- API keys are held in page memory and passed only to fixed official provider endpoints through same-origin server routes.
- Keys are never saved to Firebase, the provider catalog, browser storage or check history.
- The provider routes impose request-size, prompt-size, timeout and basic per-instance rate limits.
- Do not add arbitrary upstream URL input to any endpoint that forwards user credentials.
- The API Inspector retains its private-network and DNS-pinning protections.

## Firebase and AI assistant

Firebase Auth and Firestore support anonymous user identity and the shared provider catalog. Firestore rules restrict catalog creation to authenticated users and only allow safe provider metadata fields. Deploy firestore.rules to the Firebase project after reviewing the project's current rules. Anonymous Authentication must be enabled for provider catalog writes.

Firebase AI Logic can use the Gemini Developer API free tier on Spark for supported models, without linking Cloud Billing. The assistant uses firebase/ai with GoogleAIBackend, model gemini-3.8-flash, and Firebase App Check with ReCaptchaEnterpriseProvider. Configure the Gemini Developer API in Firebase Console > AI Services > AI Logic, register a reCAPTCHA Enterprise site key for the production and preview domains, and set NEXT_PUBLIC_RECAPTCHA_ENTERPRISE_SITE_KEY in Vercel. Ensure the Firebase web app configuration points to project syn-api-check-26 and that App Check is registered for that same app. Without this setup Ask Syn intentionally stays locked and explains what is missing. Do not add a raw Gemini API key to the app and do not enable Blaze or any paid tier.

## Local development

    npm install
    npm run dev

## Validation

    npm test
    npm run lint
    npx tsc --noEmit
    npm run build

## Runtime architecture

The application uses Next.js server routes on Vercel. Static Firebase Hosting alone cannot execute /api/check or provider adapters. Use the existing Vercel project and Git-linked repository; do not replace the server routes with browser-only fetch, which is restricted by CORS.

## Firebase history

Configure the Firebase Web SDK values in a local .env.local file or existing Vercel environment. Never commit real environment files or provider API keys. Firestore history requires Anonymous Authentication and the deployed firestore.rules.
