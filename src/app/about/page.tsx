import Link from "next/link";

export const metadata = {
  title: "About Syn",
  description: "What Syn API Check does, how credential checks work and what its results mean.",
};

export default function AboutPage() {
  return (
    <main className="syn-shell">
      <section className="syn-main">
        <div className="syn-content">
          <div className="syn-eyebrow"><i /> ABOUT SYN <i /> PURPOSE & SCOPE</div>
          <div className="syn-hero">
            <div>
              <h1>One clear signal.<br /><em>Better API decisions.</em></h1>
              <p>Syn is a free, independent developer utility. Its main tool, Syn API Check, helps identify API credentials, verify supported provider access and move from a quick first check into a deeper workspace.</p>
            </div>
          </div>
          <section className="syn-panel">
            <h2>How Syn API Check works</h2>
            <ol>
              <li>Paste an API key or access token into the first-step checker.</li>
              <li>Syn analyzes recognizable key formats and suggests a provider when the match is reliable.</li>
              <li>Continue to the full checker, confirm the provider and explicitly verify access against its official API.</li>
              <li>When the provider returns a model list, explore those models and run a controlled Playground request.</li>
            </ol>
            <p>A format match is not proof that a key is valid, active, funded or permitted to use every model. Only a successful live provider response can confirm the specific operation that was tested.</p>
          </section>
          <section className="syn-panel">
            <h2>What Syn does not claim</h2>
            <ul>
              <li>It does not guarantee API availability beyond the exact check performed.</li>
              <li>It does not promise access to every model, capability, quota or account balance.</li>
              <li>It does not claim to measure a provider&apos;s global uptime.</li>
              <li>The MCP area is guidance only until live session, handshake and tool-discovery support is available.</li>
            </ul>
          </section>
          <section className="syn-panel">
            <h2>Independent by design</h2>
            <p>Syn is not an API provider or model gateway. It is a free, independent utility for inspecting credentials and understanding provider responses. Any usage charges, quotas or account requirements remain with the selected provider.</p>
          </section>
          <section className="syn-panel">
            <h2>Credential handling</h2>
            <p>Keys are held in the active page session&apos;s memory so the full checker can receive the key after you continue. They are not written to URLs, browser storage, endpoint history or the shared provider directory. During verification, Syn sends the key only to the adapter for the provider you selected. Clear the key when finished and never paste it into Ask Syn.</p>
            <p>Read the <Link href="/privacy">privacy and security notes</Link> and the <Link href="/docs">documentation</Link>.</p>
          </section>
          <footer className="syn-footer"><span>SYN / ABOUT</span><span>MEASURED CLAIMS · CLEAR LIMITS</span></footer>
        </div>
      </section>
    </main>
  );
}
