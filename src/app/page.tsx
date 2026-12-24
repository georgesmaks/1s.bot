"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import {
  ArrowRight,
  ArrowUpRight,
  CheckCircle2,
  ClipboardPaste,
  KeyRound,
  LoaderCircle,
  ShieldCheck,
  Sparkles,
  XCircle,
} from "lucide-react";
import { useCredentialSession } from "@/lib/credential-session";

type ServiceState = "operational" | "degraded" | "unavailable";
type ServiceSignal = {
  name: "Syn";
  state: ServiceState;
  responseTimeMs?: number;
  httpStatus?: number;
  checkedAt: string;
  detail: string;
};
type StatusPayload = { checkedAt: string; service: ServiceSignal };
type DetectionResult = {
  provider: { id: string; name: string } | null;
  confidence: "high" | "low" | "none";
};

const providerNames: Record<string, string> = {
  openai: "OpenAI",
  gemini: "Google Gemini",
  anthropic: "Anthropic",
  groq: "Groq",
  mistral: "Mistral",
  xai: "xAI",
  openrouter: "OpenRouter",
  cloudflare: "Cloudflare Workers AI",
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
      <span className="syn-signal-name">Live result</span>
      <span className={`syn-signal-state is-${service.state}`}>{signalText[service.state]}</span>
      {typeof service.responseTimeMs === "number" && (
        <span className="syn-signal-latency">{service.responseTimeMs} ms</span>
      )}
    </div>
  );
}

export default function Home() {
  const router = useRouter();
  const credentialSession = useCredentialSession();
  const [key, setKey] = useState(credentialSession.key);
  const [busy, setBusy] = useState(false);
  const [detection, setDetection] = useState<DetectionResult | null>(
    credentialSession.key
      ? {
          provider: credentialSession.providerId
            ? { id: credentialSession.providerId, name: providerNames[credentialSession.providerId] ?? "Supported provider" }
            : null,
          confidence: credentialSession.confidence,
        }
      : null,
  );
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

  function changeKey(value: string) {
    setKey(value.slice(0, 4096));
    setDetection(null);
    setError("");
  }

  async function pasteKey() {
    setError("");
    try {
      if (!navigator.clipboard?.readText) {
        throw new Error("Clipboard access is unavailable. Paste with Ctrl+V instead.");
      }
      const value = await navigator.clipboard.readText();
      if (!value.trim()) throw new Error("The clipboard is empty.");
      changeKey(value.trim());
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Could not read the clipboard. Paste into the field instead.");
    }
  }

  async function analyzeKey() {
    const value = key.trim();
    if (value.length < 8 || value.length > 4096 || /[\r\n]/.test(value)) {
      setError("Enter one API key or access token. Check that no extra lines or spaces were copied.");
      return;
    }

    setBusy(true);
    setError("");
    setDetection(null);

    try {
      const response = await fetch("/api/providers", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ action: "detect", key: value }),
        cache: "no-store",
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "The key format could not be analyzed.");

      const result: DetectionResult = {
        provider: data.provider ?? null,
        confidence: data.confidence === "high" || data.confidence === "low" ? data.confidence : "none",
      };
      setDetection(result);
      credentialSession.setCredential({
        key: value,
        providerId: result.provider?.id ?? null,
        confidence: result.confidence,
      });
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "The key format could not be analyzed.");
    } finally {
      setBusy(false);
    }
  }

  function clearKey() {
    setKey("");
    setDetection(null);
    setError("");
    credentialSession.clearCredential();
  }

  function continueToFullCheck() {
    if (!detection || !key.trim()) return;
    credentialSession.setCredential({
      key: key.trim(),
      providerId: detection.provider?.id ?? null,
      confidence: detection.confidence,
    });
    router.push("/providers?tab=keys");
  }

  const providerName = detection?.provider?.name ?? "No confident match";

  return (
    <main className="syn-landing syn-landing-home syn-terminal-home">
      <section className="syn-landing-primary" id="check" aria-labelledby="syn-api-check-title">
        <div className="syn-check-intro">
          <div className="syn-eyebrow">
            <span className="syn-home-identity-mark" aria-hidden="true">
              <svg viewBox="0 0 36 24" focusable="false">
                <path className="syn-home-identity-one" d="M6.5 7 11 4.5V20" />
                <path className="syn-home-identity-s-track" d="M29 5.5C17 2.5 13 9.5 21 12c9 2.5 6 9.5-7 6.8" />
                <path className="syn-home-identity-s-pulse" d="M29 5.5C17 2.5 13 9.5 21 12c9 2.5 6 9.5-7 6.8" />
                <circle className="syn-home-identity-node" cx="29" cy="5.5" r="1.55" />
              </svg>
            </span>
            <i /> SYN / INDEPENDENT API INTELLIGENCE
          </div>
          <div className="syn-check-heading-row">
            <div>
              <h1 id="syn-api-check-title">Syn API Check</h1>
              <p>One key. One clear first step. Identify the provider, then continue to a complete access check.</p>
            </div>
            <div className="syn-check-proof" aria-label="Credential handling">
              <ShieldCheck size={15} />
              <span>Temporary by design</span>
            </div>
          </div>
        </div>

        <section className="syn-panel syn-check-panel" aria-label="Syn API key check">
          <div className="syn-panel-head">
            <div className="syn-icon"><KeyRound size={17} /></div>
            <div>
              <b>API key / access token</b>
              <small>FORMAT ANALYSIS · PROVIDER DETECTION</small>
            </div>
            <span className="syn-badge">STEP 01</span>
          </div>
          <label htmlFor="syn-check-input">Paste your API key or token</label>
          <div className="syn-input syn-check-input">
            <input
              id="syn-check-input"
              type="password"
              value={key}
              onChange={event => changeKey(event.target.value)}
              onKeyDown={event => {
                if (event.key === "Enter" && key.trim() && !busy) void analyzeKey();
              }}
              placeholder="Paste API key or access token…"
              autoComplete="off"
              autoCapitalize="none"
              spellCheck={false}
              maxLength={4096}
              aria-describedby="syn-check-hint"
            />
            <button type="button" onClick={pasteKey} aria-label="Paste API key from clipboard">
              <ClipboardPaste size={15} />
              <span>Paste</span>
            </button>
            {key && (
              <button type="button" onClick={clearKey} aria-label="Clear API key">
                <XCircle size={15} />
                <span>Clear</span>
              </button>
            )}
          </div>
          <div className="syn-check-actions">
            <p id="syn-check-hint" className="syn-check-hint">
              <span className="syn-intent-dot" />
              The first step identifies the likely provider. Live access is checked next.
            </p>
            <button
              className="syn-primary syn-check-submit"
              disabled={busy || key.trim().length < 8}
              onClick={() => void analyzeKey()}
              type="button"
            >
              {busy ? <LoaderCircle className="spin" size={16} /> : <Sparkles size={16} />}
              {busy ? "Analyzing…" : "Check key"}
              <ArrowUpRight size={15} />
            </button>
          </div>

          {error && <div className="syn-status syn-check-error" role="alert">{error}</div>}
        </section>

        {detection && (
          <section className="syn-panel syn-check-result syn-result-reveal" aria-live="polite">
            <div className="syn-panel-head">
              <div className={detection.provider ? "syn-icon green" : "syn-icon"}>
                {detection.provider ? <CheckCircle2 size={17} /> : <KeyRound size={17} />}
              </div>
              <div>
                <b>{detection.provider ? "Provider format recognized" : "Provider needs manual selection"}</b>
                <small>{detection.provider ? "LIKELY MATCH · NOT YET VALIDATED" : "NO RELIABLE SIGNATURE MATCH"}</small>
              </div>
              <span className={detection.confidence === "high" ? "syn-success" : "syn-badge"}>
                {detection.confidence === "high" ? "HIGH CONFIDENCE" : detection.confidence === "low" ? "AMBIGUOUS" : "UNIDENTIFIED"}
              </span>
            </div>
            <p className="syn-check-result-title">
              {detection.provider ? providerName : "Choose the provider in the full checker"}
            </p>
            <p className="syn-muted">
              {detection.provider
                ? "The key structure matches a supported provider. This is only format detection; Syn has not contacted the provider or confirmed access, permissions, models or balance yet."
                : "Some providers use overlapping or non-distinct key formats. Syn will not guess. Continue to choose the provider and verify the key against its official API."}
            </p>
            <button className="syn-primary syn-check-continue" type="button" onClick={continueToFullCheck}>
              Continue to full check <ArrowRight size={15} />
            </button>
          </section>
        )}

        <section className="syn-service-strip" aria-label="Syn service status">
          <div className="syn-service-heading">
            <span className={`syn-service-live-dot ${signals ? `is-${signals.service.state}` : "is-checking"}`} />
            <span>Syn service</span>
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
                <span className="syn-signal-name">Live result</span>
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
