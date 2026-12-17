# Syn API check

An independent API inspection console for public HTTP and HTTPS endpoints.

## Product capabilities
- Run a live GET diagnostic against a public endpoint.
- Inspect HTTP status, response time, content type, selected response headers, and TLS usage.
- Parse JSON responses, validate JSON syntax, and expose top-level object keys.
- Review a bounded response preview and export a diagnostic report as JSON.
- Keep a recent history locally, with optional Firebase-backed anonymous history when Firebase services are configured.

## Firebase project
- Project: `syn-api-check-26`
- Hosting site: `syn-api-check-26`
- Plan at setup: Spark

## Local development
```bash
npm install
npm run dev
```

## Validation
```bash
npm test
npm run build
```

## Runtime architecture
The inspection engine uses a server-side Next.js route at `/api/check`. Static Firebase Hosting alone cannot execute this route. A compatible server runtime is needed to provide arbitrary public endpoint inspection. Do not replace it with browser-only fetch and present it as equivalent: browser CORS restrictions prevent reliable inspection of many endpoints.

## Optional Firebase history
Configure the Web SDK values in a local `.env.local` file. Never commit real environment files or API secrets. Firestore history also requires the database to be created and Anonymous Authentication to be enabled in the Firebase project, with `firestore.rules` deployed.
