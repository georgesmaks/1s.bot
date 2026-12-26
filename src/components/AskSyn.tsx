"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import { firebaseApp } from "@/lib/firebase";
import { streamSyn } from "@/lib/assistant";
import type { AssistantUpdate } from "@/lib/assistant-runtime";
import { useAssistantPageContext } from "@/lib/assistant-context";
import { applyAssistantUpdate, type AskSynMessage } from "@/lib/assistant-ui";
import ByteCompanion from "@/components/ByteCompanion";

export default function AskSyn() {
  const context = useAssistantPageContext();
  const [open, setOpen] = useState(false);
  const [question, setQuestion] = useState("");
  const [messages, setMessages] = useState<AskSynMessage[]>([]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const busyRef = useRef(false);
  const end = useRef<HTMLDivElement>(null);
  const assistantConfigured = Boolean(firebaseApp && process.env.NEXT_PUBLIC_RECAPTCHA_ENTERPRISE_SITE_KEY);

  useEffect(() => {
    if (open) end.current?.scrollIntoView({ behavior: "smooth", block: "end" });
  }, [messages, open]);

  useEffect(() => {
    const openFromByte = () => setOpen(true);
    window.addEventListener("syn:open-assistant", openFromByte);
    return () => window.removeEventListener("syn:open-assistant", openFromByte);
  }, []);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const value = question.trim();
    if (!value || busyRef.current) return;

    busyRef.current = true;
    setQuestion("");
    setError("");
    setMessages((current) => [...current, { role: "user", text: value }, { role: "assistant", text: "" }]);
    setBusy(true);

    try {
      const answer = await streamSyn(value, context, messages, (update: AssistantUpdate) => {
        if (update.type === "error") {
          setError(update.message);
          return;
        }
        setMessages((current) => applyAssistantUpdate(current, update));
      });

      setMessages((current) => {
        const next = [...current];
        const last = next[next.length - 1];
        if (last?.role === "assistant") next[next.length - 1] = { ...last, text: answer };
        return next;
      });
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Ask Syn is unavailable. Check Firebase AI Logic and App Check.");
      setMessages((current) => current.filter((item, index) => !(
        index === current.length - 1 && item.role === "assistant" && !item.text && !item.toolEvents?.length
      )));
    } finally {
      busyRef.current = false;
      setBusy(false);
    }
  }

  return <>
    <button
      className="ask-syn-launcher"
      onClick={() => setOpen((value) => !value)}
      aria-expanded={open}
      aria-controls="ask-syn-panel"
      aria-label={assistantConfigured ? "Ask Syn; Firebase configuration detected" : "Ask Syn; Firebase App Check setup required"}
    >
      <span className="ask-syn-launcher-byte"><ByteCompanion size="compact" mode={busy ? "thinking" : "idle"} /></span> Ask Syn <i data-ready={assistantConfigured ? "true" : "false"} />
    </button>
    {open && <section className="ask-syn-panel" id="ask-syn-panel" aria-label="Ask Syn assistant">
      <header>
        <b><span className="ask-syn-byte-icon"><ByteCompanion size="compact" mode={busy ? "thinking" : "attention"} /></span><div>Byte<small>Personal assistant · {context.title}</small></div></b>
        <button onClick={() => setOpen(false)} aria-label="Close">×</button>
      </header>
      <div className="ask-syn-messages" aria-live="polite">
        {messages.length === 0 && <div className="ask-syn-welcome">
          <strong>What can I help you solve?</strong>
          <p>{context.summary}</p>
          {!assistantConfigured && <p className="ask-syn-config-warning" role="status">Gemini is not configured in this environment. Add a reCAPTCHA Enterprise site key for this hostname in Firebase App Check and Vercel Preview variables. App Check remains enabled.</p>}
          {["Explain this page", "Help debug an API error", "Review Firebase setup"].map((prompt) => <button key={prompt} onClick={() => setQuestion(prompt)}>{prompt}</button>)}
        </div>}
        {messages.map((message, index) => <article key={index} className={message.role}>
          <small>{message.role === "user" ? "You" : "BYTE"}</small>
          {message.toolEvents?.length ? <div className="ask-syn-tool-events" aria-label="SYN tool activity">
            {message.toolEvents.map((tool, toolIndex) => <div className={"ask-syn-tool " + tool.status} key={tool.name + "-" + toolIndex}>
              <span aria-hidden="true">{tool.status === "running" ? "…" : tool.status === "success" ? "✓" : tool.status === "warning" ? "!" : "×"}</span>
              <div><strong>{tool.label}</strong>{tool.detail && <small>{tool.detail}</small>}</div>
            </div>)}
          </div> : null}
          <p>{message.text || (busy && message.role === "assistant" ? "Thinking…" : "")}</p>
        </article>)}
        <div ref={end} />
      </div>
      {error && <p className="ask-syn-error" role="alert">{error}</p>}
      <form onSubmit={submit}>
        <textarea value={question} onChange={(event) => setQuestion(event.target.value)} placeholder={"Ask Syn about " + context.title + "…"} rows={2} maxLength={4000} disabled={busy} />
        <button type="submit" disabled={busy || !question.trim()} aria-label="Send message">{busy ? "…" : "↑"}</button>
      </form>
      <footer>{assistantConfigured ? "Firebase App Check site key detected · Read-only tools only" : "Preview requires Firebase App Check configuration"} · AI responses can be wrong.</footer>
    </section>}
  </>;
}
