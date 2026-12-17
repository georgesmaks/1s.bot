# 1s.bot Syn API check

A standalone API inspection console for public HTTP and HTTPS endpoints.

## Product
- Submit an endpoint and run a live GET diagnostic.
- Review HTTP status, round-trip time, content type, selected response headers, TLS usage, and response preview.
- Parse JSON responses and expose top-level object keys.
- Export the complete report as JSON.

## Project
- Firebase project: `syn-api-check-26`
- Firebase Hosting site: `syn-api-check-26`
- Intended hostname: `1s.bot.cd`

## Local development
```bash
npm install
npm run dev
```

## Checks
```bash
npm test
npm run build
```

## Deployment architecture
The application uses a server-side inspection endpoint at `/api/check`. Firebase Hosting static hosting does not execute this route on its own. A compatible Firebase backend (App Hosting or Hosting with Cloud Functions) must be configured before claiming arbitrary endpoint inspection works in production. Do not silently switch to browser-only fetch: CORS prevents reliable inspection of many public APIs.
