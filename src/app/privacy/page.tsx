export const metadata = {
  title: "Privacy & Security | Syn",
  description: "How Syn handles API keys, provider checks, endpoint history and temporary provider suggestions.",
};

export default function PrivacyPage() {
  return (
    <main className="syn-shell">
      <section className="syn-main">
        <div className="syn-content">
          <div className="syn-eyebrow"><i /> PRIVACY & SECURITY <i /> DATA HANDLING</div>
          <div className="syn-hero">
            <div>
              <h1>Your keys.<br /><em>Your control.</em></h1>
              <p>How the current Syn implementation handles credentials, requests and saved diagnostic history.</p>
            </div>
          </div>
          <section className="syn-panel">
            <h2>API keys and access tokens</h2>
            <p>Keys are held in the active page session&apos;s memory so they can pass from the home checker to the full checker. They are not intentionally written to URLs, localStorage, sessionStorage, endpoint history or the shared provider directory. The first format-detection request sends the value to Syn for local pattern analysis. When you explicitly select Verify key or run a Playground request, the key is sent through the selected provider adapter for that operation.</p>
            <p>Clear the key when finished. A page reload or closing the tab clears the in-memory handoff. Never paste a key into Ask Syn, a screenshot or a public issue.</p>
          </section>
          <section className="syn-panel">
            <h2>Provider suggestions</h2>
            <p>Provider suggestions are temporary to the current page session. The public provider directory is read-only to visitors. Custom provider details are not intended to become shared records, and a custom suggestion does not gain live verification automatically.</p>
          </section>
          <section className="syn-panel">
            <h2>Endpoint history</h2>
            <p>When endpoint diagnostics are used, Syn may save a bounded summary of the checked URL, HTTP status, response time and result to the signed-in user&apos;s history. Do not include credentials or private query tokens in URLs submitted for inspection.</p>
          </section>
          <section className="syn-panel">
            <h2>Operational measurements</h2>
            <p>Syn may collect technical usage and performance measurements to improve reliability. This page describes the current technical behavior and is not a substitute for a formal legal privacy notice reviewed for the relevant jurisdiction.</p>
          </section>
          <section className="syn-panel">
            <h2>Credential response</h2>
            <p>If a key may have been exposed, revoke it in the provider account and create a replacement. Syn cannot revoke provider credentials on your behalf.</p>
          </section>
          <footer className="syn-footer"><span>SYN / PRIVACY</span><span>MINIMIZE SECRETS · LIMIT DATA</span></footer>
        </div>
      </section>
    </main>
  );
}
