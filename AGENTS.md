# SYN API Check — Mandatory Agent Instructions

**Effective date:** 2026-12-24  
**Applies to:** Antigravity, Gemini, Kilo, Codex, and every coding agent using this repository.  
**This file is the authoritative project instruction. Read it before reading historical plans, old README material, or Notion history.**

## 1. Identity and source of truth

- Product/brand name: **Syn**.
- Product’s flagship tool: **Syn API Check**. Syn is the product identity; API Check is the primary tool, not the brand name.
- Canonical repository: `georgesmaks/1s.bot`. The repository name must remain unchanged.
- GitHub is the only source of truth for application source code, branches, commits, pull requests, API contracts, and approved agent instructions.
- Notion is the source for current project decisions, plans, tasks, and evidence. Postman owns API request/test execution records. PostHog owns real product analytics. Do not copy secrets, raw credentials, API request bodies, or raw user analytics between these systems.
- Read `docs/SYN-CURRENT-STATE.md` for the latest verified release, branch, preview, domain, service, and integration state. It is a dated snapshot: verify live GitHub/Vercel state before acting.

## 2. Critical stale-release warning — do not use main as the working baseline

The `main` branch currently contains an accidental PostHog-related merge and is **not** the approved product baseline.

- Erroneous main commit: `3aa4f4d84a148fa98cdaa5a636d3da644957f7bc` (merge of PostHog PR #18).
- That commit was deployed to Vercel Production by mistake. Its `READY` state means only that Vercel completed deployment; it does not mean the release was approved.
- Never use this main commit, its code, its README state, or its release metadata as the product baseline.
- Do not push to `main`, merge into `main`, retarget Vercel Production, promote a deployment, roll back Production, or change production aliases without the owner's explicit instruction.
- The last known approved code baseline before the accidental deployment is `feature/syn-agentic-assistant-v2` at `385cb93a799a9c185fbc48757f5761587984a0e6`.
- The active design candidate is PR #20 on `feature/homepage-api-check-first-fold`, based on that approved baseline. It is a **draft candidate**, not a completed or production-approved release.
- Work on the current PR/design branch only after confirming its live head and base from GitHub. Never blindly merge/rebase another old branch or cherry-pick the PostHog/main changes into it.

If the branch, commit, deployment, or project identity differs from these facts, STOP and verify the live GitHub and Vercel records. Do not guess.

## 3. Design direction — authoritative and replaces all earlier palettes

The agreed identity is **Obsidian Black + Terminal Emerald**:

- Background: near-black, led by `#020503`.
- Primary signal/action green: terminal emerald `#00E676`, with restrained lighter green states.
- Surfaces: charcoal/near-black, with subtle green-tinted borders.
- Text: soft, high-contrast off-white; supporting text muted neutral gray-green.
- Remove obsolete navy/blue brand accents and the old blue/teal palette. Do not reintroduce blue as a brand, CTA, navigation, focus, or primary status color.
- Use emerald selectively for the primary action, focus, active state, and truthful operational signals. Amber is for warnings; coral/red is for errors.
- Motion must be subtle, purposeful, and fast: short transitions, low-amplitude movement, restrained glow, and a small completion response. No heavy particles, Matrix/rain effects, excessive gradients, or perpetual distracting motion.
- Respect `prefers-reduced-motion`, keyboard focus, WCAG contrast, responsive layout, and performance.
- The existing final “ONE SIGNAL” layer at the end of `src/app/globals.css` contains the approved palette. Do not mistake earlier CSS declarations for a separate design brief; consolidate obsolete declarations carefully without breaking components.

## 3A. Byte — approved in-product companion identity

- Name: **Byte** only. Do not call it Syn Byte, Syn Bytes, Syn Sprite, or rename the Syn product brand.
- Byte is Syn's personal digital assistant character, not the Syn corporate/product logo.
- Approved visual direction: a small original pixel-based digital entity, floating gently, with a recognizable asymmetric silhouette and subtle cyan-free emerald light that matches the Obsidian Black / Terminal Emerald system.
- Reference inspiration is limited to the idea of a floating pixel entity and subtle eye interaction. Do not copy another product's exact silhouette, eyes, pixel arrangement, proportions, aura, or animation.
- Character behavior: natural low-amplitude floating; rare non-periodic eye blinks and glances; awareness/attention when the user interacts; distinct short states for idle, listening/attention, thinking, success, and unavailable/error. Avoid a visibly repeating blink loop. Vary idle timing within a calm range and avoid unnecessary constant motion.
- The character may appear as a clear companion on the homepage and as a compact icon beside Ask Syn. On other pages, use a small static or near-static presence only where helpful; do not duplicate it beside every tool or make it compete with the core API Check action.
- Preserve a separate Syn wordmark/product mark. Byte must never replace the Syn wordmark or become the only product identity.
- Build the character as an original reusable vector/pixel asset or sprite system owned by this repository, with a small documented set of animation states. Keep rendering lightweight; do not add a heavy animation runtime for a tiny mascot.
- Respect `prefers-reduced-motion`; for reduced motion, use a stable silhouette with no autonomous floating or blinking.
- This decision supersedes all earlier tentative names and concepts for the assistant character. The product identity remains **Syn**, and the in-product assistant identity is **Byte**.

## 4. Product behavior — preserve the existing product

- The homepage must put **one simple Syn API Check interaction** in the first visible viewport on desktop and mobile.
- The first step is lightweight provider/key-format detection. It must not pretend that format detection proves a credential is valid.
- A clear continuation action opens the full checker, with supported provider validation, model discovery, and Playground.
- Keep advanced capabilities available on their dedicated pages. Do not duplicate the same actions or panels on the homepage.
- API keys/tokens are temporary session values. Never persist them to Firestore, the shared provider catalog, history, URLs, analytics, or browser storage.
- Provider suggestions are temporary/session-only. The shared Firestore `providerCatalog` is read/write denied to public clients in the current design candidate. Do not re-enable shared client writes.
- Firebase history may store only the user-owned API-check metadata allowed by the current Firestore rules. It must never contain provider secrets, prompts, or credential values.
- `/api/providers` GET exposes provider metadata; POST handles the explicit detect, validate, and playground actions with bounded input and rate limiting.
- `/api/check` is POST-only and inspects public HTTP/HTTPS endpoints. Preserve SSRF protection, DNS pinning, private-network denial, bounded response handling, and rate limits.
- `/api/status` and the Status page report measured Syn service health only. Do not claim the uptime/health of Firebase, Cloudflare, Vercel, PostHog, or any other company unless Syn actually probes the relevant dependency and reports evidence.
- About, Docs, FAQ, Status, and provider copy must describe implemented Syn behavior accurately. Remove irrelevant vendor name-dropping and speculative feature claims.

## 5. Correct ownership of connected services

Do not conflate the registrar, DNS authority, hosting platform, and reverse proxy:

- **Vercel:** hosts the primary application at `1s.bot.cd`.
- **DNSHE:** registrar/domain service for `1s.bot.cd`; it is not a DNS-checking product and does not own the Syn API DNS-inspection feature.
- **Yunamo:** registrar for `synai.loc.cc`.
- **Cloudflare:** authoritative DNS for `synai.loc.cc` and the Worker/security/network services. The existing `synai-site-proxy` Worker reverse-proxies `synai.loc.cc` to the Vercel-hosted `1s.bot.cd`; it does not host the Next.js application.
- **Firebase project:** `syn-api-check-26`; it supplies the app's Firebase services, including Authentication, Firestore, App Check, and Firebase AI Logic where configured.
- Keep `synai.loc.cc` out of Vercel project Domains; it is the Cloudflare Worker hostname, not a second Vercel app domain.

Never change DNS, Worker code/routes, registrar settings, Firebase rules/auth/App Check, Vercel environment variables, secrets, or access permissions without an explicit owner task.

## 6. PostHog and Postman status boundaries

- PostHog MCP account/project access is not the same thing as PostHog SDK instrumentation in the website.
- PostHog project target: project `811920`, host `https://us.i.posthog.com`.
- The active design candidate must not be described as having PostHog website instrumentation unless the SDK change is actually present on that branch and safe events are observed in the target project.
- Do not merge or copy PR #22 / the wizard-generated PostHog branch into the current design candidate as-is. Its current report says event delivery was unconfirmed and it includes AI Observability instrumentation whose input/output content must be excluded before any adoption. Never capture prompts, completions, keys, URLs, headers, request bodies, or personal data.
- Postman workspace: `SYN — API Check`. Collection: `SYN API Check — Test Suite`. Environment values and Preview URLs can become stale; verify them against the exact deployment SHA before running tests. Do not interpret an old/placeholder base URL as a valid test result.
- A Postman MCP connection or a collection existing does not prove tests ran successfully.

## 7. Required execution sequence

For each task:

1. Confirm the repository, branch, current HEAD SHA, and relevant PR. If any differs from `docs/SYN-CURRENT-STATE.md`, verify and update the state document before editing.
2. Read this file, then only the directly relevant implementation, tests, and current decision/spec. Do not load the entire historical log by default.
3. Use the relevant Superpowers workflow and the project's existing tool/skill that matches the change.
4. Make the smallest change on the active GitHub branch. Never create a second unmanaged source copy or a separate repository clone. An IDE-managed workspace is allowed only when it is linked to this exact GitHub repository and branch.
5. Run the narrowest relevant tests, then required lint/type/build checks for the affected area.
6. Push/commit to the feature branch and use its exact Vercel Preview. Verify the real UI in Chrome at desktop and mobile sizes when UI changes are involved.
7. Record the commit SHA, PR, Preview, test evidence, blockers, and next step in the current Notion operating page.

## 8. Hard stops

- No production deploy, promotion, rollback, merge to `main`, or production branch/alias change without explicit approval.
- No DNS, registrar, Cloudflare Worker, Firebase security, Vercel secret, authentication, or billing changes without a task explicitly naming that change.
- No adding account/member registration until the owner opens that product phase.
- No deleting history, provider records, user data, resources, branches, or integrations as “cleanup” without proving ownership and scope.
- No secrets in code, GitHub, README, Notion, Postman shared variables, analytics properties, logs, or prompts.
- Never trust a status label alone. A green/READY state is not proof that the correct branch, environment, feature, or release was selected.
- If a required fact is missing, stop that task with a specific blocker. Do not infer an old fact from memory or another branch.

## 9. Supersession rule

This file and `docs/SYN-CURRENT-STATE.md` supersede all older README statements, plans, screenshots, agent notes, copied prompts, and Notion history that conflict with them. Old records may explain how the project reached its current state, but they are **historical only** and must never drive code, service, design, security, or deployment actions.

When the owner changes a decision, update these current files and the current Notion operating page in the same task. Do not append another contradictory “new decision” while leaving the old instruction active.
