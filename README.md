# Syn — Developer Tools

Syn is a unified developer workspace for API inspection, API key and token validation, model discovery, and integration experiments.

## Developer tools

- **API Inspector** — server-side diagnostics for public HTTP/HTTPS endpoints, response status, latency, TLS, headers and bounded JSON previews.
- **API Keys & Tokens** — provider fingerprinting, manual provider selection, official credential validation, accessible model listing, and a prompt playground.
- **Provider directory** — stores provider profiles (name, description, official site and API docs). User credentials are never stored in the provider catalog, Firestore history, URLs or browser storage.
- **Ask Syn** — optional Gemini-backed developer assistant. It remains gracefully disabled until a no-cost Gemini Developer API configuration is explicitly enabled.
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

Firebase Auth and Firestore support anonymous user identity and the shared provider catalog. Firestore rules restrict catalog creation to authenticated users and only allow safe provider metadata fields. Deploy firestore.rules to the Firebase project after reviewing the project's current rules.

Firebase AI Logic can use the Gemini Developer API free tier on Spark for supported models, without linking Cloud Billing. The console setup and App Check enforcement are required; see the official Firebase AI Logic setup and pricing documentation. The in-app assistant remains disabled until this setup is completed and a supported assistant adapter is configured. Do not enable Blaze or any paid tier for this project.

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
