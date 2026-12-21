# SYN Agentic Assistant Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox ( - [ ] ) syntax for tracking.

**Goal:** Upgrade global Ask Syn into a page-aware Firebase AI Logic assistant with three real, bounded read-only SYN tools.

**Architecture:** Keep Firebase AI Logic's Google AI backend and gemini-3.8-flash. Add an allowlisted function-calling loop, typed tool dispatcher, and shared sanitized page-context provider. Do not add AI SDK/Gateway or expose credentials to the model.

**Tech Stack:** Next.js 16.5.3, React 19.3.1, TypeScript 5.9.3, Firebase JS SDK 13.5.1, Firebase AI Logic, Vitest 5.1.2.

**Spec:** docs/superpowers/specs/2026-12-21-syn-agentic-assistant.md

## Global Constraints

- Use the existing Firebase AI Logic integration; do not add a paid model gateway in this phase.
- Keep gemini-3.8-flash and verify it against current Firebase AI Logic documentation.
- Only allow inspect_public_endpoint, list_supported_providers, and check_syn_service_health.
- Never send user secrets, provider API keys, Firebase ID tokens, or DNSHE tokens to Gemini.
- No DNS writes, DNSSEC actions, deployment actions, or credential management tools.
- Maximum 3 tool calls per user turn and 2,048 characters per tool argument string.
- Do not persist chat history.
- Preserve App Check; do not bypass it for Preview.
- Keep the existing global Ask Syn entry point and current page styling.

## Review Focus

- A model returns an unknown function name or malformed JSON arguments; the dispatcher must reject it without executing a route.
- A tool endpoint returns 401, 429, 5xx, invalid JSON, or a timeout; the assistant must report a real bounded failure.
- A malicious public endpoint URL tries localhost, private IPv4/IPv6, metadata endpoints, or a redirect to a private destination; existing SSRF protections must remain in force.
- Page context contains a credential-like value or an oversized user-authored string; it must be excluded or redacted before model submission.
- Multiple rapid messages or tool calls overlap; only one assistant turn runs at a time and the per-turn call cap is enforced.

---

### Task 1: Deferred dependency lockfile improvement

**Status:** Deferred by a recorded ruling. The isolated sandbox can generate and verify package-lock.json, but the available GitHub file-read interface truncates large file contents and the sandbox has no authenticated GitHub push path. Do not commit a partial lockfile or change CI to npm ci without a complete lockfile.

The current GitHub workflow continues using npm install and has already passed the 17-test, lint, and build gates. Revisit deterministic lockfile upload when a supported large-file transfer or authenticated Git push path is available.

### Task 2: Add and test the read-only assistant tool registry

**Files:**
- Create: src/lib/assistant-tools.ts
- Create: src/lib/assistant-tools.test.ts
- Reuse: src/lib/inspect.ts behavior only through POST /api/check; do not bypass the route.

**Interfaces:**
- Produces:
  - assistantToolDeclarations — Firebase AI Logic function declarations.
  - executeAssistantTool(name: string, args: unknown): Promise<AssistantToolResult>.
  - AssistantToolResult = { ok: true; data: unknown } | { ok: false; error: string }.
- The dispatcher uses same-origin fetch to existing SYN routes and does not accept headers, methods, bodies, credentials, or arbitrary route paths from the model.

- [x] **Step 1: Write failing tests.**
  Test names and assertions:
  - rejects_unknown_tool_names_without_fetching — unknown name returns ok:false; fetch is not called.
  - rejects_invalid_endpoint_url_arguments — missing, non-string, or over-2,048-character URL returns ok:false; fetch is not called.
  - calls_only_the_existing_api_check_route_for_endpoint_inspection — valid URL issues POST only to /api/check and returns normalized status/summary.
  - lists_provider_metadata_without_credentials — provider tool calls only GET /api/providers.
  - reads_syn_health_from_the_health_route — health tool calls only GET /api/health.
  - bounds_tool_output_and_surfaces_non_2xx_failures — large payloads are truncated and 401/429/5xx do not become success.

- [x] **Step 2: Run tests to verify RED.**
  Run: npm test -- src/lib/assistant-tools.test.ts
  Expected: FAIL because the registry and dispatcher do not exist.

- [x] **Step 3: Implement the declarations and allowlisted dispatcher.**
  Keep argument validation local to the dispatcher; normalize only fields needed by the assistant; cap output to 1,500 characters per tool result.

- [x] **Step 4: Run focused tests to verify GREEN.**
  Run: npm test -- src/lib/assistant-tools.test.ts
  Expected: all new tests pass.

- [x] **Step 5: Commit.**
  Commit message: feat(ai): add safe read-only SYN assistant tools.

### Task 3: Add page-context store and route defaults

**Files:**
- Create: src/lib/assistant-context.tsx
- Create: src/lib/assistant-context.test.ts
- Modify: src/app/layout.tsx
- Modify: src/components/AskSyn.tsx

**Interfaces:**
- Produces:
  - AssistantPageContext with route, title, summary, and optional facts.
  - useAssistantPageContext() for global assistant consumption.
  - usePublishAssistantContext(context) for page components.
- Static route summaries cover every current route; dynamic facts are opt-in and must be sanitized and size-limited before publication.

- [x] **Step 1: Write failing tests.**
  Test names and assertions:
  - returns_a_default_context_for_every_known_route — every existing route maps to a non-empty title and summary.
  - drops_secret_like_context_fields — API-key/token/password/authorization fields are excluded.
  - truncates_oversized_context_values — each value and the whole context respect documented caps.
  - does_not_persist_context_between_sessions — no localStorage/sessionStorage persistence is introduced.

- [x] **Step 2: Run tests to verify RED.**
  Run: npm test -- src/lib/assistant-context.test.ts
  Expected: FAIL because the context module does not exist.

- [x] **Step 3: Implement context defaults, sanitizer, provider and hooks.**
  Wrap both AskSyn and the route frame with the provider in src/app/layout.tsx.

- [x] **Step 4: Run focused tests to verify GREEN.**
  Run: npm test -- src/lib/assistant-context.test.ts
  Expected: all new tests pass.

- [x] **Step 5: Commit.**
  Commit message: feat(ai): provide sanitized context for every SYN page.

### Task 4: Publish useful context from dynamic diagnostic pages

**Files:**
- Modify: src/app/developers/api-inspector/page.tsx
- Modify: src/app/providers/page.tsx
- Modify: src/app/playground/page.tsx
- Modify: src/app/dns/page.tsx
- Modify: src/app/status/page.tsx

**Interfaces:**
- Consumes: usePublishAssistantContext from Task 3.
- Produces pure builders in src/lib/assistant-context.tsx: buildInspectorContext(url, result), buildProviderContext(provider, validation), buildPlaygroundContext(provider, model, hasOutput), buildDnsContext(isAuthenticated, zoneCount), and buildStatusContext(status).
- Builders return only bounded, non-secret facts; inspector URL query/hash are removed, Playground prompt/output are omitted, DNS names/records are omitted, and provider keys are never accepted as parameters.

- [x] **Step 1: Write failing tests for each builder.**
  Test names and assertions:
  - inspector_context_omits_query_and_hash_and_keeps_status_latency — host/path plus HTTP status and duration only.
  - provider_context_never_contains_credential_input — provider id/name and validation status only.
  - playground_context_omits_prompt_and_model_output — provider/model and hasOutput boolean only.
  - dns_context_omits_zone_names_and_record_values — authentication and counts only.
  - status_context_contains_only_public_health_state — health label only.

- [x] **Step 2: Run the new adapter tests to verify RED.**
  Run: npm test -- src/lib/assistant-context.test.ts
  Expected: FAIL because the builders do not exist.

- [x] **Step 3: Add the five page publishers.**
  Do not pass raw page text, credentials, full provider output, or DNS record values into context.

- [x] **Step 4: Run focused tests and lint.**
  Run: npm test -- src/lib/assistant-context.test.ts && npm run lint
  Expected: pass.

- [x] **Step 5: Commit.**
  Commit message: feat(ai): connect diagnostic page context to Ask Syn.

### Task 5: Implement Firebase AI Logic function calling and bounded tool loop

**Files:**
- Create: src/lib/assistant-runtime.ts
- Create: src/lib/assistant-runtime.test.ts
- Modify: src/lib/assistant.ts
- Modify: src/components/AskSyn.tsx

**Interfaces:**
- Consumes: Tasks 2–4.
- Produces: runAssistantToolLoop(chat, question, context, onUpdate, executeTool) in assistant-runtime.ts; streamSyn(question, context, history, onUpdate) creates the Firebase model/chat and delegates to this runner.
- Define AssistantUpdate as a discriminated union: { type: "text"; text: string }, { type: "tool-start"; name: string }, { type: "tool-result"; name: string; result: AssistantToolResult }, or { type: "error"; message: string }.
- The chat adapter exposes sendMessageStream(input) and returns { stream, response }, where response exposes functionCalls() and text(). The runner emits AssistantUpdate values.
- Use GenerativeModel.startChat, ChatSession.sendMessageStream, response.functionCalls(), and functionResponse parts from Firebase AI Logic's documented web modular API.
- Enforce a maximum of 3 tool executions per user turn. Reject unknown calls. Return tool results to the model and stream the final response.

- [x] **Step 1: Write failing tests for the injected chat adapter.**
  Test names and assertions:
  - forwards_streamed_text_chunks_to_update_callback — each text chunk appears in order.
  - executes_declared_function_call_and_sends_function_response — the real dispatcher result is sent back in a functionResponse part.
  - stops_after_three_tool_executions — a fourth requested tool is not executed and receives a bounded rejection response.
  - rejects_unknown_function_names — unknown names never reach fetch.
  - reports_tool_failures_as_failures — failed route responses remain failures in the model conversation.
  - truncates_history_to_last_twelve_messages — older messages are not passed to startChat.

- [x] **Step 2: Run tests to verify RED.**
  Run: npm test -- src/lib/assistant-runtime.test.ts
  Expected: FAIL because the runner does not exist.

- [x] **Step 3: Implement the multi-turn Firebase AI Logic tool loop.**
  Keep the model on gemini-3.8-flash; use the official Firebase function-calling request/response pattern. Keep model requests single-flight in the component.

- [x] **Step 4: Run focused tests to verify GREEN.**
  Run: npm test -- src/lib/assistant-runtime.test.ts
  Expected: all new tests pass.

- [x] **Step 5: Commit.**
  Commit message: feat(ai): enable real tool calling in Ask Syn.

### Task 6: Show tool activity and verified results in the Ask Syn UI

**Files:**
- Modify: src/components/AskSyn.tsx
- Modify: src/app/globals.css
- Create or modify: src/components/AskSyn.test.tsx only if the existing Vitest setup supports React DOM testing without introducing a large new test stack.

**Interfaces:**
- Consumes: Task 5 update events.
- Produces: visible tool name, in-progress state, bounded result summary, explicit error state, and a clear indication when a tool was not run.

- [x] **Step 1: Add UI tests for busy state, tool activity, error state, and no duplicate submits.**
- [x] **Step 2: Verify RED.**
- [x] **Step 3: Implement accessible UI states and disable duplicate sends while a turn is active.**
- [x] **Step 4: Run tests and React best-practice review.**
- [x] **Step 5: Commit.**
  Commit message: feat(ui): show Ask Syn tool execution and evidence.

### Task 7: Full verification and review

**Files:**
- Modify: docs/superpowers/plans/2026-12-21-syn-agentic-assistant.md to mark completed steps and record verification.
- Modify: PR description after tests.

- [x] **Step 1: Run full quality gates.**
  Run: npm ci --ignore-scripts --no-audit --no-fund && npm test && npm run lint && npm run build
  Expected: all tests pass, no lint errors, production build succeeds.

  Verification note: this branch has no package-lock.json, so `npm ci` cannot run. Per the Task 1 deferred ruling, used `npm install --ignore-scripts --no-audit --no-fund` instead. Final verification: 59/59 tests across 11 files, ESLint passed with no findings, Next.js production build passed, `git diff --check` passed, and `npm audit --audit-level=high` found 0 vulnerabilities.

- [x] **Step 2: Run live Preview browser smoke checks.**
  Verify Ask Syn appears on /, /developers/api-inspector, /providers, /playground, /dns, /status, and /docs. Verify tool invocation against the Preview health endpoint. Record Firebase App Check failure separately if Preview has no registered site key.

  Verification note: all seven routes rendered and the Ask Syn launcher/context matched each route. `/api/health` and `/api/providers` returned 200; `/api/dnshe/zones` returned 401 without authorized Google authentication. The Inspector returned HTTP 200 for `https://example.com` and blocked `http://127.0.0.1` with “Private and reserved IP addresses are blocked.” The Ask Syn request itself stopped at “Firebase App Check is not configured for this domain”; no tool activity was shown, so real Gemini tool execution remains unverified.

- [x] **Step 3: Review the complete branch diff against the spec.**
  Check secrets, SSRF, tool allowlist, call limits, route context, React hooks, accessibility, and tests. Fix Critical and Important findings before opening the PR.

  Review findings fixed with regression tests: (1) diagnostic authorization previously allowed an endpoint inspection when the user only asked for SYN health if an endpoint happened to be selected, and generic “what is the status page?” wording could trigger a health poll; (2) chat history could begin with a model message or end with an unmatched user message after a failed turn, violating Firebase AI Logic `validateChatHistory` rules. Tool permissions now require explicit target/action intent, and history includes only complete user/model pairs. Both fixes were verified RED→GREEN.

- [x] **Step 4: Push the branch and open a draft PR against the existing staged feature base.**
  Draft PR #14: https://github.com/georgesmaks/1s.bot/pull/14 (base: `feature/syn-global-assistant-dnshe-ci`). The branch is pushed and the PR is open as a draft. Do not merge or promote to Production.

- [x] **Step 5: Record outstanding configuration.**
  The owner must configure a reCAPTCHA Enterprise site key for a registered Preview hostname before live Gemini testing can pass there. Do not disable App Check.

  Additional deferred item: no package-lock.json is committed; keep Task 1 deferred until a complete, reproducible lockfile can be generated and safely uploaded. The Vercel Security Review findings endpoint returned 404 for this project; dependency audit was available and found 0 vulnerabilities. Webcmd is not installed in the Vercel sandbox (`webcmd: command not found`), so live UI checks used the available browser interaction service instead.
