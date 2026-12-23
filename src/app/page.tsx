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

type ServiceState = "operational" | "degraded" | "unavailable";

type ServiceSignal = {
  name: "Syn";
  state: ServiceState;
  responseTimeMs?: number;
  httpStatus?: number;
  checkedAt: string;
  detail: string;
};

type StatusPayload = {
  checkedAt: string;
  service: ServiceSignal;
};

const signalText: Record<ServiceState, string> = {
  operational: "Operational",
  degraded: "Degraded",
  unavailable: "Unavailable",
};

function SignalLamp({ service }: { service: ServiceSignal }) {
  return (
    <div className="syn-signal-item" title={service.detail}>
      <span className={`syn-signal-lamp is-${service.state}`} aria-hidden="true" />
      <span className="syn-signal-name">Syn service</span>
      <span className={`syn-signal-state is-${service.state}`}>
        {signalText[service.state]}
      </span>
      {typeof service.responseTimeMs === "number" && (
        <span className="syn-signal-latency">{service.responseTimeMs} ms</span>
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
        // Unknown is neutral. Never display a green lamp without a real probe.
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
          <div className="syn-eyebrow"><i /> SYN / INDEPENDENT API DIAGNOSTICS</div>
          <div className="syn-check-heading-row">
            <div>
              <h1 id="syn-api-check-title">Syn API Check</h1>
              <p>One signal. Clear answers. Check a public API endpoint in one step.</p>
            </div>
            <div className="syn-check-proof" aria-label="Security boundary">
              <ShieldCheck size={15} />
              <span>Public endpoints only</span>
            </div>
          </div>
        </div>

        <section className="syn-panel syn-check-panel" aria-label="Syn API Check">
          <div className="syn-panel-head">
            <div className="syn-icon"><Globe2 size={17} /></div>
            <div>
              <b>Syn API Check</b>
              <small>ONE STEP · LIVE RESPONSE</small>
            </div>
            <span className="syn-badge">INDEPENDENT</span>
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
              A quick, evidence-based check — no setup required.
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
              Continue to full diagnostics <ArrowRight size={15} />
            </a>
          </section>
        )}

        <section className="syn-service-strip" aria-label="Syn service status">
          <div className="syn-service-heading">
            <span className={`syn-service-live-dot ${signals ? `is-${signals.service.state}` : "is-checking"}`} />
            <span>Service status</span>
            <span className="syn-service-note">
              {signals
                ? `Updated ${new Date(signals.checkedAt).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}`
                : "Checking"}
            </span>
          </div>
          <div className="syn-service-items">
            {signals ? (
              <SignalLamp service={signals.service} />
            ) : (
              <div className="syn-signal-item">
                <span className="syn-signal-lamp is-checking" />
                <span className="syn-signal-name">Syn service</span>
                <span className="syn-signal-state is-checking">Checking</span>
              </div>
            )}
          </div>
          <a className="syn-service-details" href="/status">Details <ArrowUpRight size={12} /></a>
        </section>
      </section>
    </main>
  );
}
