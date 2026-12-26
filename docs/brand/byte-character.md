# Byte — Syn Personal Assistant Character

**Status:** Name and visual direction approved by product owner on 2026-12-24.  
**Product:** Syn  
**Character name:** Byte  
**Repository:** `georgesmaks/1s.bot`

## Role

Byte is the personal digital assistant character inside Syn. It gives the product a recognizable, warm-but-technical presence and reacts to meaningful user actions. Byte is not the Syn logo, not a general chatbot brand, and not a second assistant product.

## Approved creative direction

A small, original pixel-based digital entity that feels as though it emerged from a digital environment. The character should appear weightless and gently floating, with an asymmetric silhouette and a small number of deliberate pixel clusters. It uses Syn's Obsidian Black and vivid Terminal Emerald palette.

The reference supplied by the owner establishes only the broad idea of a floating pixel entity and expressive eyes. It is not a tracing, model sheet, or source asset. Do not reproduce its silhouette, head/body construction, facial proportions, pixel layout, glow, or exact blink motion.

## Design principles

1. **Distinct at tiny sizes:** recognizable silhouette at 24px, 32px, and 48px.
2. **Not a generic robot:** avoid familiar robot heads, antennae, square mechanical bodies, and copied mascot tropes.
3. **Pixel language with precision:** pixel geometry should look intentionally art-directed, not randomly fragmented.
4. **Lightweight:** SVG or a small hand-authored sprite sheet; no heavy character or 3D runtime.
5. **One identity system:** the same source geometry must power the homepage character, Ask Syn compact icon, and any other use.
6. **Syn remains the product brand:** retain the Syn wordmark separately; never replace it with Byte.

## Motion behavior

### Idle
- A very low-amplitude floating drift, with small position/rotation changes.
- No obvious constant bobbing loop.
- Use long, slightly varied idle intervals; the character should sometimes remain still.
- Eye behavior is non-periodic and sparse: a short blink, a glance, or a brief double blink, separated by variable pauses. Never make the blink cadence predictable.
- Keep the glow stable and restrained. Do not pulse the whole character continuously.

### Attention / listening
- The character subtly reorients toward the active input or Ask Syn surface.
- Eyes become attentive; no large movement or exaggerated reaction.

### Thinking / checking
- A few pixel elements briefly align, orbit, or travel toward the core.
- Use an intentional short sequence, not a spinner that runs forever.
- Stop the thinking behavior immediately when the operation completes or fails.

### Success
- One concise emerald signal travels through the character.
- Return to idle without a celebratory bounce or repeated sparkle.

### Error / unavailable
- Reduce glow and use a restrained non-green status cue in the surrounding UI (amber/red as appropriate).
- Do not make Byte look sad, broken, or alarming.

## Placement

- **Homepage:** one prominent but compact character moment near the Syn API Check hero. The input and primary check action remain dominant.
- **Ask Syn:** a smaller rendering of the exact same character asset; refine alignment and surrounding glass panel spacing.
- **Other pages:** only a static or near-static compact mark when it gives useful context. Do not repeat the mascot decoratively in every card or row.

## Accessibility and performance

- Honor `prefers-reduced-motion`: show a still character with no autonomous motion.
- Provide a stable accessible label, for example “Byte, Syn assistant”, when the character is interactive. Decorative instances must be hidden from assistive technology.
- No keyboard trap; a clickable Byte must have a visible focus style and open Ask Syn.
- Avoid layout shift; reserve exact dimensions.
- Avoid canvas/WebGL, oversized image sequences, or third-party animation packages unless measurable value is proven.
- Maintain high contrast against black without a large cyan/blue aura. Core emerald target: `#00E676` with vivid highlight variants where needed.

## Implementation acceptance criteria

- Byte is visibly distinct from the Syn wordmark.
- One original master asset drives all sizes and states.
- Floating and eye behavior does not look like a short repeating GIF.
- Idle/attention/thinking/success/error states are tied to actual app state, not decoration alone.
- Reduced-motion mode is static.
- Homepage and Ask Syn render correctly at desktop and mobile sizes.
- The API Check input remains the primary visual action.
- No unrelated pages, providers, API routes, Firebase schema, or user data behavior changes are included in the character task.
- Preview visual review is required before the character is accepted as production-ready.

## Naming rules

- Product: **Syn**.
- Assistant character: **Byte**.
- Do not use “Syn Byte”, “Syn Bytes”, or “Syn Sprite”.
- Do not rename the GitHub repository `georgesmaks/1s.bot`.


## Implementation snapshot — 2026-12-24

- Shared component: `src/components/ByteCompanion.tsx`.
- Motion helpers: `src/lib/byte-motion.ts`; timing/gesture test source: `src/lib/byte-motion.test.ts`.
- Implemented visual: asymmetrical floating pixel-wisp silhouette, single trailing pixel and a few detached fragments; no conventional robot limbs. Both eye and glint are animated as a unit.
- Homepage: one interactive Byte near the Syn API Check heading; activation opens the existing Ask Syn panel.
- Ask Syn: the launcher and panel header reuse the same Byte artwork; the assistant identity shown is Byte, not a separate assistant.
- Statuses: idle, attention, thinking, success, error; random single/double blink or glance intervals in idle/attention; reduced-motion rules disable autonomous movement.
- Current candidate commit: `54c09ea70b72129b60af456166a60de68b714a11` on PR #20. Preview: `https://syn-api-check-i8757okgm-syn-04c2.vercel.app` (READY). Homepage first-step detection triggers a single success pulse, then Byte resumes idle drift and randomized eye gestures. Desktop/mobile visual acceptance and unit-test execution remain pending. No Production deployment.
