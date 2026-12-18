"use client";

import { useState } from "react";
import { Activity, ArrowUpRight, CheckCircle2, ChevronRight, Globe2, LoaderCircle, ShieldCheck, Terminal, XCircle } from "lucide-react";
import type { ApiCheckResult } from "@/lib/inspect";

export default function ApiInspectorPage() {
  const [url,setUrl]=useState("");
  const [result,setResult]=useState<ApiCheckResult|null>(null);
  const [error,setError]=useState("");
  const [busy,setBusy]=useState(false);
  async function inspect(){
    setBusy(true);setError("");setResult(null);
    try{
      const response=await fetch("/api/check",{method:"POST",headers:{"content-type":"application/json"},body:JSON.stringify({url}),cache:"no-store"});
      const data=await response.json();
      if(!response.ok)throw new Error(data.error||"Inspection failed.");
      setResult(data as ApiCheckResult);
    }catch(e){setError(e instanceof Error?e.message:"The endpoint could not be inspected.");}
    finally{setBusy(false);}
  }
  return <main className="syn-shell"><aside className="syn-side"><a className="syn-brand" href="/"><span className="syn-mark"><Activity size={20}/></span><b>syn<span>.</span></b></a><div className="syn-side-label">SYN PLATFORM</div><a className="syn-nav" href="/">Main home</a><a className="syn-nav" href="/developers">Tools overview</a><div className="syn-side-label">DEVELOPER TOOLS</div><a className="syn-nav active" href="/developers/api-inspector"><Globe2 size={17}/> API Inspector</a><a className="syn-nav" href="/providers">API Keys & Tokens</a><a className="syn-nav" href="/providers#mcp">MCP Explorer</a><div className="syn-side-bottom"><span className="syn-live"/> SYN ENGINE <b>READY</b><small>HTTP DIAGNOSTICS</small></div></aside><section className="syn-main"><header className="syn-top"><div>Developer tools <ChevronRight size={13}/> <b>API Inspector</b></div><span><ShieldCheck size={14}/> Public endpoint inspection</span></header><div className="syn-content"><div className="syn-eyebrow"><i/> SYN DIAGNOSTICS <i/> 01 / HTTP INSPECTION</div><div className="syn-hero"><div><h1>Know your<br/><em>endpoint health.</em></h1><p>Inspect a public HTTP or HTTPS endpoint. Review status, latency, TLS, response headers and a bounded response preview with SSRF protections.</p></div><div className="syn-hero-art"><div className="syn-orbit o1"/><div className="syn-orbit o2"/><div className="syn-core"><Terminal size={30}/></div></div></div><section className="syn-panel"><div className="syn-panel-head"><div className="syn-icon"><Globe2 size={18}/></div><div><b>Endpoint inspection</b><small>PUBLIC HTTP / HTTPS ONLY</small></div><span className="syn-badge">SAFE DNS PINNING</span></div><label>API endpoint URL</label><div className="syn-input"><input value={url} onChange={e=>setUrl(e.target.value)} placeholder="https://api.example.com/health" autoComplete="url"/><button onClick={()=>setUrl("")}>Clear</button></div><div className="syn-actions"><p><ShieldCheck size={13}/> Private and reserved network destinations are blocked.</p><button className="syn-primary" disabled={busy||!url.trim()} onClick={inspect}>{busy?<LoaderCircle className="spin" size={16}/>:<Activity size={16}/>} Inspect endpoint <ArrowUpRight size={15}/></button></div>{error&&<div className="syn-status">{error}</div>}</section>{result&&<><section className="syn-panel"><div className="syn-panel-head"><div className="syn-icon green">{result.status==="healthy"?<CheckCircle2 size={18}/>:<XCircle size={18}/>}</div><div><b>Inspection result</b><small>{result.checkedAt}</small></div><span className={result.status==="healthy"?"syn-success":"syn-badge"}>{result.status.toUpperCase()}</span></div><p className="syn-muted">{result.summary}</p><div className="syn-mcp-grid"><div><b>HTTP STATUS</b><small>{result.http.status??"No response"}</small><span>{result.http.statusText||"Connection result"}</span></div><div><b>LATENCY</b><small>{result.http.durationMs} ms</small><span>End-to-end request duration</span></div><div><b>TRANSPORT</b><small>{result.security.https?"HTTPS":"HTTP"}</small><span>{result.security.redirects} redirects</span></div></div><div className="syn-model-list">{result.checks.map((item)=><div key={item.name} className="syn-status"><b>{item.name}</b> — {item.detail}</div>)}</div><label>Response preview</label><pre className="syn-code-preview">{result.response.preview||"Empty response body"}</pre><label>Response headers</label><pre className="syn-code-preview">{JSON.stringify(result.headers,null,2)}</pre></section></>}</div></section></main>;
}
