"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import {
  Activity, ArrowRight, ArrowUpRight, CheckCircle2, ClipboardPaste, Code2,
  Globe2, LoaderCircle, ShieldCheck, Sparkles, XCircle, Zap
} from "lucide-react";
import {
  AnimatePresence,
  LazyMotion,
  MotionConfig,
  domAnimation,
  m,
} from "motion/react";
import type { ApiCheckResult } from "@/lib/inspect";
import { classifyLandingTarget } from "@/lib/landing-intent";

export default function Home() {
  const router = useRouter();
  const [value, setValue] = useState("");
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState<ApiCheckResult | null>(null);
  const [error, setError] = useState("");
  const kind = classifyLandingTarget(value);

  async function paste() {
    setError("");
    try {
      if (!navigator.clipboard?.readText) {
        throw new Error("Clipboard access is unavailable. Paste with Ctrl+V instead.");
      }
      const text = await navigator.clipboard.readText();
      if (!text.trim()) throw new Error("The clipboard is empty.");
      setValue(text.trim().slice(0, 2048));
      setResult(null);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Could not read the clipboard. Paste with Ctrl+V instead.");
    }
  }

  async function runCheck() {
    setBusy(true);
    setError("");
    setResult(null);
    try {
      const response = await fetch("/api/check", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ url: value.trim() }),
        cache: "no-store",
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "The endpoint check failed.");
      setResult(data as ApiCheckResult);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "The endpoint could not be checked.");
    } finally {
      setBusy(false);
    }
  }

  function continueToTool() {
    if (kind === "endpoint") {
      void runCheck();
      return;
    }
    if (kind === "provider") {
      const match = value.trim().toLowerCase();
      const provider = /grok|xai/.test(match) ? "xai"
        : /cloudflare|workers ai/.test(match) ? "cloudflare"
        : /openrouter/.test(match) ? "openrouter"
        : /groq/.test(match) ? "groq"
        : /gemini/.test(match) ? "gemini"
        : /anthropic|claude/.test(match) ? "anthropic"
        : /mistral/.test(match) ? "mistral" : "openai";
      router.push("/providers?provider=" + provider);
      return;
    }
    if (kind === "model") {
      router.push("/playground?model=" + encodeURIComponent(value.trim()));
      return;
    }
    if (kind === "mcp") {
      router.push("/providers?tab=mcp#mcp");
      return;
    }
    setError("Enter a public HTTP/HTTPS endpoint, a supported provider, a model name, or an MCP server URL.");
  }

  const intentText = kind === "endpoint" ? "Public endpoint detected"
    : kind === "provider" ? "Provider detected"
    : kind === "model" ? "Model identifier detected"
    : kind === "mcp" ? "MCP target detected"
    : "Enter a URL, provider, model or MCP target";
  const actionText = kind === "provider" || kind === "model" || kind === "mcp" ? "Continue" : "Check endpoint";

  return (
    <MotionConfig reducedMotion="user" transition={{ duration: 0.18, ease: [0.22, 1, 0.36, 1] }}>
      <LazyMotion features={domAnimation}>
        <main className="syn-landing syn-landing-home">
          <section className="syn-landing-primary" id="check" aria-labelledby="syn-api-check-title">
            <div className="syn-check-intro">
              <div className="syn-eyebrow"><i /> SYN / API INTELLIGENCE <i /> INDEPENDENT DIAGNOSTICS</div>
              <div className="syn-check-heading-row">
                <div>
                  <h1 id="syn-api-check-title">Syn API Check</h1>
                  <p>Inspect a public endpoint. Understand the response. Continue into deeper diagnostics when you need them.</p>
                </div>
                <div className="syn-check-proof" aria-label="Security boundary">
                  <ShieldCheck size={16} />
                  <span>Public targets only</span>
                </div>
              </div>
            </div>

            <section className="syn-panel syn-check-panel" aria-label="Smart API check">
              <div className="syn-panel-head">
                <div className="syn-icon"><Globe2 size={18} /></div>
                <div>
                  <b>Smart check</b>
                  <small>ENDPOINT · PROVIDER · MODEL · MCP</small>
                </div>
                <span className="syn-badge">NO ACCOUNT REQUIRED</span>
              </div>
              <label htmlFor="syn-check-input">What would you like to inspect?</label>
              <div className="syn-input syn-check-input">
                <input
                  id="syn-check-input"
                  value={value}
                  onChange={event => {
                    setValue(event.target.value);
                    setError("");
                    setResult(null);
                  }}
                  onKeyDown={event => {
                    if (event.key === "Enter" && value.trim() && !busy) continueToTool();
                  }}
                  placeholder="https://api.example.com/health"
                  autoComplete="url"
                  autoCapitalize="none"
                  spellCheck={false}
                  maxLength={2048}
                  aria-describedby="syn-check-hint"
                />
                <button type="button" onClick={paste} aria-label="Paste from clipboard">
                  <ClipboardPaste size={15} />
                  <span>Paste</span>
                </button>
              </div>
              <div className="syn-check-actions">
                <p id="syn-check-hint" className="syn-check-hint">
                  <span className="syn-intent-dot" />
                  {intentText}
                </p>
                <button
                  className="syn-primary syn-check-submit"
                  disabled={busy || !value.trim()}
                  onClick={continueToTool}
                  type="button"
                >
                  {busy ? <LoaderCircle className="spin" size={16} /> : <Activity size={16} />}
                  {busy ? "Checking…" : actionText}
                  <ArrowUpRight size={15} />
                </button>
              </div>

              <AnimatePresence initial={false}>
                {error && (
                  <m.div
                    key="syn-check-error"
                    className="syn-status syn-check-error"
                    role="alert"
                    initial={{ opacity: 0, y: 5 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -3 }}
                  >
                    {error}
                  </m.div>
                )}
              </AnimatePresence>
            </section>

            <AnimatePresence initial={false} mode="wait">
              {result && (
                <m.section
                  key="syn-check-result"
                  className="syn-panel syn-check-result"
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -5 }}
                  transition={{ type: "spring", visualDuration: 0.22, bounce: 0.04 }}
                  aria-live="polite"
                >
                  <div className="syn-panel-head">
                    <div className={result.status === "healthy" ? "syn-icon green" : "syn-icon"}>
                      {result.status === "healthy" ? <CheckCircle2 size={18} /> : <XCircle size={18} />}
                    </div>
                    <div>
                      <b>Endpoint result</b>
                      <small>{result.checkedAt}</small>
                    </div>
                    <span className={result.status === "healthy" ? "syn-success" : "syn-badge"}>
                      {result.status.toUpperCase()}
                    </span>
                  </div>
                  <p className="syn-muted">{result.summary}</p>
                  <div className="syn-mcp-grid syn-check-metrics">
                    <div><b>HTTP STATUS</b><small>{result.http.status ?? "No response"}</small></div>
                    <div><b>LATENCY</b><small>{result.http.durationMs} ms</small></div>
                    <div><b>TRANSPORT</b><small>{result.security.https ? "HTTPS" : "HTTP"}</small></div>
                  </div>
                  <a className="syn-primary syn-check-continue" href={"/developers/api-inspector?url=" + encodeURIComponent(result.url)}>
                    Continue to full inspection <ArrowRight size={15} />
                  </a>
                </m.section>
              )}
            </AnimatePresence>

            <div className="syn-check-shortcuts" aria-label="More SYN tools">
              <a href="/providers"><ShieldCheck size={16} /><span><b>Providers</b><small>Verify credentials and discover models</small></span><ArrowRight size={14} /></a>
              <a href="/playground"><Sparkles size={16} /><span><b>Playground</b><small>Run a controlled model request</small></span><ArrowRight size={14} /></a>
              <a href="/status"><Activity size={16} /><span><b>SYN Status</b><small>Service availability and evidence</small></span><ArrowRight size={14} /></a>
            </div>
          </section>

          <section className="syn-landing-hero">
            <div className="syn-landing-grid">
              <div>
                <div className="syn-eyebrow"><i /> BUILT FOR CLEARER API WORK</div>
                <h2>Know what<br /><em>actually works.</em></h2>
                <p>One independent workspace for endpoint diagnostics, provider access and model testing. Results are tied to observed responses, with clear limits and no invented health claims.</p>
                <div className="syn-landing-trust">
                  <span><ShieldCheck size={15} /> Public targets only</span>
                  <span><Zap size={15} /> Real checks, not guesses</span>
                </div>
              </div>
            </div>
          </section>

          <footer className="syn-landing-footer">
            <span>SYN / API INTELLIGENCE</span>
            <span>INDEPENDENT EVIDENCE. CLEAR LIMITS.</span>
          </footer>
        </main>
      </LazyMotion>
    </MotionConfig>
  );
}
