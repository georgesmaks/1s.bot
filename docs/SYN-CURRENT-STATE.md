# SYN — Current Project State

**Snapshot date:** 2026-12-24  
**Repository:** `georgesmaks/1s.bot`  
**Product:** Syn  
**Flagship tool:** Syn API Check  
**Status:** Design and foundation work in progress; no approval to change Production.

## Trusted code and release state

- Last known approved production code baseline before the accidental deployment: branch `feature/syn-agentic-assistant-v2`, commit `385cb93a799a9c185fbc48757f5761587984a0e6`.
- Active visual candidate: PR #20, branch `feature/homepage-api-check-first-fold`, base `feature/syn-agentic-assistant-v2`.
- Candidate HEAD at the latest verified documentation/design snapshot: `4850a2781e50ff7a4d4f09a47d4fe5b74c52a7f4` (brand signal mark and duplicate status label corrected).
- Latest candidate Vercel Preview: `https://syn-api-check-8xvndy818-syn-04c2.vercel.app`, deployment `dpl_ADDKnZzCWjd2PVRBynRGi1fwiuBj`, state READY, Vercel check success.
- PR #20 is still Draft. The design is not complete or production-approved.
- The latest candidate Preview returned HTTP 200 from the homepage, `/api/health`, and `/api/providers`; no API-key validation or live provider billing test was performed.
- The candidate has the approved black/terminal-green palette in the final CSS identity layer: Obsidian `#020503`, Terminal Emerald `#00E676`. The homepage API Check field is the first product interaction.

## Production incident — do not use as a baseline

- Vercel Production was accidentally deployed from `main` at `3aa4f4d84a148fa98cdaa5a636d3da644957f7bc`, commit message `Merge pull request #18 from georgesmaks/posthog/wizard-01a2a3e6f6b4`.
- Deployment ID: `dpl_8TciNm21zntghm4W8damy7DJdtfT`.
- Vercel assigned the production aliases `1s.bot.cd`, `syn-api-check.vercel.app`, and related project aliases to that accidental deployment.
- The deployment reports READY, but the owner explicitly said this was the wrong release. READY is a build/deployment state, not release approval.
- Do not use `main` as the product source, push to it, or run Production deployment/rollback/promotion actions. Do not change the live domain aliases. The owner must explicitly approve any Production correction.

## Product design and UX

- Syn remains the independent product brand; API Check is the flagship tool.
- Homepage: one simple API key/token entry and smart first-step provider detection, visible immediately on desktop and iPhone.
- The first step is format/provider detection only; it must not claim that a key is valid. A continuation action leads to the complete checker, provider/model discovery, validation, and Playground.
- Preserve existing product routes and capabilities. Avoid duplicated actions, vendor name-dropping, unsupported claims, and unneeded marketing sections.
- Visual identity: near-black Obsidian `#020503`, Terminal Emerald `#00E676`, charcoal layers, restrained emerald accents, clear neutral text. No blue/navy brand palette.
- Motion: subtle, useful, fast, and accessible. Respect `prefers-reduced-motion`; avoid heavy or continuous animation.
- No user/member registration phase yet.

## Service ownership — internal map

| Service | Responsibility |
|---|---|
| GitHub | sole source of code, branches, PRs and version history |
| Vercel | hosts the primary Next.js application at `1s.bot.cd` |
| DNSHE | domain registrar/service for `1s.bot.cd`; not the DNS-checking product |
| Yunamo | registrar for `synai.loc.cc` |
| Cloudflare | authoritative DNS for `synai.loc.cc`; existing Worker `synai-site-proxy` reverse-proxies the hostname to `1s.bot.cd`; it does not host the Next.js app |
| Firebase | project `syn-api-check-26`; Authentication, Firestore, App Check and Firebase AI Logic as configured |
| Postman | workspace `SYN — API Check`; collection `SYN API Check — Test Suite`; used for API test definitions and runs |
| PostHog | analytics project `811920`, host `https://us.posthog.com`; its MCP connection does not prove website SDK instrumentation |

## Application behavior confirmed from the active candidate

- `/api/providers` GET returns safe provider metadata. POST handles bounded/rate-limited detect, validate, and playground actions.
- Provider IDs present in the current adapter source: OpenAI, Gemini, Anthropic, Groq, Mistral, xAI, OpenRouter, and Cloudflare Workers AI. Detection may be ambiguous; manual provider selection must remain possible.
- Custom provider suggestions are session-only. Firestore `providerCatalog` read/write is denied by the candidate rules; do not re-enable public client writes.
- API credentials are temporary session data, never written to Firestore history or provider catalog.
- Check history is stored only in user-scoped Firestore paths with metadata allowed by `firestore.rules`; never store keys or prompts.
- `/api/check` is POST-only and inspects public HTTP/HTTPS endpoints with bounded input and SSRF protections.
- `/api/status` measures the Syn service itself. Do not claim health of external vendors without a real Syn-owned probe and evidence.

## PostHog adoption gate

- The candidate branch described above does not yet contain an approved, verified PostHog SDK implementation.
- PR #22 is a separate open PostHog proposal. Its report stated event delivery was unconfirmed and the diff includes AI Observability input/output content handling. Do not merge or copy it as-is.
- Before any SDK adoption, remove prompt/completion text and all keys, URLs, headers, bodies, and personal data from event properties; then verify safe event receipt in project 811920.

## Working method

1. Read `AGENTS.md` before any task.
2. Verify live GitHub HEAD/PR and Vercel Preview for the exact branch; do not rely on this snapshot alone when newer commits exist.
3. Work only on the active feature/PR branch. No unreviewed source copies or parallel local clones.
4. Use the relevant Superpowers skill and current Context7/vendor documentation for changed APIs.
5. Run focused tests plus lint/type/build as affected; verify the exact Preview in Chrome. UI work requires desktop and mobile evidence.
6. Record task ID, commit SHA, PR, Preview, test result, and blocker in the Notion operating page.
7. Production, DNS, Worker, Firebase security, credentials, and billing require explicit owner approval.

## Superseded information

Any older project note, README fragment, branch snapshot, prompt, screenshot, or model memory that contradicts this file or the root `AGENTS.md` is historical only. Do not act on it. Update these current files when a decision changes; never leave conflicting active instructions.

## Latest visual and palette correction

- Commit `830eeb5e266f96154c7e8b079613550429f3c50d` removed legacy blue palette values and blue-related CSS variables; the stylesheet scan found no remaining blue-hue hex values or `--blue/--cobalt/--ice/--violet/--ai-orchid` variables.
- Commit `f9a210212fe510c7ecd5d0faa2fc89cec9bc1144` changed the brand mark to an abstract signal glyph with no numeral/letter interpretation.
- Commit `4850a2781e50ff7a4d4f09a47d4fe5b74c52a7f4` replaced the repeated service label with a distinct live-result label.
- The latest browser visual check was made before the last mark/label commits. The Windows Chrome device then went offline; visual re-check of the exact latest Preview remains pending. The previous screenshot confirmed the black/terminal-green palette and homepage API Check in the first viewport.
- No Production, DNS, Cloudflare Worker, Firebase Rules, or secrets were modified.


## Byte — approved assistant identity (2026-12-24)

- Assistant name: **Byte** (one word only). The product brand remains **Syn**.
- Byte is a distinct personal digital assistant character inside Syn, not the Syn logo.
- Approved direction: small original pixel-based floating digital entity; asymmetric and recognizable silhouette; vivid Terminal Emerald light on Obsidian Black; subtle, intelligent, non-repetitive eye behavior.
- Motion states: idle/floating, attention/listening, thinking, successful result, and unavailable/error. Use rare irregular blinks/glances rather than a fixed visibly looping blink.
- Use a clear companion presence on the homepage and a compact variant near Ask Syn. Avoid duplicating it on every tool page. Keep the main API Check action visually dominant.
- Do not copy the reference character's actual geometry or animation. Create Syn-owned artwork and document the asset/state behavior.
- Preserve a separate Syn wordmark. Byte never replaces the product logo.
- Byte's first implementation candidate is on PR #20, branch `feature/homepage-api-check-first-fold`, latest code commit `54c09ea70b72129b60af456166a60de68b714a11` (the most recent branch HEAD after this snapshot may include documentation-only commits).
- Latest Vercel Preview: `https://syn-api-check-i8757okgm-syn-04c2.vercel.app`, deployment `dpl_DG815c9GzayDF78tcwUJSNLHVCLq`, state READY, built from the code commit above.
- One reusable `ByteCompanion` SVG pixel-wisp component drives the homepage hero and Ask Syn launcher/header. The silhouette is asymmetrical and floating, with no conventional robot limbs; the eyes/glints animate as one unit. Clicking Byte on the homepage opens Ask Syn via `syn:open-assistant`. Idle gestures use randomized delays and varied single/double blinks or glances; attention and thinking map to application state; the provider-format detection result triggers one brief success pulse before returning to idle floating.
- The temporary homepage 1/S monogram and the old Ask Syn star/S identity are removed. The Syn wordmark remains separate.
- Unit tests for randomized idle timing/gesture selection are in `src/lib/byte-motion.test.ts`; they have not been executed. Vercel READY confirms the Next.js build/deployment only, not Vitest.
- API smoke results on the latest Preview: `GET /api/health` 200 and `GET /api/providers` 200 (8 public provider records). Homepage HTML includes Byte's asymmetric pixel silhouette and eye units, retains the separate Syn wordmark, and contains no retired 1/S mark. Homepage SSR includes Byte and does not contain the retired 1/S mark.
- Visual review in Chrome (desktop/mobile), clicking Byte to open Ask Syn, eye timing, and reduced-motion behavior remain pending because the paired Windows device was offline. PR #20 remains Draft; no Production deployment was performed.
