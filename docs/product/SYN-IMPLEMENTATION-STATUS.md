# SYN implementation status

Updated: 2026-12-23

## Working branch

- Repository: `georgesmaks/1s.bot`
- Branch: `feat/syn-dark-workspace-redesign`
- Source commit verified in the latest preview: `b42698e4ce976e4a21b3cf86b214dfc86e244a13`
- Branch is 27 commits ahead of `main`; no merge or production promotion has been performed.
- Latest preview: https://syn-api-check-ks9nv1vj2-syn-04c2.vercel.app
- Stable branch alias: https://syn-api-check-git-feat-syn-dark-workspace-redesign-syn-04c2.vercel.app
- Preview deployment: READY, target `preview`, commit `b42698e`.

## Implemented

- Dark design foundation with semantic tokens, local system font stacks, visible keyboard focus and reduced-motion handling.
- Removed continuous decorative motion and external Google Fonts requests.
- Replaced misleading `ENGINE ONLINE`, `LIVE`, and encrypted-session copy with accurate on-demand inspection wording.
- Improved mobile layout and clarified navigation actions.
- Added bounded request-body parsing (4 KiB), strict Zod request validation, and 413 handling.
- Distinguished invalid input from unexpected internal failures in the inspection API.
- Extended IPv4 and IPv6 special-purpose, multicast, site-local, mapped, NAT64, discard-only and deprecated tunnel address blocking.
- Removed query strings, fragments and embedded credentials from newly saved and loaded history URLs.
- Added regression tests for URL-history sanitization, IPv4/IPv6 special-purpose destinations and redirect target validation.
- Revalidates the full URL policy for every redirect, including local/internal hostnames, credentials and schemes.
- Makes DNS resolution obey the existing 12-second inspection timeout instead of waiting indefinitely.
- Removed the existing PostCSS ESLint warning.
- Added a stricter Firestore create rule: required fields, allowed-field list, type/range validation, timestamp requirement and URL query/fragment rejection. This rules file is not yet deployed to Firebase.

## Verification

Executed against a fresh checkout on the connected Linux test machine:

- `npm test`: 10 tests passed.
- `npm run lint`: passed with zero ESLint warnings.
- `npm run build`: passed, including TypeScript checks.
- Browser-tested the Vercel preview using Webcmd:
  - Page returns HTTP 200 and renders the inspector.
  - Real request to `https://example.com` returned HTTP 200.
  - Request body over the configured cap returns HTTP 413.
  - Malformed JSON and private IPv4/IPv6 targets return HTTP 400.
  - Additional tests blocked `192.0.2.1`, `100::1`, `5f00::1`, and `metadata.google.internal`.
  - Overview, response headers and response-body tabs render.
  - Responsive checks at 320, 375, 390 and 768 px show no horizontal overflow.
  - Keyboard focus is visible.
  - No Google Fonts network requests are made.
  - History selection loads a sanitized URL without query parameters.
- A test through an external redirect service to a private target was inconclusive because that service returned HTTP 403 before the application could validate the redirect itself.

## Remaining before production

1. Add a separately reviewed rate-limit rule for production before production release. The current active WAF rule is intentionally preview-only. Vercel rate-limit counters are regional, so this is not a globally exact quota.
2. Review existing Firestore history records: older records may still contain query parameters saved before the new sanitizer. Reads now sanitize what the app displays, but existing database values have not been migrated or deleted.
3. Complete broader SSRF regression testing against the current IANA special-purpose address registries and DNS rebinding.
4. Wire Firebase App Check into the client and verify the registered site-key domains before enabling enforcement. The Vercel environment contains reCAPTCHA Enterprise site-key variables, but the application currently does not initialize App Check.
5. Validate the revised Firestore rules with the Firebase Rules Emulator, then deploy them through the authorized Firebase project workflow. The repository rules file is updated but has not been deployed.
6. Validate cloud-history behavior with the configured Firebase environment and deployed Firestore rules.
7. Run a broader browser accessibility audit and performance measurements on the deployed preview.

## Preview rate limiting

- Vercel team plan verified as Hobby.
- Project Firewall had no custom configuration before this change.
- Added one active custom WAF rule scoped to the stable preview branch hostname only:
  - Host: `syn-api-check-git-feat-syn-dark-workspace-redesign-syn-04c2.vercel.app`
  - Path: `/api/check`
  - Method: `POST`
  - Key: source IP
  - Fixed window: 30 requests / 60 seconds
  - Exceeded response: HTTP 429
- Verified with 32 sequential requests from one test client: 30 returned HTTP 200 and 2 returned HTTP 429.
- The production hostnames are not matched by this rule. No production firewall policy was changed.
- The Vercel Firewall API rejected the unsupported `ip_address` key on the Hobby plan; the rule was successfully created using the supported `ip` key instead.
- Vercel's per-region counters can allow a client to exceed the configured threshold when requests are distributed across regions; this is edge abuse protection, not a globally exact application quota.

## Change boundaries

No merge to `main`, production deployment promotion, DNS changes, environment-variable changes, Firebase configuration changes, or PostHog instrumentation were performed.
