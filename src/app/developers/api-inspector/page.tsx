/* eslint-disable react-hooks/set-state-in-effect -- URL query parameters initialize client form state. */
"use client";

import { useEffect, useMemo, useState } from "react";
import { Activity, ArrowUpRight, CheckCircle2, ClipboardPaste, Globe2, LoaderCircle, ShieldCheck, Terminal, XCircle } from "lucide-react";
import posthog from "posthog-js";
import type { ApiCheckResult } from "@/lib/inspect";
import CheckerRing from "@/components/CheckerRing";
import { buildInspectorContext, usePublishAssistantContext } from "@/lib/assistant-context";

export default function ApiInspectorPage() {
  const [url,setUrl]=useState("");
  const [result,setResult]=useState<ApiCheckResult|null>(null);
  const [error,setError]=useState("");
  const [busy,setBusy]=useState(false);
  const assistantContext = useMemo(() => buildInspectorContext(url, result), [url, result]);
  usePublishAssistantContext(assistantContext);

  useEffect(() => {
    const initial = new URLSearchParams(window.location.search).get("url");
    if (initial) setUrl(initial.slice(0,2048));
  }, []);

  async function paste() {
    setError("");
    try {
      if (!navigator.clipboard?.readText) throw new Error("Clipboard access is not available in this browser. Paste with Ctrl+V instead.");
      const value = await navigator.clipboard.readText();
      if (!value.trim()) throw new Error("The clipboard is empty.");
      setUrl(value.trim().slice(0,2048));
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Could not read the clipboard. Paste with Ctrl+V instead.");
    }
  }

  async function inspect(){
    setBusy(true);setError("");setResult(null);
    try{
      const response=await fetch("/api/check",{method:"POST",headers:{"content-type":"application/json"},body:JSON.stringify({url}),cache:"no-store"});
      const data=await response.json();
      if(!response.ok)throw new Error(data.error||"Inspection failed.");
      const checked=data as ApiCheckResult;
      setResult(checked);
      posthog.capture("endpoint_inspected",{success:true,health_status:checked.status,http_status:checked.http.status??null,duration_ms:checked.http.durationMs,https:checked.security.https,redirects:checked.security.redirects});
    }catch(e){posthog.capture("endpoint_inspected",{success:false});setError(e instanceof Error?e.message:"The endpoint could not be inspected.");}
    finally{setBusy(false);}
  }

  return <main className="syn-shell"><section className="syn-main"><div className="syn-content">
    <div className="syn-eyebrow"><i/> SYN DIAGNOSTICS <i/> 01 / HTTP INSPECTION</div>
    <div className="syn-hero"><div><h1>Know your<br/><em>endpoint health.</em></h1><p>Inspect a public HTTP or HTTPS endpoint. Review status, latency, TLS, response headers and a bounded response preview with SSRF protections.</p></div><div className="syn-hero-art"><div className="syn-orbit o1"/><div className="syn-orbit o2"/><div className="syn-core"><Terminal size={30}/></div></div></div>
    <section className="syn-panel"><div className="syn-panel-head"><div className="syn-icon"><Globe2 size={18}/></div><div><b>Endpoint inspection</b><small>PUBLIC HTTP / HTTPS ONLY</small></div><span className="syn-badge">SAFE DNS PINNING</span></div>
      <label htmlFor="api-inspector-url">API endpoint URL</label>
      <div className="syn-input"><input id="api-inspector-url" value={url} onChange={e=>setUrl(e.target.value)} placeholder="https://api.example.com/health" autoComplete="url" maxLength={2048}/><button type="button" onClick={paste}><ClipboardPaste size={14}/> Paste</button></div>
      <div className="syn-actions"><p><ShieldCheck size={13}/> Private and reserved network destinations are blocked.</p><button className="syn-primary" disabled={busy||!url.trim()} onClick={inspect}>{busy?<LoaderCircle className="spin" size={16}/>:<Activity size={16}/>} <CheckerRing checking={busy} latency={result?.http.durationMs ?? null}/> Inspect endpoint <ArrowUpRight size={15}/></button></div>
      {error&&<div className="syn-status" role="alert">{error}</div>}
    </section>
    {result&&<section className="syn-panel"><div className="syn-panel-head"><div className="syn-icon green">{result.status==="healthy"?<CheckCircle2 size={18}/>:<XCircle size={18}/>}</div><div><b>Inspection result</b><small>{result.checkedAt}</small></div><span className={result.status==="healthy"?"syn-success":"syn-badge"}>{result.status.toUpperCase()}</span></div><p className="syn-muted">{result.summary}</p><div className="syn-mcp-grid"><div><b>HTTP STATUS</b><small>{result.http.status??"No response"}</small><span>{result.http.statusText||"Connection result"}</span></div><div><b>LATENCY</b><small>{result.http.durationMs} ms</small><span>End-to-end request duration</span></div><div><b>TRANSPORT</b><small>{result.security.https?"HTTPS":"HTTP"}</small><span>{result.security.redirects} redirects</span></div></div><div className="syn-model-list">{result.checks.map(item=><div key={item.name} className="syn-status"><b>{item.name}</b> — {item.detail}</div>)}</div><label>Response preview</label><pre className="syn-code-preview">{result.response.preview||"Empty response body"}</pre><label>Response headers</label><pre className="syn-code-preview">{JSON.stringify(result.headers,null,2)}</pre></section>}
  </div></section></main>;
}
