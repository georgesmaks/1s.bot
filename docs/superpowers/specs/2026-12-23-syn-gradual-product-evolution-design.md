# SYN Gradual Product Evolution — Design

Date: 2026-12-23
Status: Draft for owner approval
Repository: georgesmaks/1s.bot
Branch: feat/syn-dark-workspace-redesign

## Intent

Improve and evolve the existing SYN API-checking product through focused enhancements, integration of useful capabilities, performance and reliability improvements, and careful removal of duplicated or redundant tools. Keep the current guest-first experience; user accounts and personal workspaces are explicitly deferred to a later, separately approved phase. The product should feel simple: users describe what they need; SYN prepares technical details and explains the outcome.

The existing inspector is a working foundation and must remain useful throughout the migration.

## Goals

- Preserve and strengthen the current safe public GET inspection flow.
- Organize tools by user outcome, not by internal engineering terminology.
- Keep the current no-account product experience as the only active user experience in this phase.
- Improve and integrate the existing tools, request/response workflows, and useful guest-facing capabilities.
- Remove redundant, dead, or confusing functionality rather than accumulating features.
- Add contextual AI that reduces manual entry, explains evidence, drafts requests, and suggests next steps.
- Reuse existing services where they fit and avoid duplicate storage or overlapping products.
- Prefer no-cost tiers, with hard usage limits, graceful degradation, and no surprise spend.
- Verify accessibility, performance, security, and behavior at every delivery stage.

## Non-goals for the first delivery stages

- User registration, sign-in, account systems, personal workspaces, user-specific persistence, billing/subscriptions, teams/organization roles. These are deferred to a later phase and must not be included in current implementation or deployment.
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

### Deferred: user accounts and personal workspace

No signed-in workspace is part of the current phase. Registration, authentication, per-user storage, saved personal collections, credential vaults, and account settings are deferred until the owner explicitly starts a separate user-system phase. Do not create account foundations or modify the application for that purpose now.

### Contextual SYN AI

AI appears where it removes work, rather than as a detached chatbot only.

- Convert plain-language instructions into a draft request.
- Suggest method, headers, auth type, query parameters, and body shape.
- Explain HTTP errors and diagnostic findings using observed evidence.
- Explain JSON schemas and generate sample payloads.
- Compare two responses and summarize meaningful differences.
- Propose a repair checklist, but never silently change or send a request.

AI must label assumptions, distinguish evidence from hypotheses, and ask before executing a request or transmitting sensitive content. Default AI context excludes secrets. Users must explicitly choose whether request/response content is sent for analysis.

## Existing data and credentials boundaries for this phase

- Do not add authentication, registration, per-user data ownership, personal persistence, or a credential vault.
- Do not expand or deploy Firebase rules or change existing identity behavior as part of this phase.
- Preserve existing guest functionality and inspect current Firebase usage before touching it; avoid destructive migrations or data-model changes.
- Any later user-system proposal requires a separate design and explicit owner approval.

## Technical direction

- Next.js/Vercel remains the application and current API runtime for the first stages.
- Preserve existing Firebase integration only where required by current functionality; do not extend it into an account or personal-data system in this phase.
- Cloudflare Workers AI is the first AI candidate because its current free allocation is bounded daily; route it through a small server-side adapter with model allowlisting, request budgets, timeouts, output limits, and graceful fallback. Verify the exact model and request API from current documentation before implementation.
- Cloudflare AI Gateway can be evaluated for AI request analytics, caching, and rate limiting, but do not send secrets or sensitive user content to logs. It is optional, not a mandatory extra layer.
- Cloudflare Turnstile is a candidate for high-abuse guest actions; add it only where measured abuse risk justifies it.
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
- Guest users can complete the core workflows without an account.
- Integrated tools behave consistently, duplicate functionality is removed, and API requests remain safe and reproducible.
- Secrets remain absent from logs/analytics/exports.
- AI output is grounded in supplied evidence and does not execute without confirmation.
- Core flows work on mobile and keyboard-only navigation.
- Automated and browser tests pass; limits and failure modes are visible and understandable.
- Free-tier consumption is measurable and bounded.

## Deferred decisions

The user-account system, personal workspace, and credential vault require a separate product design and explicit approval later. They must not block or expand the current improvement, integration, deployment, and post-deployment verification phase.
