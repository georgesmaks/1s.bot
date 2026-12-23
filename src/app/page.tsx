"use client";

import { useEffect, useMemo, useState, type FormEvent } from "react";
import {
  Activity, ArrowUpRight, Check, CheckCircle2, ChevronRight, CircleAlert,
  Clock3, Code2, Copy, Database, Globe2, History, Layers3, LoaderCircle,
  LockKeyhole, Network, Radar, Server, ShieldCheck, Terminal, XCircle, Zap,
} from "lucide-react";
import type { ApiCheckResult, CheckStatus } from "@/lib/inspect";
import { loadHistory, saveCheck, type CheckHistoryItem } from "@/lib/history";
import { sanitizeHistoryUrl } from "@/lib/history-url";
import { firebaseConfigured } from "@/lib/firebase";

const statusMeta: Record<CheckStatus, { label: string; className: string }> = {
  healthy: { label: "Healthy", className: "good" },
  warning: { label: "Review needed", className: "warn" },
  error: { label: "Unreachable", className: "bad" },
};

function formatTime(iso: string) {
  return new Intl.DateTimeFormat("en", { hour: "2-digit", minute: "2-digit", second: "2-digit" }).format(new Date(iso));
}

export default function Home() {
  const [url, setUrl] = useState("");
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<ApiCheckResult | null>(null);
  const [error, setError] = useState("");
  const [copied, setCopied] = useState(false);
  const [history, setHistory] = useState<CheckHistoryItem[]>([]);
  const [historyMode, setHistoryMode] = useState<"loading" | "ready" | "local">("loading");
  const [activeTab, setActiveTab] = useState<"overview" | "headers" | "raw">("overview");

  useEffect(() => {
    let active = true;
    const fallbackTimer = window.setTimeout(() => {
      if (active) setHistoryMode("local");
    }, 8000);
    loadHistory()
      .then((items) => {
        if (!active) return;
        window.clearTimeout(fallbackTimer);
        setHistory(items);
        setHistoryMode(firebaseConfigured ? "ready" : "local");
      })
      .catch(() => {
        window.clearTimeout(fallbackTimer);
        if (active) setHistoryMode("local");
      });
    return () => {
      active = false;
      window.clearTimeout(fallbackTimer);
    };
  }, []);

  const readiness = useMemo(() => {
    if (!result) return 0;
    const relevant = result.checks.filter((item) => item.name !== "Latency");
    return relevant.length
      ? Math.round((relevant.filter((item) => item.status === "healthy").length / relevant.length) * 100)
      : 0;
  }, [result]);

  async function check(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setLoading(true);
    setError("");
    setResult(null);
    setActiveTab("overview");
    try {
      const response = await fetch("/api/check", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ url }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Unable to inspect this endpoint.");
      const report = data as ApiCheckResult;
      setResult(report);
      try {
        await saveCheck(report);
        const updated = await loadHistory();
        if (updated.length) setHistory(updated);
        setHistoryMode(firebaseConfigured ? "ready" : "local");
      } catch {
        setHistoryMode("local");
      }
      setHistory((items) => [
        {
          id: report.checkedAt,
          url: sanitizeHistoryUrl(report.url),
          status: report.status,
          httpStatus: report.http.status,
          durationMs: report.http.durationMs,
          checkedAt: report.checkedAt,
          contentType: report.http.contentType,
          summary: report.summary,
        },
        ...items.filter((item) => item.url !== report.url),
      ].slice(0, 5));
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Unexpected error.");
    } finally {
      setLoading(false);
    }
  }

  async function copyReport() {
    if (!result) return;
    try {
      if (!navigator.clipboard?.writeText) throw new Error("Clipboard access is unavailable in this browser.");
      await navigator.clipboard.writeText(JSON.stringify(result, null, 2));
      setCopied(true);
      setError("");
      window.setTimeout(() => setCopied(false), 1500);
    } catch {
      setCopied(false);
      setError("Could not copy the report. Check browser clipboard permissions and try again.");
    }
  }

  return (
    <main className="app-shell">
      <aside className="sidebar">
        <a className="brand" href="#" aria-label="Syn API check home">
          <span className="brand-mark"><Activity size={19} /></span>
          <span className="brand-name">syn<span>.</span></span>
        </a>
        <div className="sidebar-section sidebar-section-first">INSPECTION</div>
        <button className="nav-item active" type="button" aria-current="page"><Radar size={17} /> API Inspector <span className="nav-count">01</span></button>
        <button className="nav-item" type="button" onClick={() => { setResult(null); setError(""); setActiveTab("overview"); }}><XCircle size={17} /> Clear results</button>
        <button className="nav-item" type="button" onClick={() => setActiveTab("headers")}><Layers3 size={17} /> Response headers</button>
        <div className="sidebar-section">RECENT CHECKS <span>{history.length}</span></div>
        {history.length === 0 ? (
          <div className="empty-history"><History size={15} /> {historyMode === "loading" ? "Loading history…" : "Your checks will appear here."}</div>
        ) : history.slice(0, 5).map((item) => (
          <button className="history-item" type="button" key={item.id} title="Load this endpoint into the inspector" onClick={() => { setUrl(item.url); setResult(null); setError(""); setActiveTab("overview"); }}>
            <span className={`history-dot ${item.status}`} />
            <span className="history-url">{(() => { try { return new URL(item.url).host; } catch { return item.url; } })()}</span>
            <small>{item.httpStatus ?? "—"}</small>
          </button>
        ))}
        <div className="sidebar-bottom">
          <div className="engine-row"><span className="online-dot" /> ON-DEMAND INSPECTION</div>
          <div className="sidebar-version">SYN API CHECK <b>v1.0</b></div>
          <div className="storage-hint"><Database size={12} /> {historyMode === "ready" ? "Cloud history connected" : "Recent checks · this session"}</div>
        </div>
      </aside>

      <section className="main-area">
        <header className="topbar">
          <div className="crumb"><span className="crumb-brand">SYN</span><ChevronRight size={14} /><b>API Inspector</b></div>
          <div className="top-right"><span className="secure"><ShieldCheck size={13} /> Secure public endpoint inspection</span></div>
        </header>

        <div className="content">
          <div className="hero-line">
            <div className="page-intro">
              <div className="eyebrow"><span /> API TOOLKIT <i /> LIVE INSPECTION</div>
              <h1>Understand every<br /><span>response.</span></h1>
              <p>Inspect a public endpoint in seconds. Review its HTTP status, response time, security signals, headers and payload structure in one clear report.</p>
            </div>
            <div className="hero-orb" aria-hidden="true">
              <div className="orb-ring ring-a" /><div className="orb-ring ring-b" /><div className="orb-ring ring-c" />
              <div className="orb-center"><Activity size={35} /></div>
              <span className="orb-node node-a" /><span className="orb-node node-b" /><span className="orb-node node-c" />
              <div className="orb-label"><span /> READY TO INSPECT</div>
            </div>
          </div>

          <form className="checker" onSubmit={check}>
            <div className="checker-head">
              <div className="checker-icon"><Terminal size={17} /></div>
              <div><b>Endpoint inspector</b><span>PUBLIC HTTP / HTTPS ENDPOINT</span></div>
              <div className="method-pill">GET <i /> SINGLE REQUEST</div>
            </div>
            <label htmlFor="api-url">Target endpoint</label>
            <div className="url-field">
              <Globe2 size={18} />
              <input id="api-url" autoComplete="url" spellCheck={false} value={url} onChange={(event) => setUrl(event.target.value)} placeholder="https://api.example.com/v1/health" required />
              <kbd>Enter ↵</kbd>
            </div>
            <div className="form-bottom">
              <span><ShieldCheck size={14} /> Public endpoints only <i /> Query strings and credentials are excluded from saved history</span>
              <button type="submit" disabled={loading || !url.trim()}>{loading ? <><LoaderCircle className="spin" size={16} /> Inspecting</> : <>Run diagnostics <ArrowUpRight size={16} /></>}</button>
            </div>
            {error && <div className="inline-error" role="alert"><CircleAlert size={16} />{error}</div>}
          </form>

          {!result && !loading && !error && (
            <section className="empty-state">
              <div className="empty-visual">
                <div className="scan-grid" /><div className="scan-ring ring-outer" /><div className="scan-ring ring-inner" />
                <div className="scan-core"><Radar size={31} /></div>
                <span className="scan-ping ping-one" /><span className="scan-ping ping-two" />
                <div className="scan-chip chip-left"><Network size={14} /> HTTP</div>
                <div className="scan-chip chip-right"><LockKeyhole size={14} /> TLS</div>
                <div className="scan-chip chip-bottom"><Zap size={14} /> LATENCY</div>
              </div>
              <div className="empty-copy">
                <div className="mini-label">READY FOR INPUT</div>
                <h2>Your endpoint report<br />starts with one request.</h2>
                <p>Enter a public endpoint above. SYN checks reachability, response timing, transport security, exposed headers and JSON structure.</p>
                <div className="feature-row"><span><CheckCircle2 size={15} /> HTTP status</span><span><CheckCircle2 size={15} /> Response headers</span><span><CheckCircle2 size={15} /> JSON analysis</span></div>
              </div>
            </section>
          )}

          {loading && <div className="loading-panel" role="status" aria-live="polite"><div className="loading-visual"><Radar size={31} className="radar-pulse" /></div><b>Inspecting endpoint</b><span>Resolving target · Sending request · Waiting for response</span><div className="loading-track"><i /></div></div>}

          {result && (
            <section className="results">
              <div className="result-heading">
                <div><div className="mini-label">INSPECTION REPORT · {formatTime(result.checkedAt)}</div><h2>Inspection results</h2><p className="result-url">{result.url}</p></div>
                <div className={`status-badge ${statusMeta[result.status].className}`}><span />{statusMeta[result.status].label}</div>
              </div>
              <div className="metrics">
                <div className="metric"><span>HTTP STATUS</span><b className={result.http.ok ? "metric-good" : "metric-bad"}>{result.http.status ?? "—"}</b><small>{result.http.statusText || (result.http.status !== null ? "Response received" : "No response")}</small></div>
                <div className="metric"><span>RESPONSE TIME</span><b>{result.http.durationMs}<i>ms</i></b><small><Clock3 size={12} /> Round-trip</small></div>
                <div className="metric"><span>CONTENT TYPE</span><b className="metric-text">{result.http.contentType?.split(";")[0] || "Unknown"}</b><small><Code2 size={12} /> Media type</small></div>
                <div className="metric"><span>HEALTHY CHECKS</span><b>{readiness}<i>%</i></b><small><Activity size={12} /> of diagnostic signals</small></div>
              </div>

              <div className="tab-bar">
                <button type="button" className={activeTab === "overview" ? "selected" : ""} onClick={() => setActiveTab("overview")}>Overview</button>
                <button type="button" className={activeTab === "headers" ? "selected" : ""} onClick={() => setActiveTab("headers")}>Headers <span>{Object.keys(result.headers).length}</span></button>
                <button type="button" className={activeTab === "raw" ? "selected" : ""} onClick={() => setActiveTab("raw")}>Response body</button>
                <button type="button" className="copy-tab" onClick={copyReport}>{copied ? <Check size={14} /> : <Copy size={14} />}{copied ? "Copied" : "Export JSON"}</button>
              </div>

              {activeTab === "overview" && <>
                <div className="result-grid">
                  <div className="result-card"><div className="card-heading"><div><ShieldCheck size={17} /><b>Health checks</b></div><span>{result.checks.length} SIGNALS</span></div>
                    {result.checks.map((item) => <div className="check-row" key={item.name}><span className={`check-icon ${item.status}`}>{item.status === "healthy" ? <Check size={14} /> : item.status === "warning" ? <CircleAlert size={14} /> : <XCircle size={14} />}</span><div><b>{item.name}</b><small>{item.detail}</small></div><span className={`check-state ${item.status}`}>{item.status}</span></div>)}
                  </div>
                  <div className="result-card"><div className="card-heading"><div><Server size={17} /><b>Server details</b></div></div>
                    {[
                      ["Transport", result.security.https ? "HTTPS encrypted" : "HTTP unencrypted"],
                      ["Server", result.http.server],
                      ["Powered by", result.http.poweredBy],
                      ["Body size", result.http.contentLength],
                      ["Redirects followed", String(result.security.redirects)],
                      ["JSON valid", result.response.validJson === null ? "Not JSON" : result.response.validJson ? "Yes" : "No"],
                      ["Cache policy", result.http.cacheControl],
                    ].map(([key, value]) => <div className="detail-row" key={key}><span>{key}</span><b>{value || "Not disclosed"}</b></div>)}
                  </div>
                </div>
                <div className="result-card response-card"><div className="card-heading"><div><Database size={17} /><b>Response structure</b></div><span>{result.response.kind.toUpperCase()}</span></div>
                  {result.response.topLevelKeys.length ? <div className="json-keys"><span>TOP-LEVEL KEYS</span>{result.response.topLevelKeys.map((key) => <code key={key}>{key}</code>)}</div> : <p className="no-keys">No top-level JSON object keys detected.</p>}
                </div>
              </>}

              {activeTab === "headers" && <div className="result-card response-card"><div className="card-heading"><div><Layers3 size={17} /><b>Response headers</b></div><span>{Object.keys(result.headers).length} EXPOSED</span></div>
                {Object.entries(result.headers).length ? Object.entries(result.headers).map(([key, value]) => <div className="header-row" key={key}><code>{key}</code><span>{value}</span></div>) : <p className="no-keys">The server did not expose the selected response headers.</p>}
              </div>}

              {activeTab === "raw" && <div className="result-card response-card"><div className="card-heading"><div><Code2 size={17} /><b>Response body preview</b></div><span>PREVIEW UP TO 2,200 CHARACTERS</span></div><pre className="response-pre">{result.response.preview || "The endpoint returned an empty response body."}</pre></div>}

              <p className="disclaimer"><CircleAlert size={14} /> A successful HTTP response confirms reachability only. It does not verify API contract correctness, authentication or business logic.</p>
            </section>
          )}

          <footer><span>© 2026 SYN SYSTEMS</span><span>ENGINEERED FOR CLARITY <i /> API INTELLIGENCE</span></footer>
        </div>
      </section>
    </main>
  );
}

