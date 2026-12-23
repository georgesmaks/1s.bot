/* eslint-disable react-hooks/set-state-in-effect -- URL query parameters initialize client form state. */
"use client";

import { useEffect, useMemo, useState } from "react";
import { Activity, ArrowUpRight, CheckCircle2, ChevronDown, ClipboardPaste, Code2, KeyRound, LoaderCircle, Play, ShieldCheck, Trash2 } from "lucide-react";
import posthog from "posthog-js";
import { buildPlaygroundContext, usePublishAssistantContext } from "@/lib/assistant-context";
import { captureAiGeneration, newAiId } from "@/lib/ai-observability";

type Provider = { id: string; name: string; description: string; docs: string };
type Model = { id: string; name?: string; description?: string };

export default function PlaygroundPage() {
  const [providers, setProviders] = useState<Provider[]>([]);
  const [provider, setProvider] = useState("openai");
  const [requestedModel, setRequestedModel] = useState("");
  const [key, setKey] = useState("");
  const [accountId, setAccountId] = useState("");
  const [models, setModels] = useState<Model[]>([]);
  const [model, setModel] = useState("");
  const [prompt, setPrompt] = useState("Explain what an API health check verifies in three concise bullet points.");
  const [output, setOutput] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [validated, setValidated] = useState(false);
  const assistantContext = useMemo(() => buildPlaygroundContext(provider, model, validated, Boolean(output), busy), [provider, model, validated, output, busy]);
  usePublishAssistantContext(assistantContext);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const requestedProvider = params.get("provider");
    const modelFromUrl = params.get("model");
    if (requestedProvider) setProvider(requestedProvider);
    else if (modelFromUrl?.startsWith("grok-")) setProvider("xai");
    else if (modelFromUrl?.startsWith("@cf/")) setProvider("cloudflare");
    else if (modelFromUrl?.startsWith("openrouter/")) setProvider("openrouter");
    if (modelFromUrl) setRequestedModel(modelFromUrl);
  }, []);

  useEffect(() => {
    let active = true;
    fetch("/api/providers", { cache: "no-store" }).then(r => r.json()).then(data => {
      if (active && Array.isArray(data.providers)) setProviders(data.providers);
    }).catch(() => { if (active) setError("Provider catalog could not be loaded."); });
    return () => { active = false; };
  }, []);

  async function validate() {
    setBusy(true); setError(""); setOutput(""); setModels([]); setValidated(false);
    try {
      const response = await fetch("/api/providers", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ action: "validate", key, provider, accountId }), cache: "no-store" });
      const data = await response.json();
      if (!response.ok || !data.ok) throw new Error(data.message || data.error || "Credential validation failed.");
      const rows = Array.isArray(data.models) ? data.models : [];
      if (!rows.length) throw new Error("The credential was accepted, but the provider returned no discoverable models.");
      setModels(rows); setModel(rows.some((row: Model) => row.id === requestedModel) ? requestedModel : rows[0].id); setValidated(true);
      posthog.capture("key_verified", { source: "playground_page", provider_id: provider, success: true, http_status: data.status, model_count: rows.length });
    } catch (e) {
      posthog.capture("key_verified", { source: "playground_page", provider_id: provider, success: false, model_count: 0 });
      setError(e instanceof Error ? e.message : "Credential validation failed.");
    }
    finally { setBusy(false); }
  }

  async function run() {
    setBusy(true); setError(""); setOutput("");
    const aiTraceId = newAiId(); const aiStartedAt = performance.now();
    const aiInput = [{ role: "user" as const, content: prompt }]; let aiCaptured = false;
    try {
      const response = await fetch("/api/providers", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ action: "playground", key, provider, model, prompt, accountId }), cache: "no-store" });
      const data = await response.json();
      if (!response.ok || !data.ok) {
        aiCaptured = true;
        captureAiGeneration({ traceId: aiTraceId, sessionId: null, spanName: "playground_prompt", provider, model, input: aiInput, latencyMs: performance.now() - aiStartedAt, httpStatus: typeof data.status === "number" ? data.status : response.status, error: String(data.output || data.error || "The model request failed.").slice(0, 300) });
        throw new Error(data.output || data.error || "The model request failed.");
      }
      aiCaptured = true;
      captureAiGeneration({ traceId: aiTraceId, sessionId: null, spanName: "playground_prompt", provider, model, input: aiInput, output: data.output || "", latencyMs: performance.now() - aiStartedAt, httpStatus: typeof data.status === "number" ? data.status : response.status, maxTokens: 1024 });
      setOutput(data.output || "The provider returned an empty response.");
      posthog.capture("playground_request_run", { source: "playground_page", provider_id: provider, model_id: model, success: true });
    } catch (e) {
      if (!aiCaptured) captureAiGeneration({ traceId: aiTraceId, sessionId: null, spanName: "playground_prompt", provider, model, input: aiInput, latencyMs: performance.now() - aiStartedAt, error: e instanceof Error ? e.message.slice(0, 300) : "Request failed" });
      posthog.capture("playground_request_run", { source: "playground_page", provider_id: provider, model_id: model, success: false });
      setError(e instanceof Error ? e.message : "The model request failed.");
    }
    finally { setBusy(false); }
  }

  async function pasteKey() {
    try {
      const value = await navigator.clipboard.readText();
      if (!value.trim()) { setError("Clipboard is empty."); return; }
      setKey(value.trim()); setModels([]); setModel(""); setOutput(""); setError(""); setValidated(false);
    } catch { setError("Clipboard access was blocked. Use Ctrl+V in the key field."); }
  }

  function clear() { setKey(""); setModels([]); setModel(""); setOutput(""); setError(""); setValidated(false); }

  return <main className="syn-shell"><section className="syn-main"><div className="syn-content">
    <div className="syn-eyebrow"><i/> SYN PLAYGROUND <i/> LIVE PROVIDER REQUESTS</div>
    <div className="syn-hero"><div><h1>Test the model.<br/><em>See the response.</em></h1><p>Run a real request against a supported provider using a temporary key. The key is held in page memory and is not saved to browser storage or the provider catalog.</p></div><div className="syn-hero-art"><div className="syn-orbit o1"/><div className="syn-orbit o2"/><div className="syn-core"><Code2 size={31}/></div></div></div>
    <section className="syn-panel">
      <div className="syn-panel-head"><div className="syn-icon"><KeyRound size={18}/></div><div><b>Temporary credentials</b><small>MEMORY ONLY · OFFICIAL PROVIDER ENDPOINTS</small></div><span className="syn-badge">NO STORAGE</span></div>
      <label htmlFor="play-provider">Provider</label><div className="syn-input"><select id="play-provider" value={provider} onChange={e=>{setProvider(e.target.value);setModels([]);setModel("");setValidated(false);setOutput("");}}>{providers.map(p=><option key={p.id} value={p.id}>{p.name}</option>)}</select><ChevronDown size={15}/></div>
      {provider==="cloudflare"&&<><label htmlFor="play-account">Cloudflare Account ID</label><div className="syn-input"><input id="play-account" value={accountId} onChange={e=>setAccountId(e.target.value.trim())} placeholder="32-character Cloudflare Account ID" maxLength={32}/></div></>}<label htmlFor="play-key">API key / token</label><div className="syn-input"><input id="play-key" type="password" value={key} onChange={e=>{setKey(e.target.value);setValidated(false);}} autoComplete="off" spellCheck={false} placeholder="Paste a provider key for this session only"/><button type="button" onClick={pasteKey}><ClipboardPaste size={14}/> Paste</button><button type="button" onClick={clear}><Trash2 size={14}/> Clear</button></div>
      <div className="syn-actions"><p><ShieldCheck size={13}/> Never paste a key into a public/shared device.</p><button className="syn-primary" disabled={busy||key.length<8||(provider==="cloudflare"&&accountId.length!==32)} onClick={validate}>{busy?<LoaderCircle className="spin" size={16}/>:<Activity size={16}/>} Validate & discover models <ArrowUpRight size={15}/></button></div>
      {validated&&<div className="syn-status"><CheckCircle2 size={15}/> Provider accepted the credential. {models.length} models discovered.</div>}
    </section>
    {models.length>0&&<section className="syn-panel">
      <div className="syn-panel-head"><div className="syn-icon"><Play size={18}/></div><div><b>Request playground</b><small>MODEL CALL · NON-STREAMING IN THIS VERSION</small></div><span className="syn-badge">LIVE REQUEST</span></div>
      <label htmlFor="play-model">Model</label><div className="syn-input"><select id="play-model" value={model} onChange={e=>setModel(e.target.value)}>{models.map(m=><option key={m.id} value={m.id}>{m.name||m.id}</option>)}</select><ChevronDown size={15}/></div>
      <label htmlFor="play-prompt">Prompt</label><textarea id="play-prompt" className="syn-play-prompt" value={prompt} onChange={e=>setPrompt(e.target.value)} maxLength={12000} rows={5}/>
      <div className="syn-actions"><p>{prompt.length.toLocaleString()} / 12,000 characters</p><button className="syn-primary" disabled={busy||!model||!prompt.trim()||(provider==="cloudflare"&&accountId.length!==32)} onClick={run}>{busy?<LoaderCircle className="spin" size={16}/>:<Play size={16}/>} Run model request <ArrowUpRight size={15}/></button></div>
      {output&&<><label>Model response</label><pre className="syn-code-preview">{output}</pre></>}
    </section>}
    {error&&<div className="syn-status">{error}</div>}
    <div className="syn-principles"><div><ShieldCheck size={17}/><span><b>Keys stay temporary</b><small>Not written to Firestore, localStorage or URLs.</small></span></div><div><Activity size={17}/><span><b>Official upstream</b><small>Requests go only to the selected provider adapter.</small></span></div><div><Code2 size={17}/><span><b>Honest capability labels</b><small>Streaming and advanced compatibility tests are not claimed here yet.</small></span></div></div>
    <footer className="syn-footer"><span>SYN CHECK / PLAYGROUND</span><span>INSPECTABLE REQUESTS <i/> TEMPORARY CREDENTIALS</span></footer>
  </div></section></main>;
}
