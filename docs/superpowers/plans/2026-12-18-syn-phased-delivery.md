# Syn Platform — Phased Implementation Plan

> Execute task-by-task using the Superpowers executing-plans workflow. Checkboxes track phase gates.

**Goal:** Maintain Syn as a secure personal, non-commercial website, with personal-use developer utilities for provider verification, a model playground, a provider directory, Ask Syn, and clearly scoped MCP connectivity. Syn is not a business or commercial service and is not intended to generate revenue or profit.

**Architecture:** Keep the current Next.js App Router project on Vercel, Firebase Auth/Firestore/AI Logic for app services, and fixed official provider adapters for credential validation and model calls. Ship through feature branch previews; promote only after phase gates pass.

**Tech Stack:** Next.js App Router, TypeScript, Vitest, Firebase JavaScript SDK, Firebase AI Logic, Firestore, Vercel.

**Spec:** Existing project requirements in README.md, src/app/providers/page.tsx, src/lib/providers.ts, src/lib/history.ts, src/lib/assistant.ts.

## Project Identity
- Syn is a personal website for personal, non-commercial use.
- Syn is not a business, is not offered as a commercial service, and is not intended to generate revenue or profit.
- Keep this identity consistent across project documentation, UI copy, repository metadata where editable, and hosting descriptions.

## Global Constraints
- Work only in georgesmaks/1s.bot, branch feature/syn-developer-tools until release review.
- Vercel project is syn-api-check; Firebase project is syn-api-check-26.
- Do not access Cloudflare or unrelated accounts.
- Do not enable paid services or billing-required capabilities.
- Never persist, log, or place provider API keys in URLs, database, localStorage, or browser history.
- Never treat key-prefix detection as proof of authentication.
- Never claim real API/MCP/AI operation without a live integration test.
- Do not merge or promote production while any phase gate is red.

## Review Focus
1. Empty/malformed/oversized request bodies must be rejected before parsing.
2. Provider credential errors and rate limits must not leak key material.
3. Custom provider profiles must never be presented as live adapters.
4. Firebase unavailable/App Check missing must fail visibly without silently faking AI responses.
5. API Inspector must block private/reserved destinations and redirects to them.

---
## Phase 1: Secure API layer and provider validation
Files: src/app/api/providers/route.ts, src/lib/providers.ts, src/lib/providers.test.ts, src/app/api/assistant/route.ts.
Interfaces: Preserve detectProvider, validateCredential, runProviderPrompt; POST route contract remains detect/validate/playground.
- [x] Removed unused legacy assistant route that sent Gemini key in query string.
- [x] Added raw-body byte-size check to provider POST route (16 KB).
- [ ] Run test suite and build on current commit.
- [ ] Add tests for body limits, provider detection, safe errors, model parsing and unsupported custom providers.
- [ ] Review provider response body size and timeout handling.
- [ ] Verify no secret persistence or URL leakage in UI/API.
- [ ] Preview deployment READY and GET smoke test.
- [ ] Phase 1 gate: full automated test + production build + security review.

## Phase 2: Firebase foundation
- [ ] Verify exact Firebase project identity.
- [ ] Activate Anonymous Authentication.
- [ ] Deploy and verify Firestore rules for providerCatalog and per-user check history.
- [ ] Configure Firebase AI Logic using Spark / Gemini Developer API only.
- [ ] Configure App Check without enabling paid services; otherwise keep AI gated.
- [ ] Configure authorized production and preview domains.
- [ ] Configure Vercel site-key environment only after Firebase setup.
- [ ] Verify catalog write/read and history isolation with real anonymous sessions.
- [ ] Phase 2 gate: real Firestore create/read and rejected unauthorized writes confirmed.

## Phase 3: Provider live validation and model discovery
- [ ] Test each provider adapter against official vendor API using a valid key entered only in Syn UI.
- [ ] Verify OpenAI, Gemini, Anthropic, Groq, Mistral endpoints and headers against current official docs.
- [ ] Verify empty/unsupported model lists are not treated as full success.
- [ ] Verify errors, timeouts, 401, 403, 429 without leaking secrets.
- [ ] Phase 3 gate: successful model listing per supported provider; no credential storage.

## Phase 4: Playground
- [ ] Test real completion per provider using a valid key through UI.
- [ ] Verify model IDs and payloads per provider.
- [ ] Bound prompt size, output size, response size and timeout.
- [ ] Ensure key stays memory-only and clears on unmount/navigation.
- [ ] Phase 4 gate: real model response and safe failure scenarios.

## Phase 5: Ask Syn
- [ ] Confirm Firebase AI Logic initialization and App Check against current SDK docs.
- [ ] Verify model identifier availability on Gemini Developer API backend.
- [ ] Test generation on preview from allowed domain.
- [ ] Test missing App Check, quota and network failures.
- [ ] Ensure user API key is never sent to Ask Syn.
- [ ] Phase 5 gate: real generation roundtrip without paid services.

## Phase 6: API Inspector
- [ ] Add tests for URL parsing, DNS/IP classification, mixed DNS, redirects, timeouts and body bounds.
- [ ] Exercise POST /api/check with a real browser/client against a real GET endpoint.
- [ ] Verify redirect re-resolution and DNS pinning.
- [ ] Verify 3xx/4xx/5xx and malformed response classification.
- [ ] Phase 6 gate: end-to-end real endpoint and blocked SSRF tests.

## Phase 7: MCP connectivity
- [ ] Define supported remote transport and authentication boundary.
- [ ] Implement protocol negotiation and initialization against current MCP specification.
- [ ] Implement tool listing and safe metadata rendering.
- [ ] Do not execute arbitrary tools or shell commands from browser.
- [ ] Implement OAuth only with secure full redirect/callback/token lifecycle.
- [ ] Test against a real MCP server and explicitly authorized endpoint.
- [ ] Phase 7 gate: real handshake + tools/list response; otherwise retain guidance-only messaging.

## Phase 8: Release review and production
- [ ] Full lint/test/build and preview end-to-end verification.
- [ ] Independent code review of branch.
- [ ] Resolve critical/important findings.
- [ ] Verify project/environment scope and production aliases.
- [ ] Merge PR and promote only after every phase gate passes.
- [ ] Post-deploy smoke test on https://syn-api-check.vercel.app.

## Visual system rollout — personal Syn site
- [ ] Apply global black/deep-blue/ice palette tokens and reduced-transparency fallback.
- [ ] Replace decorative floating/orbit effects with a single static hero radial atmosphere.
- [ ] Establish a persistent shared header/wordmark/navigation treatment across all routes.
- [ ] Limit glass styling to checker input, result panel, and floating navigation only.
- [ ] Implement page fade, active-nav indicator, wordmark gather, checker ring, and reduced-motion behavior within stated limits.
- [ ] Preserve route paths, API calls, state handling, and backend behavior.
- [ ] Verify every route, glass-surface count, and accessibility media preferences before release.
