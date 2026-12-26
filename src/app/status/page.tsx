"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Activity, ArrowUpRight, CircleHelp, Radio, ShieldCheck } from "lucide-react";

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

const stateLabels: Record<ServiceState, string> = {
  operational: "Operational",
  degraded: "Degraded",
  unavailable: "Unavailable",
};

export default function StatusPage() {
  const [signal, setSignal] = useState<ServiceSignal | null>(null);
  const [loading, setLoading] = useState(true);
  const [lastError, setLastError] = useState("");

  useEffect(() => {
    let active = true;

    async function refresh() {
      try {
        const response = await fetch("/api/status", { cache: "no-store" });
        if (!response.ok) throw new Error("Status check could not be completed.");
        const payload = (await response.json()) as StatusPayload;
        if (active) {
          setSignal(payload.service);
          setLastError("");
        }
      } catch {
        if (active) setLastError("The latest Syn status signal could not be refreshed.");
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

  const state = signal?.state ?? null;

  return (
    <main className="syn-shell">
      <section className="syn-main">
        <div className="syn-content syn-status-page">
          <div className="syn-eyebrow"><i /> SERVICE STATUS <i /> LIVE SYN SIGNAL</div>
          <div className="syn-hero syn-status-hero">
            <div>
              <h1>Syn service.<br /><em>One clear signal.</em></h1>
              <p>
                A live check of the Syn service you are using. The status changes
                only after a real health request — not estimates or another company&apos;s uptime.
              </p>
            </div>
            <div className="syn-status-emblem" aria-hidden="true">
              <Radio size={34} />
              <span className={`syn-status-emblem-dot ${state ? `is-${state}` : "is-checking"}`} />
            </div>
          </div>

          <section className="syn-panel syn-status-overview" aria-live="polite">
            <div className="syn-status-overview-head">
              <div className="syn-status-title">
                <span className={`syn-status-lamp ${state ? `is-${state}` : "is-checking"}`} />
                <div>
                  <b>Syn</b>
                  <small>PRIMARY SERVICE</small>
                </div>
              </div>
              <span className={`syn-status-state ${state ? `is-${state}` : "is-checking"}`}>
                {loading && !signal ? "Checking" : state ? stateLabels[state] : "Unknown"}
              </span>
            </div>

            <p className="syn-status-description">
              {signal?.detail ?? (lastError || "Checking the live Syn health endpoint…")}
            </p>

            <div className="syn-status-metrics">
              <div>
                <span>HTTP RESPONSE</span>
                <b>{signal?.httpStatus ?? "—"}</b>
              </div>
              <div>
                <span>RESPONSE TIME</span>
                <b>{typeof signal?.responseTimeMs === "number" ? `${signal.responseTimeMs} ms` : "—"}</b>
              </div>
              <div>
                <span>LAST CHECKED</span>
                <b>{signal ? new Date(signal.checkedAt).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit", second: "2-digit" }) : "—"}</b>
              </div>
            </div>
          </section>

          <div className="syn-status-evidence">
            <div><ShieldCheck size={16} /><span><b>Measured, not estimated</b><small>The lamp changes only after a real health request.</small></span></div>
            <div><Activity size={16} /><span><b>Automatically refreshed</b><small>This page checks again while it remains open.</small></span></div>
            <div><CircleHelp size={16} /><span><b>Clear monitoring limits</b><small>Historical uptime is not claimed until it is measured.</small></span></div>
          </div>

          <Link className="syn-service-details syn-status-back" href="/">
            Back to Syn API Check <ArrowUpRight size={14} />
          </Link>
        </div>
      </section>
    </main>
  );
}
