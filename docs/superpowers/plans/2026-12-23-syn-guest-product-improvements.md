# SYN Guest Product Improvements Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Improve the existing guest-first SYN API checker, integrate useful complementary tools, remove misleading or duplicate interface elements, and release a verified production build without introducing a user-account system.

**Architecture:** Preserve the existing Next.js 16 / React 19 application, server-side inspection route, current Firebase behavior, and Vercel deployment. Deliver improvements as small vertical slices with tests first; add only guest-accessible local or bounded server capabilities, and keep AI optional, privacy-limited, and fail-safe.

**Tech Stack:** Next.js 16, React 19, TypeScript, Zod, Vitest, Playwright, existing Firebase Web SDK (no identity changes), Vercel, and Cloudflare Workers AI only after current free-tier/model/API verification.

**Spec:** `docs/superpowers/specs/2026-12-23-syn-gradual-product-evolution-design.md`

## Global Constraints

- Keep the current no-account product experience as the only active user experience in this phase.
- Do not add registration, sign-in, account systems, user-specific workspace features, credential vaults, or new personal persistence.
- Do not expand or deploy Firebase rules or change existing identity behavior as part of this phase.
- Preserve and strengthen the current safe public GET inspection flow.
- Do not store API secrets as plaintext or expose them in logs, analytics, browser URLs, or reports.
- Do not send user data to AI providers without explicit action and clear disclosure.
- AI must label assumptions, distinguish evidence from hypotheses, and ask before executing a request or transmitting sensitive content.
- Prefer no-cost tiers, with hard usage limits, graceful degradation, and no surprise spend.
- Each stage must ship to a preview first, pass lint, typecheck, tests, build, and browser scenarios, and be reviewed before proceeding.
- Production promotion is authorized by the user's current request, but only after preview verification and with no unrelated production, DNS, Firebase, or billing changes.

## Review Focus

- Malformed, oversized, or streamed request bodies must return bounded client errors without crashing the route; test existing and chunked body limits.
- Redirect chains to private, reserved, or mixed IPv4/IPv6 destinations must remain blocked at every hop; retain and extend redirect regression coverage.
- Endpoints with empty, malformed, non-JSON, very large, or unusual content types must produce stable, accurately labeled response views.
- Clipboard denial, slow/offline history loading, and browser storage failures must not hide the inspection result or misrepresent persistence.
- Narrow viewports, keyboard-only use, and reduced-motion preferences must retain access to every visible action and readable result.

---

## Codebase Map

- `src/app/page.tsx`: current single-page guest inspector, history display, result tabs, and copy/export action. Refine navigation and copy, then extract only components whose separation improves maintainability.
- `src/app/globals.css`: existing dark visual system, responsive rules, focus states, and reduced-motion support. Consolidate duplicated/overridden rules only when covered by visual checks.
- `src/app/api/check/route.ts`: bounded POST body parsing, Zod validation, and server-side inspector entry point.
- `src/lib/inspect.ts`: public-target validation, DNS pinning, safe redirects, bounded response reading, and result shaping. Preserve security invariants.
- `src/lib/history.ts` and `src/lib/history-url.ts`: existing optional anonymous history behavior and URL redaction. Preserve current identity and persistence semantics.
- `src/lib/firebase.ts`: existing Firebase initialization. No account or auth changes in this plan.
- `src/lib/*.test.ts`: current Vitest coverage. Add focused regression tests alongside each changed module.
- New guest-only utility modules and tests may be added under `src/lib/`; keep browser-local utilities independent of Firebase.

## Task 1: Establish a Reproducible Baseline

**Files:**
- Inspect: `package.json`, lockfile, `src/app/page.tsx`, `src/app/api/check/route.ts`, `src/lib/inspect.ts`, `src/lib/history.ts`, `src/app/globals.css`
- Modify: none unless a verified baseline blocker is found; blockers become separately scoped fixes.

**Interfaces:**
- Consumes: current branch `feat/syn-dark-workspace-redesign`.
- Produces: recorded baseline for lint, tests, production build, and current preview behavior.

- [ ] **Step 1: Confirm repository state and branch**
  Run: `git status --short --branch && git log -5 --oneline`
  Expected: correct feature branch; do not overwrite or stage the pre-existing untracked `next-env.d.ts` and `package-lock.json` without determining their provenance.
- [ ] **Step 2: Run the current automated checks**
  Run: `npm test && npm run lint && npx tsc --noEmit && npm run build`
  Expected: record exact pass/fail output; fix baseline blockers only with isolated tests and commits.
- [ ] **Step 3: Record current preview deployment and smoke-test**
  Use the current Vercel deployment URL from the project, verify home page and `POST /api/check` with a known public endpoint, malformed JSON, oversized body, and a blocked private target.
  Expected: status codes and observed UI behavior recorded; do not assume a deployment URL is current without checking Vercel.
- [ ] **Step 4: Commit any isolated baseline repair**
  Commit only the files belonging to the verified repair; never stage unrelated untracked files.

## Task 2: Simplify the Guest Experience and Remove Misleading UI

**Files:**
- Modify: `src/app/page.tsx`, `src/app/globals.css`
- Test: add Playwright coverage under the repository's existing browser-test convention after confirming whether one exists.

**Interfaces:**
- Consumes: existing `ApiCheckResult`, `CheckHistoryItem`, `loadHistory`, `saveCheck`, and `sanitizeHistoryUrl`.
- Produces: a clear guest-first inspector UI; no account/workspace implication and no dead navigation controls.

- [ ] **Step 1: Add browser assertions for the guest UI**
  Assert the product name and purpose are clear; the main API check is reachable; every navigation control performs a real action or is removed; no registration/sign-in/account/workspace affordance is present; history is described according to its actual current behavior.
- [ ] **Step 2: Run the new browser test and confirm the expected failure**
  Run the repository's Playwright command after inspecting its configuration; expected: failures for misleading/dead controls found in the current UI.
- [ ] **Step 3: Refine the page copy and navigation**
  Remove fake workspace/personal labels, decorative navigation with no destination, and ambiguous status language. Keep useful clear-results, response-header, and recent-history actions only when they work.
- [ ] **Step 4: Improve result and empty-state explanations**
  Use plain language, distinguish measured facts from derived diagnostic signals, and do not present the readiness percentage as an authoritative API health score.
- [ ] **Step 5: Verify keyboard, mobile, and reduced-motion behavior**
  Run Playwright at 320, 375, 390, 768, and desktop widths; verify focus visibility and that result tabs/actions remain reachable.
- [ ] **Step 6: Run tests, lint, typecheck, and build; commit**
  Expected: all checks pass and browser assertions pass.

## Task 3: Add Guest-Only JSON Utility

**Files:**
- Create: `src/lib/json-tools.ts`
- Create: `src/lib/json-tools.test.ts`
- Modify: `src/app/page.tsx`, `src/app/globals.css`
- Test: browser tests for formatting, validation, and copy behavior.

**Interfaces:**
- Produces:
  - `formatJson(input: string): { ok: true; formatted: string } | { ok: false; error: string }`
  - `validateJson(input: string): { valid: true } | { valid: false; error: string }`
- Utility must be pure and run locally in the browser; it must not call a server or persist pasted content.

- [ ] **Step 1: Write unit tests**
  Cover valid objects, arrays, primitives, whitespace, malformed JSON, empty input, and deeply nested but valid JSON.
- [ ] **Step 2: Run tests and verify failure**
  Run: `npx vitest run src/lib/json-tools.test.ts`
  Expected: FAIL because the utility does not exist.
- [ ] **Step 3: Implement the pure JSON helpers**
  Use native `JSON.parse` and `JSON.stringify`; return safe readable parse errors without echoing the entire input.
- [ ] **Step 4: Add a guest-only JSON Helper surface**
  Integrate as a real tool view within the existing page/navigation pattern. Keep pasted JSON in component memory only; do not add Firebase or local persistence.
- [ ] **Step 5: Add browser tests and verify**
  Confirm formatting/validation works, errors are understandable, clipboard failure is handled, and content is not sent over the network.
- [ ] **Step 6: Run all checks and commit**

## Task 4: Improve API Inspection Clarity and Reliability

**Files:**
- Modify only as needed: `src/lib/inspect.ts`, `src/app/api/check/route.ts`, `src/app/page.tsx`
- Test: `src/lib/inspect.test.ts` and route-level tests in the established Vitest pattern.

**Interfaces:**
- Preserve `inspectApi(input: string): Promise<ApiCheckResult>`.
- Preserve the existing POST contract `{ url: string }` and the current response result schema unless a backward-compatible change is justified by a failing test.

- [ ] **Step 1: Add regression tests for response edge cases**
  Cover empty response, malformed JSON with JSON content type, non-JSON response, missing content type, oversized response, unusual header values, and HTTP error statuses.
- [ ] **Step 2: Add route tests for malformed and streamed request bodies**
  Assert malformed/empty input returns 400, payloads above 4,096 bytes return 413, strict schema rejects extra properties, and unexpected errors return a generic 500.
- [ ] **Step 3: Run the new tests and verify the relevant failures**
  Run focused Vitest test files.
- [ ] **Step 4: Implement the smallest fixes**
  Preserve 12,000-byte response bound, 12-second timeout, maximum three redirects, DNS validation, and private/reserved destination protections. Do not broaden the endpoint from public GET checks in this task.
- [ ] **Step 5: Run all security and regression tests**
  Expected: all IPv4/IPv6 special-range and redirect-target tests pass; no redirect can bypass the same URL policy.
- [ ] **Step 6: Commit the API reliability slice**

## Task 5: Integrate Contextual AI Only If the Free Path Is Verified

**Files:**
- Create if verified: `src/lib/ai/provider.ts`, `src/app/api/explain/route.ts`, corresponding unit/route tests.
- Modify: `src/app/page.tsx`, `src/app/globals.css`, `.env.example` or documented environment template if present.
- Do not modify: Firebase identity, Firestore rules, user data model, or credential storage.

**Interfaces:**
- AI route accepts only explicitly selected, size-bounded, non-secret diagnostic text and returns a validated explanation object.
- AI route must not execute API calls, infer credentials, or persist prompts/responses.

- [ ] **Step 1: Verify current Cloudflare Workers AI free allocation, supported model, API endpoint, and account prerequisites from official current documentation**
  Record the exact model ID and free allowance. If a usable free model or required binding cannot be confirmed, stop this task and leave AI out of the release rather than introducing a paid dependency.
- [ ] **Step 2: Define a strict explanation schema and tests**
  Require evidence references to fields actually supplied, separate observed facts from hypotheses, limit response length, and cover malformed provider output and provider errors.
- [ ] **Step 3: Implement provider adapter with hard limits**
  Enforce model allowlist, request size, output token limit, timeout, rate limit, and graceful error response. Never log user content or secrets.
- [ ] **Step 4: Add explicit user-triggered explanation**
  Make clear what diagnostic content is sent to the AI provider. Do not transmit the URL, authorization data, cookies, request headers, or full raw body by default. No automatic invocation.
- [ ] **Step 5: Verify no AI action can execute a request or mutate the inspection result**
  Browser tests must prove AI is opt-in and the normal inspector still works when AI configuration is absent or the provider is unavailable.
- [ ] **Step 6: Run all checks and commit; otherwise document the verified blocker and omit AI from this release**

## Task 6: Consolidate, Validate Integrations, and Prepare Release Candidate

**Files:**
- Modify: only files proven necessary by the earlier tasks.
- Documentation: update `README.md` and environment example to describe actual guest capabilities and runtime requirements.

**Interfaces:**
- Consumes: completed guest UI, JSON helper, inspection reliability, and optional AI adapter.
- Produces: one coherent guest product with no duplicated controls or misleading service claims.

- [ ] **Step 1: Audit every visible navigation item, button, label, and footer link**
  Each control must have a real action; remove redundant or dead controls.
- [ ] **Step 2: Audit dependency and integration overlap**
  Do not add a second database, analytics system, auth provider, or AI gateway unless a measured requirement proves it is needed.
- [ ] **Step 3: Verify environment variable usage**
  Ensure secrets remain server-only, no real secrets are committed, and missing optional integrations degrade gracefully.
- [ ] **Step 4: Run full automated validation**
  Run: `npm test && npm run lint && npx tsc --noEmit && npm run build`
  Expected: all pass with no new lint warnings.
- [ ] **Step 5: Run end-to-end browser scenarios**
  Test guest inspection, invalid/private URLs, response tabs, JSON helper, history fallback, clipboard denial, mobile widths, keyboard navigation, and AI enabled/disabled if AI was included.
- [ ] **Step 6: Review production diff and commit release candidate**
  Confirm no Firebase rules, account system, DNS, billing, or unrelated production settings changed.

## Task 7: Deploy and Verify Production

**Files:**
- Deployment only; no code changes unless a release-blocking test exposes a defect, in which case return to the owning task.

**Interfaces:**
- Consumes: reviewed release-candidate commit and successful Vercel preview deployment.
- Produces: verified production deployment with recorded deployment ID, URL, commit, and smoke-test results.

- [ ] **Step 1: Deploy the release candidate to Vercel preview**
  Wait for deployment completion and inspect build logs; do not proceed on a failed or ambiguous deployment.
- [ ] **Step 2: Repeat critical browser and API tests against the preview URL**
  Include known public endpoint, invalid URL, private target, oversized body, and mobile rendering.
- [ ] **Step 3: Promote/deploy the exact verified commit to production**
  Do not change DNS, environment variables, Firebase settings, or unrelated project configuration.
- [ ] **Step 4: Verify production deployment identity**
  Confirm production alias resolves to the intended commit and deployment status is ready.
- [ ] **Step 5: Run post-deployment checks against the production URL**
  Verify page load, API success, invalid/private destination rejection, response rendering, JSON helper, and mobile layout. Capture actual HTTP results and browser evidence.
- [ ] **Step 6: Record outcome and rollback trigger**
  If critical checks fail, roll back to the last known-good deployment and report the exact observed failure. Do not claim release success until post-deployment checks pass.

## Handoff and Completion Criteria

- The guest-facing SYN product is clearer and contains no dead or misleading navigation.
- Existing safe API inspection remains functional and its SSRF/redirect protections are covered by tests.
- The JSON utility is local-only and does not persist user content.
- AI is included only if a verified no-cost model path and privacy-safe explicit-consent flow are implemented; otherwise it is explicitly deferred.
- No user-account system, registration, personal workspace, or credential vault is introduced or modified.
- Lint, typecheck, tests, build, preview browser tests, and production post-deployment tests all pass.
- Final report includes exact commit, deployment ID/URL, test outcomes, and any deferred items.
