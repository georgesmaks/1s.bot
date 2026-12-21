# SYN Agentic Assistant — Design Specification

**Date:** 2026-12-21  
**Status:** Implementation authorized by the user's request to continue the staged SYN roadmap.

## Goal

Make the existing global Ask Syn assistant genuinely page-aware and able to perform a small, auditable set of real read-only SYN diagnostics, while keeping the current Firebase AI Logic path and avoiding a new paid model gateway.

## Current evidence

- Ask Syn is mounted in the root layout and is visible on the home, API Inspector, Providers, and DNS pages.
- The current implementation passes only a route and page title to Gemini; it does not expose any application tools.
- Live Preview testing confirmed Ask Syn fails with "Firebase App Check is not configured for this domain." because NEXT_PUBLIC_RECAPTCHA_ENTERPRISE_SITE_KEY is configured only for Production in Vercel.
- The existing API Inspector successfully inspected the Preview's public /api/health endpoint (HTTP 200, measured 93 ms in the observed run).
- Firebase's current supported-model documentation lists gemini-3.8-flash as supported by Firebase AI Logic, supports function calling, and says billing is not required for this model.
- Firebase AI Logic function calling is a request/response loop: the model returns function calls, the app executes them, then supplies function responses for the final answer.

## Chosen approach

Keep Firebase AI Logic with GoogleAIBackend and gemini-3.8-flash. Add explicit function declarations and an allowlisted client-side dispatcher that calls only existing safe SYN read routes. Use a shared page-context provider so the global assistant receives a sanitized description of the active page and relevant non-secret diagnostic state.

This avoids adding the Vercel AI SDK or AI Gateway in this phase. AI Gateway can be evaluated later as an optional paid/centralized routing mode, only after pricing and usage controls are explicitly approved.

## Alternatives considered

1. **Firebase AI Logic + explicit function calling (chosen):** reuses the current Firebase integration, supports Gemini function calling, and retains the currently documented no-billing-required Gemini 3.8 Flash model.
2. **Vercel AI SDK + AI Gateway:** stronger server-side agent orchestration and centralized routing, but introduces a new SDK, additional architecture and possible usage charges.
3. **Plain chat with more prompt text:** lowest implementation effort, but still cannot inspect current SYN data or prove tool results; does not meet the request for a genuinely active assistant.

## User experience

- Ask Syn remains globally available on every route.
- Every route has a concise route-specific description.
- Dynamic pages can publish sanitized context: API Inspector URL and last result summary; selected provider and validation outcome; Playground provider/model and output summary; DNS page connection state without exposing private record contents.
- The assistant shows when a tool is being called and summarizes the tool's actual result.
- The assistant retains short in-session conversation history only; no persistent chat storage is introduced.
- If Firebase/App Check is not configured, the UI explains the exact configuration issue and never displays a fabricated answer.

## Initial tool set

All tools are read-only and use existing SYN endpoints:

| Tool | Inputs | Real execution path | Safety |
|---|---|---|---|
| inspect_public_endpoint | url | POST /api/check | Reuses DNS-pinned SSRF protections; public HTTP(S) only; GET-only inspection |
| list_supported_providers | none | GET /api/providers | Public provider metadata only; no credentials |
| check_syn_service_health | none | GET /api/health | Public health response only |

Tool declarations must not accept provider keys, DNSHE tokens, OAuth tokens, arbitrary HTTP methods, request headers, or request bodies. The dispatcher rejects unknown tool names and malformed arguments. The model never receives user API keys or private DNS record values as ambient context.

DNSHE tools are deliberately excluded from this first agent release until the DNS route verifies the Google identity provider server-side and the DNSHE token is configured. No DNS write, record mutation, DNSSEC, deployment, or account-management tools are included.

## Function-calling limits

- Maximum 3 tool calls per user turn.
- Maximum 2,048 characters for any tool argument string.
- Tool output is normalized and capped before it is sent back to Gemini.
- Tool failures are returned as explicit bounded failure results; they are not converted into success.
- No tool may claim an operation completed unless the corresponding SYN endpoint confirms it.
- Only the allowlisted tool registry may execute.

## Security and privacy

- Never pass API keys, passwords, OAuth credentials, Firebase ID tokens, DNSHE tokens, or secret environment variables into the model prompt, chat history, logs, or tool result.
- Do not persist chat history.
- Keep App Check required for Firebase AI Logic; do not disable it to make Preview appear to work.
- Preview Gemini verification requires a valid reCAPTCHA Enterprise site key for a registered Preview hostname. This cloud configuration is not silently weakened or bypassed.
- The initial tool set is strictly read-only.
- User- and provider-authored text is treated as untrusted data.

## Out of scope for this phase

- DNSHE live account integration and Google-provider authorization hardening.
- DNS record writes, DNSSEC, delegation mutation, and domain lifecycle actions.
- Vercel AI Gateway or any paid model route.
- WebMCP browser-agent tools.
- Persistent conversation memory, Firestore chat storage, or cross-device sync.
- Provider-key validation or model execution initiated autonomously by Ask Syn.

## Acceptance criteria

1. Ask Syn remains visible on all current application routes.
2. The assistant receives a meaningful route description on every route.
3. The four dynamic diagnostic pages publish sanitized context without secrets.
4. The model can request each of the three declared read-only tools and the app executes the actual existing SYN endpoint.
5. The assistant's final answer is based on the real tool response, not a guessed or fabricated result.
6. Unknown tool names, malformed arguments, over-limit calls, and failed HTTP responses are handled safely.
7. Conversation history remains in memory only and is bounded.
8. Tests prove the tool dispatcher and context sanitization behavior.
9. npm test, npm run lint, and npm run build pass.
10. Live Preview verification records the App Check configuration limitation separately from code correctness.
