# SYN Product & UX Modernization Plan

Status: Approved direction — implementation on an isolated feature branch only.
Branch: feat/syn-dark-workspace-redesign
Baseline: main
Production: no changes authorized or made.

## Product outcome

Evolve SYN from a single-page API checker into a dependable API diagnostics workspace. Keep the existing core promise (safe public-endpoint GET diagnostics) and improve clarity, depth, speed, and trust before expanding into broader API-client capabilities.

## Design principles

- Ship Dark only in this phase. Define semantic design tokens so a future theme switch can be added without rewriting components; do not expose a theme toggle now.
- Premium, restrained developer-tool aesthetic: neutral dark surfaces, deliberate depth, legible typography, precise spacing, and restrained semantic status colors.
- Information hierarchy: request/action first, outcome second, evidence third, advanced details on demand.
- Never communicate state by color alone; pair status color with text/icon.
- Motion is functional, brief, interruptible, transform/opacity-first, and respects prefers-reduced-motion.
- No decorative perpetual motion, fake live/online indicators, fabricated progress, or unsupported health claims.
- Preserve raw server output and distinguish measured facts from inferred explanations.
- Mobile and keyboard use are first-class.

## Findings from source review

- The current product is a single-page client workspace with a URL input, diagnostics result cards, response/header views, report export, and recent history.
- Sidebar items imply distinct destinations or capabilities that are not all implemented as real destinations.
- The visual layer contains perpetual decorative animation and lacks a complete reduced-motion strategy.
- The page and CSS need clearer component/token boundaries and responsive review.
- The request route delegates outbound fetching to server-side inspection. The security posture must be tested as a public outbound-fetch surface, especially rate/abuse controls, request-body limits, DNS/IP edge cases, redirect handling, and error classification.
- Firebase-backed anonymous history is optional in code; live Firebase configuration/rules/availability must be verified separately before relying on it.
- PostHog project exists, but no verified event ingestion was observed in the earlier audit. Do not add analytics instrumentation as part of this UI pass without a separate privacy review and approval. Never capture API URLs, credentials, request/response bodies, or secrets.

## Target information architecture

1. API Inspector — primary workspace and first-run experience.
2. Diagnostics — structured checks and plain-language explanations.
3. Response — Pretty JSON, Raw, Headers, and metadata; preserve original bytes/text where available.
4. History — recent checks with search/filter, safe replay, and clear local/cloud storage indication.
5. Reports — export a redacted diagnostic report with explicit inclusion controls.
6. Settings — only real settings; theme switching remains hidden until a later phase.

Do not expose empty/fake navigation destinations. If a capability is not implemented, keep it out of the primary navigation.

## Feature specifications

### Smart Diagnostics
- Classify input validation, DNS resolution, connection, TLS, timeout, redirect, HTTP response, content-type, JSON parse, and response-size/truncation outcomes.
- Each finding includes severity, what was observed, what it means, and a concrete next step.
- Clearly label inference; do not claim root cause when evidence only suggests one.
- Keep raw error/output available.

### Response Explorer
- Pretty/raw modes; JSON tree with expand/collapse, key/path search, copy value/path, and bounded rendering for large responses.
- Header table with search and copy.
- Explicit response truncation indicator and actual received/inspected byte counts where measurable.
- Safe text rendering; never execute returned HTML or scripts.

### History and replay
- Search/filter by URL host, status class, date, and outcome without storing secrets.
- Replay should require explicit user action and show the target URL before sending.
- Make local versus Firebase-backed persistence clear; handle unavailable auth/storage without losing the current result.
- Do not persist authorization headers, API keys, cookies, or response bodies by default.

### Reports
- JSON export includes timestamp, method, normalized target, timings, status, safe response metadata, findings, and truncation information.
- Redact credentials, query secrets, and sensitive headers. Preview the report before download/copy.
- Do not upload reports automatically.

### Security and reliability
- Verify comprehensive IPv4/IPv6 special-purpose and private-range rejection, including DNS answers and every redirect hop.
- Preserve DNS pinning/rebinding protection and ensure all resolved addresses are safe before connecting.
- Add abuse controls appropriate to anonymous public use: rate limiting, bounded request body/schema, concurrency/timeouts, and clear 429/4xx/5xx semantics.
- Ensure response byte limits apply while streaming; expose truncation accurately.
- Do not leak internal stack traces, secrets, or infrastructure details in client errors.
- Test malformed URLs, credentials-in-URL, localhost variants, IPv4/IPv6 literals, mixed DNS answers, redirects, slow responses, oversized bodies, malformed JSON, and upstream failures.

### Visual system
- Semantic tokens for background/elevated surfaces/borders/text/muted text/focus/status colors, spacing, typography, radii, shadows, and motion.
- One consistent component vocabulary for buttons, fields, badges, tabs, panels, tables, empty/loading/error/success states.
- Dark-only delivery now; future theme-ready tokens without UI toggle.
- Replace external font loading only if local/system stack or optimized self-hosting improves measured performance and rendering consistency.
- Remove fake online/live labels unless backed by actual state.

## Motion and accessibility

- Use CSS transitions for opacity/transform; avoid transition: all and layout animation.
- Honor prefers-reduced-motion, including removing ambient looping effects.
- Visible keyboard focus, semantic landmarks/headings, accessible labels, logical tab order, screen-reader announcements for user-triggered progress/result states.
- Meet WCAG 2.2 AA contrast targets; validate text and non-text contrast.
- Test keyboard-only flows and narrow viewport/200% zoom; automated axe/Lighthouse checks supplement manual review.

## Performance budgets and verification

- Establish a measured baseline before optimization.
- Measure production build on desktop and mobile, with network/CPU throttling.
- Track LCP, INP, CLS, initial JS, route render cost, and repeated interaction responsiveness.
- Avoid adding animation/dependency packages unless a measured capability gap justifies them.
- Verify no horizontal overflow at 320px and at 200% zoom.
- Run lint, typecheck (if configured), unit tests, production build, and focused security tests.
- Browser-check primary flow: valid JSON endpoint, non-JSON endpoint, 4xx/5xx response, timeout/DNS failure, oversized response, history restore, export, mobile layout, keyboard flow, and reduced-motion preference.

## Delivery phases

### Phase 0 — Baseline and test harness
- Reconfirm branch baseline and production/deployment mapping.
- Inspect all relevant source, existing tests, environment variable names (never values), CI, and deployment configuration.
- Capture current desktop/mobile behavior and run existing checks.
- Write findings and reproducible defects.

### Phase 1 — Reliability and security
- Fix confirmed defects first.
- Add validation, limits, rate/abuse protection, precise error mapping, and regression tests.
- Do not loosen SSRF protections to improve compatibility.

### Phase 2 — Design foundation
- Add semantic dark tokens and reusable UI primitives.
- Remove false status claims and perpetual decoration.
- Add reduced-motion, focus, contrast, and responsive foundations.

### Phase 3 — Workspace redesign
- Rework request entry, diagnostics summary, evidence hierarchy, response explorer, history and report interactions.
- Keep existing capabilities working during migration.

### Phase 4 — Smart workflows
- Add diagnostic explanations, filters, safe replay, redacted report preview, and useful keyboard shortcuts where justified by real usage.

### Phase 5 — Validation and preview
- Run all automated checks and browser tests.
- Deploy only a preview from this feature branch if project configuration permits.
- Compare preview with production and document remaining defects.
- No merge to main, production deployment, DNS, Firebase, PostHog, or environment changes without explicit separate approval.

## Definition of done

- Core diagnostics remain correct and secure.
- No dead primary navigation or fake status indicators.
- Dark theme is consistent and readable.
- Reduced motion, keyboard operation, responsive layout, and contrast are verified.
- Diagnostic output distinguishes facts from hypotheses and retains raw evidence.
- History/export do not leak credentials or sensitive content.
- Lint, tests, build, and agreed browser scenarios pass; failures are documented rather than hidden.
- Preview is reviewed before any production promotion.

## Explicitly out of scope for this phase

- Light theme and theme toggle.
- Accounts/roles/teams.
- New provider integrations.
- Notifications.
- Automatic analytics instrumentation.
- Public launch/production promotion.
