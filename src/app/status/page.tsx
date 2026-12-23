"use client";

import { useEffect, useState } from "react";
import { Activity, ArrowUpRight, CircleHelp, Radio, ShieldCheck } from "lucide-react";

type ServiceState = "operational" | "degraded" | "unavailable" | "unmonitored";
type ServiceSignal = {
  label: string;
  state: ServiceState;
  latencyMs?: number;
  httpStatus?: number;
  detail: string;
};
type StatusPayload = {
  status: "ok";
  checkedAt: string;
  services: {
    core: ServiceSignal;
    edge: ServiceSignal;
    data: ServiceSignal;
  };
};

const stateLabels: Record<ServiceState, string> = {
  operational: "Operational",
  degraded: "Degraded",
  unavailable: "Unavailable",
  unmonitored: "Not monitored",
};

function StatusLine({ signal }: { signal: ServiceSignal }) {
  return (
    <div className="syn-status-signal-row" title={signal.detail}>
      <span className={`syn-status-lamp is-${signal.state}`} aria-hidden="true" />
      <b>{signal.label}</b>
      <span className={`syn-status-state is-${signal.state}`}>{stateLabels[signal.state]}</span>
      {typeof signal.latencyMs === "number" && <small>{signal.latencyMs} ms</small>}
    </div>
  );
}

export default function StatusPage() {
  const [payload, setPayload] = useState<StatusPayload | null>(null);
  const [loading, setLoading] = useState(true);
  const [lastError, setLastError] = useState("");

  useEffect(() => {
    let active = true;

    async function refresh() {
      try {
        const response = await fetch("/api/status", { cache: "no-store" });
        if (!response.ok) throw new Error("Status check could not be completed.");
        const next = (await response.json()) as StatusPayload;
        if (active) {
          setPayload(next);
          setLastError("");
        }
      } catch {
        if (active) setLastError("The latest status signal could not be refreshed.");
      } finally {
        if (active) setLoading(false);
      }
    }

    void refresh();
    const interval = window.setInterval(() => {
      if (document.visibilityState === "visible") void refresh();
    }, 60_000);

    return () => {
      active = false;
      window.clearInterval(interval);
    };
  }, []);

  const monitored = payload ? [payload.services.core, payload.services.edge] : [];
  const overall: ServiceState | null = !payload
    ? null
    : monitored.some(item => item.state === "unavailable")
      ? "unavailable"
      : monitored.some(item => item.state === "degraded")
        ? "degraded"
        : "operational";

  return (
    <main className="syn-shell">
      <section className="syn-main">
        <div className="syn-content syn-status-page">
          <div className="syn-eyebrow"><i /> SERVICE STATUS <i /> LIVE SYN SIGNAL</div>
          <div className="syn-hero syn-status-hero">
            <div>
              <h1>Syn service.<br /><em>One clear signal.</em></h1>
              <p>
                A live view of the service you are using. Every light changes only
                after a real check, and unmonitored systems stay clearly marked.
              </p>
            </div>
            <div className="syn-status-emblem" aria-hidden="true">
              <Radio size={34} />
              <span className={`syn-status-emblem-dot ${overall ? `is-${overall}` : "is-checking"}`} />
            </div>
          </div>

          <section className="syn-panel syn-status-overview" aria-live="polite">
            <div className="syn-status-overview-head">
              <div className="syn-status-title">
                <span className={`syn-status-lamp ${overall ? `is-${overall}` : "is-checking"}`} />
                <div>
                  <b>SYN Services</b>
                  <small>LIVE CHECKS</small>
                </div>
              </div>
              <span className={`syn-status-state ${overall ? `is-${overall}` : "is-checking"}`}>
                {loading && !payload ? "Checking" : overall ? stateLabels[overall] : "Unknown"}
              </span>
            </div>

            {payload ? (
              <div className="syn-status-signal-list">
                <StatusLine signal={payload.services.core} />
                <StatusLine signal={payload.services.edge} />
                <StatusLine signal={payload.services.data} />
              </div>
            ) : (
              <p className="syn-status-description">
                {lastError || "Checking live SYN service signals…"}
              </p>
            )}

            <div className="syn-status-metrics">
              <div>
                <span>EDGE RESPONSE</span>
                <b>{payload?.services.edge.httpStatus ?? "—"}</b>
              </div>
              <div>
                <span>EDGE LATENCY</span>
                <b>{typeof payload?.services.edge.latencyMs === "number" ? `${payload.services.edge.latencyMs} ms` : "—"}</b>
              </div>
              <div>
                <span>LAST CHECKED</span>
                <b>{payload ? new Date(payload.checkedAt).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit", second: "2-digit" }) : "—"}</b>
              </div>
            </div>
          </section>

          <div className="syn-status-evidence">
            <div><ShieldCheck size={16} /><span><b>Measured, not estimated</b><small>Each monitored signal comes from a live request.</small></span></div>
            <div><Activity size={16} /><span><b>Automatically refreshed</b><small>This page checks again while it remains open.</small></span></div>
            <div><CircleHelp size={16} /><span><b>Clear monitoring limits</b><small>Data-service health is not marked green until a dedicated probe exists.</small></span></div>
          </div>

          <a className="syn-service-details syn-status-back" href="/">
            Back to Syn API Check <ArrowUpRight size={14} />
          </a>
        </div>
      </section>
    </main>
  );
}
