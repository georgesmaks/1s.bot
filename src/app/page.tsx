"use client";

import { useEffect, useState } from "react";
import {
  Activity,
  ArrowRight,
  ArrowUpRight,
  CheckCircle2,
  ClipboardPaste,
  Globe2,
  LoaderCircle,
  ShieldCheck,
  XCircle,
} from "lucide-react";
import type { ApiCheckResult } from "@/lib/inspect";

type SignalState = "operational" | "degraded" | "unavailable" | "unmonitored";
type ServiceSignal = {
  state: SignalState;
  label: string;
  latencyMs?: number;
  httpStatus?: number;
  detail: string;
};
type StatusPayload = {
  status: "ok";
  checkedAt: string;
  services: {
    vercel: ServiceSignal;
    cloudflare: ServiceSignal;
    firebase: ServiceSignal;
  };
};

const signalText: Record<SignalState, string> = {
  operational: "Operational",
  degraded: "Degraded",
  unavailable: "Unavailable",
  unmonitored: "Not probed",
};

function SignalLamp({ signal }: { signal: ServiceSignal }) {
  return (
    <div className="syn-signal-item" title={signal.detail}>
      <span className={`syn-signal-lamp is-${signal.state}`} aria-hidden="true" />
      <span className="syn-signal-name">{signal.label}</span>
      <span className={`syn-signal-state is-${signal.state}`}>
        {signalText[signal.state]}
      </span>
      {typeof signal.latencyMs === "number" && (
        <span className="syn-signal-latency">{signal.latencyMs} ms</span>
      )}
    </div>
  );
}

export default function Home() {
  const [value, setValue] = useState("");
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState<ApiCheckResult | null>(null);
  const [error, setError] = useState("");
  const [signals, setSignals] = useState<StatusPayload | null>(null);

  useEffect(() => {
    let active = true;

    async function refreshSignals() {
      try {
        const response = await fetch("/api/status", { cache: "no-store" });
        if (!response.ok) throw new Error("Status request failed.");
        const payload = (await response.json()) as StatusPayload;
        if (active) setSignals(payload);
      } catch {
        // Keep unknown service status neutral; do not invent an all-green state.
        if (active) setSignals(null);
      }
    }

    void refreshSignals();
    const interval = window.setInterval(() => {
      if (document.visibilityState === "visible") void refreshSignals();
    }, 60_000);

    return () => {
      active = false;
      window.clearInterval(interval);
    };
  }, []);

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
    if (!value.trim()) {
      setError("Enter a public API endpoint to check.");
      return;
    }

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

  return (
    <main className="syn-landing syn-landing-home syn-terminal-home">
      <section className="syn-landing-primary" id="check" aria-labelledby="syn-api-check-title">
        <div className="syn-check-intro">
          <div className="syn-eyebrow"><i /> SYN / API DIAGNOSTICS</div>
          <div className="syn-check-heading-row">
            <div>
              <h1 id="syn-api-check-title">Syn API Check</h1>
              <p>One click. A clear answer about your API endpoint.</p>
            </div>
            <div className="syn-check-proof" aria-label="Security boundary">
              <ShieldCheck size={15} />
              <span>Public endpoints only</span>
            </div>
          </div>
        </div>

        <section className="syn-panel syn-check-panel" aria-label="API endpoint check">
          <div className="syn-panel-head">
            <div className="syn-icon"><Globe2 size={17} /></div>
            <div>
              <b>Check an endpoint</b>
              <small>HTTP · HTTPS · REAL RESPONSE</small>
            </div>
            <span className="syn-badge">FREE TO USE</span>
          </div>
          <label htmlFor="syn-check-input">API endpoint URL</label>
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
                if (event.key === "Enter" && value.trim() && !busy) void runCheck();
              }}
              placeholder="https://api.example.com/health"
              autoComplete="url"
              autoCapitalize="none"
              spellCheck={false}
              maxLength={2048}
              aria-describedby="syn-check-hint"
            />
            <button type="button" onClick={paste} aria-label="Paste endpoint from clipboard">
              <ClipboardPaste size={15} />
              <span>Paste</span>
            </button>
          </div>
          <div className="syn-check-actions">
            <p id="syn-check-hint" className="syn-check-hint">
              <span className="syn-intent-dot" />
              We check the public endpoint and summarize the response.
            </p>
            <button
              className="syn-primary syn-check-submit"
              disabled={busy || !value.trim()}
              onClick={() => void runCheck()}
              type="button"
            >
              {busy ? <LoaderCircle className="spin" size={16} /> : <Activity size={16} />}
              {busy ? "Checking…" : "Run API Check"}
              <ArrowUpRight size={15} />
            </button>
          </div>

          {error && <div className="syn-status syn-check-error" role="alert">{error}</div>}
        </section>

        {result && (
          <section className="syn-panel syn-check-result syn-result-reveal" aria-live="polite">
            <div className="syn-panel-head">
              <div className={result.status === "healthy" ? "syn-icon green" : "syn-icon"}>
                {result.status === "healthy" ? <CheckCircle2 size={17} /> : <XCircle size={17} />}
              </div>
              <div>
                <b>Check result</b>
                <small>{result.checkedAt}</small>
              </div>
              <span className={result.status === "healthy" ? "syn-success" : "syn-badge"}>
                {result.status.toUpperCase()}
              </span>
            </div>
            <p className="syn-muted">{result.summary}</p>
            <div className="syn-mcp-grid syn-check-metrics">
              <div><b>HTTP STATUS</b><small>{result.http.status ?? "No response"}</small></div>
              <div><b>RESPONSE TIME</b><small>{result.http.durationMs} ms</small></div>
              <div><b>CONNECTION</b><small>{result.security.https ? "HTTPS" : "HTTP"}</small></div>
            </div>
            <a className="syn-primary syn-check-continue" href={"/developers/api-inspector?url=" + encodeURIComponent(result.url)}>
              View full diagnostics <ArrowRight size={15} />
            </a>
          </section>
        )}

        <section className="syn-service-strip" aria-label="SYN infrastructure status">
          <div className="syn-service-heading">
            <span className="syn-service-live-dot" />
            <span>Service signals</span>
            <span className="syn-service-note">
              {signals ? `Updated ${new Date(signals.checkedAt).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}` : "Checking"}
            </span>
          </div>
          <div className="syn-service-items">
            {signals ? (
              <>
                <SignalLamp signal={signals.services.vercel} />
                <SignalLamp signal={signals.services.cloudflare} />
                <SignalLamp signal={signals.services.firebase} />
              </>
            ) : (
              <div className="syn-signal-item">
                <span className="syn-signal-lamp is-checking" />
                <span className="syn-signal-name">Checking service health…</span>
              </div>
            )}
          </div>
          <a className="syn-service-details" href="/status">Details <ArrowUpRight size={12} /></a>
        </section>
      </section>
    </main>
  );
}
