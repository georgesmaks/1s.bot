import Link from "next/link";

export const metadata = {
  title: "Syn Documentation",
  description: "How to identify an API key, verify provider access and use the Syn Playground.",
};

export default function DocsPage() {
  return (
    <main className="syn-shell">
      <section className="syn-main">
        <div className="syn-content">
          <div className="syn-eyebrow"><i /> DOCUMENTATION <i /> GETTING STARTED</div>
          <div className="syn-hero">
            <div>
              <h1>One first step.<br /><em>Full clarity after.</em></h1>
              <p>Start with a key or token, review the provider match and continue only when you want a live verification.</p>
            </div>
          </div>
          <section className="syn-panel">
            <h2>1. Run the first API Check</h2>
            <ol>
              <li>Open the <Link href="/">Syn API Check</Link> home page.</li>
              <li>Paste one API key or access token into the password field.</li>
              <li>Select Check key. Syn analyzes the format and shows a likely provider only when the signature is distinctive.</li>
            </ol>
            <p>This first step is a format analysis. It does not send the key to an upstream provider and does not verify whether the credential is active.</p>
          </section>
          <section className="syn-panel">
            <h2>2. Continue to the full checker</h2>
            <ol>
              <li>Select Continue to full check.</li>
              <li>Confirm the suggested provider or choose one manually.</li>
              <li>Select Verify key to send a bounded request to that provider&apos;s official API.</li>
              <li>Review the actual HTTP result and any model list returned for the credential.</li>
            </ol>
            <p>Overlapping key formats are deliberately left unidentified. Syn prefers a manual provider choice over a confident-looking guess.</p>
          </section>
          <section className="syn-panel">
            <h2>3. Explore models and Playground</h2>
            <ol>
              <li>After a successful verification, choose a model from the returned model list.</li>
              <li>Open Playground and enter a test prompt.</li>
              <li>Run the request and inspect the response from the selected provider.</li>
            </ol>
            <p>Model availability, quotas, pricing and balance are controlled by the provider. Syn only displays values the provider actually returns. Balance information is not supported by every provider.</p>
          </section>
          <section className="syn-panel">
            <h2>4. Custom provider suggestions</h2>
            <p>A custom provider can be added temporarily to the current page to help organize a manual selection. The suggestion is not published to Syn&apos;s shared catalog. Live verification and Playground are disabled until a reviewed adapter exists.</p>
          </section>
          <section className="syn-panel">
            <h2>5. Credential safety</h2>
            <p>The key is kept in page memory so it can pass from the home page to the full checker. It is not placed in a URL, browser storage or shared provider catalog. It is sent to the selected adapter only when you request verification or a Playground call. Never paste keys into Ask Syn, screenshots or public issue reports. Clear the key when finished.</p>
          </section>
          <section className="syn-panel">
            <h2>6. MCP capability</h2>
            <p>The current MCP section is documentation. It does not yet connect to a remote server, perform initialization or handshake, enumerate tools/resources or complete OAuth.</p>
          </section>
          <footer className="syn-footer"><span>SYN / DOCS</span><span>VERIFY THE RESULT, NOT THE LABEL</span></footer>
        </div>
      </section>
    </main>
  );
}
