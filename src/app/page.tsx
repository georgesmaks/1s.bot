"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Activity, ArrowRight, ArrowUpRight, CheckCircle2, ClipboardPaste, Code2, Globe2, Layers3, LoaderCircle, Network, ShieldCheck, Sparkles, XCircle, Zap } from "lucide-react";
import type { ApiCheckResult } from "@/lib/inspect";

function classify(value: string) {
  const input = value.trim();
  if (/^https?:\/\//i.test(input)) return /\/mcp(?:\/|$|\?)/i.test(input) ? "mcp" : "endpoint";
  if (/^(mcp|stdio):/i.test(input) || /\bmcp\b/i.test(input)) return "mcp";
  if (/^(gpt-|claude-|gemini-|llama-|mistral-|deepseek-|qwen-|grok-|@cf\\/)/i.test(input)) return "model";
  if (/openai|gemini|anthropic|claude|groq|mistral|openrouter|cerebras|sambanova|cloudflare|z\.ai|grok|xai/i.test(input)) return "provider";
  return "unknown";
}

export default function Home() {
  const router = useRouter();
  const [value, setValue] = useState("");
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState<ApiCheckResult | null>(null);
  const [error, setError] = useState("");
  const kind = classify(value);

  async function paste() {
    setError("");
    try {
      if (!navigator.clipboard?.readText) throw new Error("Clipboard access is unavailable. Paste with Ctrl+V instead.");
      const text = await navigator.clipboard.readText();
      if (!text.trim()) throw new Error("The clipboard is empty.");
      setValue(text.trim().slice(0,2048));
      setResult(null);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Could not read the clipboard. Paste with Ctrl+V instead.");
    }
  }

  async function runCheck() {
    setBusy(true); setError(""); setResult(null);
    try {
      const response = await fetch("/api/check", {method:"POST",headers:{"content-type":"application/json"},body:JSON.stringify({url:value.trim()}),cache:"no-store"});
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "The endpoint check failed.");
      setResult(data as ApiCheckResult);
    } catch (e) { setError(e instanceof Error ? e.message : "The endpoint could not be checked."); }
    finally { setBusy(false); }
  }

  function continueToTool() {
    if (kind === "endpoint") { void runCheck(); return; }
    if (kind === "provider") { const match = value.trim().toLowerCase(); const provider = /grok|xai/.test(match) ? "xai" : /cloudflare|workers ai/.test(match) ? "cloudflare" : /openrouter/.test(match) ? "openrouter" : /groq/.test(match) ? "groq" : /gemini/.test(match) ? "gemini" : /anthropic|claude/.test(match) ? "anthropic" : /mistral/.test(match) ? "mistral" : "openai"; router.push("/providers?provider=" + provider); return; }
    if (kind === "model") { router.push("/playground?model=" + encodeURIComponent(value.trim())); return; }
    if (kind === "mcp") { router.push("/providers?tab=mcp#mcp"); return; }
    setError("Enter a public HTTP/HTTPS endpoint, a supported provider, a model name, or an MCP server URL.");
  }

  return <main className="syn-landing">
    <section className="syn-landing-hero"><div className="syn-eyebrow"><i/> SYN CHECK <i/> LIVE API INTELLIGENCE</div>
      <div className="syn-landing-grid"><div><h1>Know what<br/><em>actually works.</em></h1><p>Inspect public API endpoints, validate provider credentials, discover available models and test real model requests. MCP guidance is clearly marked as documentation until live connections are available.</p><div className="syn-landing-actions"><a className="syn-primary syn-link" href="/developers">Explore tools <ArrowRight size={16}/></a><a className="syn-secondary-link" href="/providers">Browse providers <ArrowUpRight size={14}/></a></div><div className="syn-landing-trust"><span><ShieldCheck size={15}/> Public targets only</span><span><Zap size={15}/> Real checks, not guesses</span></div></div>
      <div className="syn-landing-visual"><div className="syn-landing-ring r1"/><div className="syn-landing-ring r2"/><div className="syn-landing-node"><Activity size={35}/><b>SYN</b></div><span className="syn-float f1"><Code2 size={16}/> API</span><span className="syn-float f2"><Network size={16}/> MCP</span><span className="syn-float f3"><Layers3 size={16}/> MODELS</span><span className="syn-landing-pulse p1"/><span className="syn-landing-pulse p2"/></div></div>
    </section>
    <section className="syn-landing-bottom" id="check"><div><span className="syn-section-kicker">ONE INPUT / THE RIGHT DIAGNOSTIC</span><h2>What do you want<br/><em>to verify?</em></h2></div>
      <section className="syn-panel"><div className="syn-panel-head"><div className="syn-icon"><Globe2 size={18}/></div><div><b>Smart check</b><small>ENDPOINT · PROVIDER · MODEL · MCP</small></div><span className="syn-badge">LIVE ROUTING</span></div>
        <label htmlFor="syn-check-input">Paste a public endpoint, provider, model or MCP URL</label><div className="syn-input"><input id="syn-check-input" value={value} onChange={e=>{setValue(e.target.value);setError("");setResult(null);}} onKeyDown={e=>{if(e.key==="Enter")continueToTool();}} placeholder="https://api.example.com/health  ·  Groq  ·  gpt-..." autoComplete="off" maxLength={2048}/><button type="button" onClick={paste}><ClipboardPaste size={14}/> Paste</button></div>
        <div className="syn-actions"><p>{kind==="endpoint"?"Public endpoint detected":kind==="provider"?"Provider detected":kind==="model"?"Model name detected":kind==="mcp"?"MCP target detected":"Enter a target to identify the right check"}.</p><button className="syn-primary" disabled={busy||!value.trim()} onClick={continueToTool}>{busy?<LoaderCircle className="spin" size={16}/>:<Activity size={16}/>} {kind==="endpoint"?"Check endpoint":"Continue"} <ArrowUpRight size={15}/></button></div>
        {error&&<div className="syn-status" role="alert">{error}</div>}
      </section>
      {result&&<section className="syn-panel"><div className="syn-panel-head"><div className="syn-icon green">{result.status==="healthy"?<CheckCircle2 size={18}/>:<XCircle size={18}/>}</div><div><b>Endpoint result</b><small>{result.checkedAt}</small></div><span className={result.status==="healthy"?"syn-success":"syn-badge"}>{result.status.toUpperCase()}</span></div><p className="syn-muted">{result.summary}</p><div className="syn-mcp-grid"><div><b>HTTP STATUS</b><small>{result.http.status??"No response"}</small></div><div><b>LATENCY</b><small>{result.http.durationMs} ms</small></div><div><b>TRANSPORT</b><small>{result.security.https?"HTTPS":"HTTP"}</small></div></div><a className="syn-secondary-link" href={"/developers/api-inspector?url="+encodeURIComponent(result.url)}>Open full inspection <ArrowUpRight size={14}/></a></section>}
      <div className="syn-landing-cards"><a href="/developers/api-inspector"><Code2/><b>API Inspector</b><p>DNS-aware endpoint diagnostics, response headers and security signals.</p></a><a href="/providers"><ShieldCheck/><b>Providers</b><p>Validate credentials and discover the models your key can access.</p></a><a href="/playground"><Sparkles/><b>Playground</b><p>Run real model requests with temporary credentials and inspect responses.</p></a></div><a className="syn-enter-wide" href="/developers">Open the developer tools hub <ArrowUpRight size={16}/></a><div className="syn-landing-actions"><a className="syn-secondary-link" href="/docs">Documentation</a><a className="syn-secondary-link" href="/about">About SYN</a><a className="syn-secondary-link" href="/privacy">Privacy & security</a><a className="syn-secondary-link" href="/faq">FAQ</a></div>
    </section><footer className="syn-landing-footer"><span>SYN CHECK / 1s</span><span>INDEPENDENT EVIDENCE. CLEAR LIMITS. NO PAID FEATURES REQUIRED.</span></footer>
  </main>;
}
