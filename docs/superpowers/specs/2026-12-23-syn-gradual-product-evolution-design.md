# SYN Gradual Product Evolution — Design

Date: 2026-12-23
Status: Draft for owner approval
Repository: georgesmaks/1s.bot
Branch: feat/syn-dark-workspace-redesign

## Intent

Evolve SYN from a single public-endpoint checker into a clear, safe API workspace for individuals. Visitors can use useful public tools without creating an account. Registered users can save their work, manage reusable connections and credentials, and use AI assistance to understand and prepare API work. The product should feel simple: users describe what they need; SYN prepares the technical details and explains the outcome.

The existing inspector is a working foundation and must remain useful throughout the migration.

## Goals

- Preserve and strengthen the current safe public GET inspection flow.
- Organize tools by user outcome, not by internal engineering terminology.
- Separate guest tools from account-only workspace capabilities.
- Add a staged account system and personal persistence.
- Add reusable provider/connection profiles, environments, request collections, and history.
- Add contextual AI that reduces manual entry, explains evidence, drafts requests, and suggests next steps.
- Reuse existing services where they fit and avoid duplicate storage or overlapping products.
- Prefer no-cost tiers, with hard usage limits, graceful degradation, and no surprise spend.
- Verify accessibility, performance, security, and behavior at every delivery stage.

## Non-goals for the first delivery stages

- Public launch, production promotion, billing/subscriptions, teams/organization roles.
- Arbitrary automated API execution, scheduled monitoring, webhooks, or background agents.
- Capturing user request bodies, credentials, API URLs, or response content in analytics.
- Replacing the current Next.js/Vercel application or rewriting the inspection engine without evidence.
- Adding every possible provider or protocol before the core experience is reliable.

## Anti-goals

- Technical jargon as marketing copy or decorative fake status indicators.
- Multiple databases storing the same user data.
- Storing API secrets as plaintext or exposing them in logs, analytics, browser URLs, or reports.
- Sending user data to AI providers without explicit action and clear disclosure.
- Treating a successful HTTP response as proof that an API contract or business operation is correct.
- Enabling paid usage, changing production settings, DNS, deployed Firebase rules, or live provider enforcement without separate approval.

## Current product findings

- The app is a Next.js 16 / React 19 single-page inspector.
- The main capability performs a server-side GET against a public URL, blocks private/reserved destinations, follows a bounded number of validated redirects, caps response inspection, and reports status, latency, selected headers, and a JSON preview.
- The UI includes response tabs, JSON export, and recent history, but its wording is excessively technical and several sidebar/navigation elements are not real destinations.
- Firebase is already installed and configured in code. The current history flow signs users in anonymously and stores limited check metadata in Firestore. It is not a registered-account experience.
- Firestore rules in the branch have been tightened but are not deployed or emulator-validated.
- The existing preview-only Vercel WAF rule protects the preview inspection route; it does not provide a complete production abuse strategy.
- The codebase has no AI SDK or AI provider integration today.
- No confirmed Firebase administration connector was found among currently exposed tools; the Firebase plugin is installed but no callable Firebase tools are exposed in this session. Firebase console changes therefore remain out of scope until an actual authorized control path is available.

## Approaches considered

### A. Gradual evolution on the existing stack — selected

Keep Next.js/Vercel, the existing inspection engine, and Firebase. Add capabilities in vertical slices. Use Cloudflare Workers AI for bounded AI assistance and Cloudflare Turnstile/edge services only where they solve a verified need. Keep Firestore as the single source of truth for Firebase user data. Introduce additional storage only for a distinct requirement with evidence.

Trade-off: integration work and some architectural constraints remain, but risk and rework are lower, and current verified functionality is preserved.

### B. Rebuild the platform around a new backend

Replace or substantially rework the current app and data layer around a new backend platform.

Trade-off: more freedom, but duplicates working functionality, adds migration risk, and consumes effort before product value is proven.

### C. Add tools and AI directly to the current page

Keep the current architecture and append features to the existing page and API route.

Trade-off: fastest initial additions, but creates a crowded interface, tangled responsibilities, weak account boundaries, and poor long-term maintainability.

Selected: A, because the owner approved gradual evolution and wants to preserve the working foundation.

## Product experience and information architecture

### Guest area (no account)

- Quick API Check: one URL, simple status and response summary.
- JSON Helper: format, validate, and explain pasted JSON locally where possible.
- URL & Security Check: safe URL parsing and public-target checks.
- Response Explainer: explain a supplied response without saving it.
- Lightweight DNS/latency checks only if implemented with the same SSRF and abuse protections as the inspector.

Guest tools have visible limits. They do not save secrets or private workspace data.

### Signed-in workspace

- Overview: recent activity and shortcuts, without invented health claims.
- API Requests: method, URL, query, headers, body, auth, and response.
- Connections: named reusable provider/API configurations.
- Environments: variables and base URLs with secret/non-secret separation.
- Collections: saved requests grouped by task or service.
- History: search, filter, replay after confirmation, and compare results.
- Reports: preview and export with explicit redaction controls.
- Settings: account, privacy, AI preferences, and data controls.

### Contextual SYN AI

AI appears where it removes work, rather than as a detached chatbot only.

- Convert plain-language instructions into a draft request.
- Suggest method, headers, auth type, query parameters, and body shape.
- Explain HTTP errors and diagnostic findings using observed evidence.
- Explain JSON schemas and generate sample payloads.
- Compare two responses and summarize meaningful differences.
- Propose a repair checklist, but never silently change or send a request.

AI must label assumptions, distinguish evidence from hypotheses, and ask before executing a request or transmitting sensitive content. Default AI context excludes secrets. Users must explicitly choose whether request/response content is sent for analysis.

## Accounts, data, and credentials

### Authentication

- Reuse Firebase Authentication already present.
- First account milestone: email/password registration, sign-in, sign-out, password reset, and clear guest-to-account transition.
- Social sign-in is optional and only added after the relevant provider is verified as configured.
- Migrate anonymous history only after the signed-in identity is established and ownership is checked. Do not silently merge unrelated accounts.

### Persistence

- Keep Firestore as the canonical store for user profile metadata, history, collections, and non-secret connection metadata.
- Use strict per-user ownership rules and validate all writes.
- Validate rules with Firebase Emulator before any deployment.
- Do not store duplicate copies of the same data in D1/KV and Firestore.
- Use local/session storage only for transient drafts or explicitly local-only preferences.

### Credential vault

- A reusable key vault is required for the signed-in workspace, but it must not store plaintext credentials.
- Proposed direction: client-side encryption before persistence (AES-GCM with a per-user vault key derived/wrapped using a strong user-controlled recovery secret or equivalent reviewed key-management design); Firestore stores ciphertext and non-secret metadata only.
- Unlock/recovery behavior, KDF choice, key rotation, and multi-device recovery must be specified and tested before implementation.
- Decrypted credentials should be short-lived in memory, excluded from analytics, logs, URLs, error messages, and exports by default.
- When a request must be executed server-side, pass credentials only for that one request over TLS, avoid persistence, redact all logs, and document that the execution service necessarily handles the credential transiently.
- If a defensible recovery and execution model cannot be verified, ship session-only credentials first and do not pretend they are safely saved.

## Technical direction

- Next.js/Vercel remains the application and current API runtime for the first stages.
- Firebase Auth + Firestore remain the identity and personal-data layer.
- Cloudflare Workers AI is the first AI candidate because its current free allocation is bounded daily; route it through a small server-side adapter with model allowlisting, request budgets, timeouts, output limits, and graceful fallback. Verify the exact model and request API from current documentation before implementation.
- Cloudflare AI Gateway can be evaluated for AI request analytics, caching, and rate limiting, but do not send secrets or sensitive user content to logs. It is optional, not a mandatory extra layer.
- Cloudflare Turnstile is a candidate for signup and high-abuse guest actions; add it only where measured abuse risk justifies it.
- PostHog may be used for privacy-minimized product analytics after an explicit event schema review. Never capture URLs, headers, request/response bodies, tokens, keys, or personal data. Prefer Vercel Web Analytics for basic aggregate web metrics if sufficient.
- D1/KV are not selected as general-purpose replacements for Firestore. Adopt them only for a distinct edge-specific workload with a documented reason.
- Vercel AI Gateway is not the default AI runtime because its free tier is a limited monthly credit allowance and BYOK is not available on the free tier. Reconsider only if model routing or fallback becomes worth the cost/constraints.

## Delivery sequence

1. Product foundation: simplify copy, remove dead navigation, clarify guest experience, create real page/feature boundaries, retain current inspector.
2. Core API workspace: request builder with method/query/headers/body, safe execution boundaries, readable response explorer, and focused tests.
3. Accounts: Firebase email/password auth, account-aware data ownership, anonymous-history migration design and implementation, validated Firestore rules.
4. Personal workspace: collections, environments, reusable non-secret connections, searchable history, safe replay and comparison.
5. Credential vault: reviewed encryption/recovery design, secret-safe execution path, threat model, and security tests.
6. SYN AI: context-aware draft generation and explanation, model allowlisting, budgets, privacy consent, rate limits, and graceful degradation.
7. Quality and launch readiness: accessibility, mobile, performance, abuse/security, observability, and full end-to-end verification.

Each stage must ship to a preview first, pass lint, typecheck, tests, build, and browser scenarios, and be reviewed before proceeding. Production promotion is a separate approval.

## Success measures

- A first-time visitor understands the purpose and can complete a guest check without reading technical documentation.
- No dead navigation or fake status labels.
- Authenticated users can save and retrieve their own workspace data without cross-account access.
- API requests are reproducible and secrets remain absent from logs/analytics/exports.
- AI output is grounded in supplied evidence and does not execute without confirmation.
- Core flows work on mobile and keyboard-only navigation.
- Automated and browser tests pass; limits and failure modes are visible and understandable.
- Free-tier consumption is measurable and bounded.

## Decisions still required before credential-vault implementation

The builder must return with a threat model and a tested recovery proposal before any credential is persistently saved. The owner should review the trade-off between a user-held recovery secret (stronger separation, but loss can make secrets unrecoverable) and a managed server-side key service (simpler recovery, but adds provider dependency and possible cost).
