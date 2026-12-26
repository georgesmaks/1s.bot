# Syn — API Check

Syn is an independent, free, non-profit developer utility. **Syn** is the product identity; **Syn API Check** is its flagship tool.

## What the product does

- **Homepage API Check:** a minimal first step for analyzing an API key or access token format and identifying a likely provider. Format detection is not proof that a credential is valid.
- **Full provider check:** continue to the complete flow for credential validation, model discovery, and a controlled Playground request.
- **API Inspector:** inspect public HTTP/HTTPS endpoints for response status, latency, TLS, headers, redirects, and bounded response metadata.
- **Provider directory:** view supported provider metadata and select a provider when automatic detection is ambiguous.
- **Status:** show the measured health of the Syn service itself. It does not represent third-party vendor uptime.
- **Ask Syn:** the in-product assistant uses the Firebase AI Logic path when configured and available.

## Credential and data handling

- API keys and access tokens are temporary session values. Do not persist them to Firestore, provider metadata, browser storage, URLs, analytics, or logs.
- Provider suggestions are session-only. The shared Firestore `providerCatalog` is not a client-writable registry.
- Firebase check history is user-scoped and stores only the fields allowed by `firestore.rules`. It must never contain credential values or prompts.
- Do not send request bodies, authorization headers, API keys, full URLs, prompts, or completions to analytics.

## Application architecture

- Next.js App Router application hosted on Vercel.
- `POST /api/check`: public endpoint diagnostics with bounded input, rate limits, and SSRF protections.
- `GET /api/providers`: safe provider metadata.
- `POST /api/providers`: bounded, rate-limited provider format detection, credential validation, and Playground actions.
- `GET /api/status`: the Syn-owned service health signal.
- Firebase project: `syn-api-check-26`. Firestore rules define user-scoped check history and deny public shared provider-catalog mutations.
- Cloudflare's existing `synai-site-proxy` Worker is a reverse proxy for `synai.loc.cc` to the Vercel-hosted `1s.bot.cd`; it does not host this Next.js app.

## Current design direction

- Background: Obsidian black `#020503`.
- Main accent: Terminal Emerald `#00E676`.
- Charcoal surfaces, readable neutral text, emerald used selectively for actions and active/operational states.
- No legacy navy/blue brand palette.
- Motion is subtle, responsive, accessible, and performance-conscious; respect `prefers-reduced-motion`.

## Development and release rules

Read `AGENTS.md` and `docs/SYN-CURRENT-STATE.md` before making changes. They supersede this README if details become stale.

- GitHub repository `georgesmaks/1s.bot` is the sole source of truth for source code.
- Work on the active feature branch/PR only. Do not use the accidental PostHog `main` deployment as the baseline.
- Verify the exact Vercel Preview associated with the exact GitHub commit.
- Do not deploy, promote, roll back, merge to `main`, change DNS, edit Worker routes, or change Firebase security/secrets without explicit owner approval.
- Use the repository scripts: `npm test`, `npm run lint`, `npx tsc --noEmit`, and `npm run build` when relevant to the change.

## Important

The active design is a candidate until PR review, visual acceptance, functional regression checks, and explicit release approval are complete. A Vercel deployment marked READY is not proof that the owner approved that version.
