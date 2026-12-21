"use client";
import { usePathname } from "next/navigation";
import { useEffect, useMemo, useRef, useState, type FormEvent } from "react";
import { streamSyn } from "@/lib/assistant";
type Message = { role: "user" | "assistant"; text: string };
function pageTitle(path: string) {
  if (path === "/") return "API Check";
  if (path.startsWith("/developers/api-inspector")) return "API Inspector";
  if (path.startsWith("/developers")) return "Developer Tools";
  if (path.startsWith("/providers")) return "Providers";
  if (path.startsWith("/playground")) return "AI Playground";
  if (path.startsWith("/status")) return "Service Status";
  if (path.startsWith("/docs")) return "Documentation";
  if (path.startsWith("/privacy")) return "Privacy & Security";
  if (path.startsWith("/faq")) return "FAQ";
  if (path.startsWith("/about")) return "About SYN";
  if (path.startsWith("/dns")) return "DNS Manager";
  return "SYN API Check";
}
export default function AskSyn() {
  const pathname = usePathname(); const title = useMemo(() => pageTitle(pathname), [pathname]);
  const [open, setOpen] = useState(false); const [question, setQuestion] = useState("");
  const [messages, setMessages] = useState<Message[]>([]); const [busy, setBusy] = useState(false); const [error, setError] = useState("");
  const end = useRef<HTMLDivElement>(null);
  useEffect(() => { if (open) end.current?.scrollIntoView({ behavior: "smooth", block: "end" }); }, [messages, open]);
  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault(); const q = question.trim(); if (!q || busy) return;
    setQuestion(""); setError(""); setMessages(m => [...m, { role: "user", text: q }, { role: "assistant", text: "" }]); setBusy(true);
    try {
      const answer = await streamSyn(q, { pathname, pageTitle: title }, [...messages, { role: "user", text: q }], text => setMessages(m => {
        const n = [...m]; const last = n[n.length - 1]; if (last?.role === "assistant") n[n.length - 1] = { ...last, text }; return n;
      }));
      setMessages(m => { const n = [...m]; const last = n[n.length - 1]; if (last?.role === "assistant") n[n.length - 1] = { ...last, text: answer }; return n; });
    } catch (err) {
      setError(err instanceof Error ? err.message : "Ask Syn is unavailable. Check Firebase AI Logic and App Check.");
      setMessages(m => m.filter((x, i) => !(i === m.length - 1 && x.role === "assistant" && !x.text)));
    } finally { setBusy(false); }
  }
  return <>
    <button className="ask-syn-launcher" onClick={() => setOpen(v => !v)} aria-expanded={open} aria-controls="ask-syn-panel"><span>✳</span> Ask Syn <i /></button>
    {open && <section className="ask-syn-panel" id="ask-syn-panel" aria-label="Ask Syn assistant">
      <header><b><span>S</span><div>Syn AI<small>Developer intelligence · {title}</small></div></b><button onClick={() => setOpen(false)} aria-label="Close">×</button></header>
      <div className="ask-syn-messages" aria-live="polite">
        {messages.length === 0 && <div className="ask-syn-welcome"><strong>What can I help you solve?</strong><p>Ask about this page, an API response, Firebase, DNS or MCP.</p>{["Explain this page", "Help debug an API error", "Review Firebase setup"].map(x => <button key={x} onClick={() => setQuestion(x)}>{x}</button>)}</div>}
        {messages.map((m, i) => <article key={i} className={m.role}><small>{m.role === "user" ? "You" : "SYN"}</small><p>{m.text || (busy && m.role === "assistant" ? "Thinking…" : "")}</p></article>)}<div ref={end} />
      </div>
      {error && <p className="ask-syn-error" role="alert">{error}</p>}
      <form onSubmit={submit}><textarea value={question} onChange={e => setQuestion(e.target.value)} placeholder="Ask Syn about this page…" rows={2} maxLength={4000} disabled={busy} /><button type="submit" disabled={busy || !question.trim()}>{busy ? "…" : "↑"}</button></form>
      <footer>AI responses can be wrong. Verify critical changes before applying them.</footer>
    </section>}
  </>;
}