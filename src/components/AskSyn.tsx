"use client";
import { useEffect, useRef, useState, type FormEvent } from "react";
import { streamSyn } from "@/lib/assistant";
import type { AssistantUpdate } from "@/lib/assistant-runtime";
import { useAssistantPageContext } from "@/lib/assistant-context";

type Message = { role: "user" | "assistant"; text: string };

export default function AskSyn() {
  const context = useAssistantPageContext();
  const [open, setOpen] = useState(false);
  const [question, setQuestion] = useState("");
  const [messages, setMessages] = useState<Message[]>([]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const end = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (open) end.current?.scrollIntoView({ behavior: "smooth", block: "end" });
  }, [messages, open]);

  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const q = question.trim();
    if (!q || busy) return;
    setQuestion("");
    setError("");
    setMessages((current) => [...current, { role: "user", text: q }, { role: "assistant", text: "" }]);
    setBusy(true);
    try {
      const answer = await streamSyn(
        q,
        context,
        messages,
        (update: AssistantUpdate) => {
          if (update.type === "text") {
            setMessages((current) => {
              const next = [...current];
              const last = next[next.length - 1];
              if (last?.role === "assistant") next[next.length - 1] = { ...last, text: update.text };
              return next;
            });
          } else if (update.type === "error") {
            setError(update.message);
          }
        },
      );
      setMessages((current) => {
        const next = [...current];
        const last = next[next.length - 1];
        if (last?.role === "assistant") next[next.length - 1] = { ...last, text: answer };
        return next;
      });
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Ask Syn is unavailable. Check Firebase AI Logic and App Check.");
      setMessages((current) => current.filter((item, index) => !(index === current.length - 1 && item.role === "assistant" && !item.text)));
    } finally {
      setBusy(false);
    }
  }

  return <>
    <button className="ask-syn-launcher" onClick={() => setOpen((value) => !value)} aria-expanded={open} aria-controls="ask-syn-panel"><span>✳</span> Ask Syn <i /></button>
    {open && <section className="ask-syn-panel" id="ask-syn-panel" aria-label="Ask Syn assistant">
      <header><b><span>S</span><div>Syn AI<small>Developer intelligence · {context.title}</small></div></b><button onClick={() => setOpen(false)} aria-label="Close">×</button></header>
      <div className="ask-syn-messages" aria-live="polite">
        {messages.length === 0 && <div className="ask-syn-welcome"><strong>What can I help you solve?</strong><p>{context.summary}</p>{["Explain this page", "Help debug an API error", "Review Firebase setup"].map((prompt) => <button key={prompt} onClick={() => setQuestion(prompt)}>{prompt}</button>)}</div>}
        {messages.map((message, index) => <article key={index} className={message.role}><small>{message.role === "user" ? "You" : "SYN"}</small><p>{message.text || (busy && message.role === "assistant" ? "Thinking…" : "")}</p></article>)}<div ref={end} />
      </div>
      {error && <p className="ask-syn-error" role="alert">{error}</p>}
      <form onSubmit={submit}><textarea value={question} onChange={(event) => setQuestion(event.target.value)} placeholder={"Ask Syn about " + context.title + "…"} rows={2} maxLength={4000} disabled={busy} /><button type="submit" disabled={busy || !question.trim()}>{busy ? "…" : "↑"}</button></form>
      <footer>AI responses can be wrong. Verify critical changes before applying them.</footer>
    </section>}
  </>;
}
