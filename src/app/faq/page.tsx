import Link from "next/link";

export const metadata = {
  title: "FAQ | Syn",
  description: "Answers about Syn API Check, API keys, provider verification and temporary credentials.",
};

const rows = [
  ["Does provider detection prove that my API key works?", "No. The first step recognizes a key format and suggests a likely provider. It does not contact that provider. Continue to the full checker and select Verify key to test the credential against the provider's official API."],
  ["Does Syn store my API key?", "The key stays in the active page session's memory while you move from the first step to the full checker. Syn does not intentionally write it to URLs, browser storage, endpoint history or the shared provider directory. During verification, it is sent to the selected provider adapter. Clear it when finished and never paste it into Ask Syn."],
  ["Why can't Syn identify my key?", "Some providers use overlapping prefixes or formats that are not distinctive. Syn avoids guessing when confidence is low. Continue to the full checker and select the provider yourself."],
  ["Can I add a provider that is not listed?", "You can add a provider suggestion for the current page session. It is not published to Syn's shared directory. Live verification and Playground remain unavailable until Syn has a reviewed adapter for that provider."],
  ["Can Syn show my models and account balance?", "After successful verification, Syn can show the model information returned by the selected provider. Balance and usage data are provider-specific and are not available through every API, so Syn does not invent or infer them."],
  ["Does a successful API check prove my entire integration works?", "No. It proves only the request that was actually made. A models-list response does not prove that every endpoint, permission, quota, model feature or business workflow is available."],
  ["Does the MCP area connect to a live server?", "Not yet. The current MCP area explains transports and authentication. It does not establish a live session, perform a handshake, list tools or complete OAuth."],
  ["Is Syn affiliated with an API provider?", "No. Syn is an independent utility. Provider accounts, prices, rate limits and API terms remain controlled by each provider."],
];

export default function FaqPage() {
  return (
    <main className="syn-shell">
      <section className="syn-main">
        <div className="syn-content">
          <div className="syn-eyebrow"><i /> FAQ <i /> COMMON QUESTIONS</div>
          <div className="syn-hero">
            <div>
              <h1>Clear answers.<br /><em>No hidden claims.</em></h1>
              <p>What Syn API Check can identify, what it actually verifies and how it handles credentials.</p>
            </div>
          </div>
          {rows.map(([question, answer]) => (
            <section className="syn-panel" key={question}>
              <h2>{question}</h2>
              <p>{answer}</p>
            </section>
          ))}
          <section className="syn-panel">
            <p>Need more detail? Read the <Link href="/docs">documentation</Link>, <Link href="/about">about Syn</Link> or <Link href="/privacy">privacy notes</Link>.</p>
          </section>
          <footer className="syn-footer"><span>SYN / FAQ</span><span>HONEST CAPABILITY BOUNDARIES</span></footer>
        </div>
      </section>
    </main>
  );
}
