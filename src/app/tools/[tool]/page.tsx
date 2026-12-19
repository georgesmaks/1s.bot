"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import { Activity, ArrowLeft, ArrowUpRight, LoaderCircle, Network, ShieldCheck } from "lucide-react";

const labels: Record<string,{title:string;desc:string;placeholder:string;mode:string}> = {
 "dns-lookup":{title:"DNS Lookup",desc:"Resolve public DNS records for a domain.",placeholder:"example.com",mode:"dns"},
 "dns-propagation":{title:"DNS Propagation",desc:"Compare answers from independent public DNS-over-HTTPS resolvers. This is a resolver comparison, not a worldwide probe network.",placeholder:"example.com",mode:"propagation"},
 "ssl-checker":{title:"SSL Certificate Checker",desc:"Inspect the TLS certificate presented by a public HTTPS host.",placeholder:"https://example.com",mode:"tls"},
 "security-headers":{title:"Security Headers",desc:"Inspect the HTTP security headers returned by a public website.",placeholder:"https://example.com",mode:"headers"},
 "uptime-check":{title:"Uptime Check",desc:"Run an on-demand availability check. This is not continuous background monitoring.",placeholder:"https://example.com",mode:"uptime"},
 "api-tester":{title:"API Tester",desc:"Run a safe GET diagnostic against a public API endpoint.",placeholder:"https://api.example.com/health",mode:"api"},
};
type Props={params:Promise<{tool:string}>};
export default function ToolPage({params}:Props){
 const [tool,setTool]=useState("dns-lookup"); const [value,setValue]=useState(""); const [loading,setLoading]=useState(false); const [data,setData]=useState<unknown>(null); const [error,setError]=useState("");
 // Route params are resolved by Next.js before rendering this client component via the URL segment.
 const slug=typeof window!=="undefined"?window.location.pathname.split("/").filter(Boolean).at(-1)||tool:tool;
 const meta=labels[slug]||labels["dns-lookup"];
 async function run(e:FormEvent){e.preventDefault();setLoading(true);setError("");setData(null);try{
   if(meta.mode==="propagation"){
     const q=encodeURIComponent(value.trim());const resolvers=[["Google","https://dns.google/resolve?name="+q+"&type=A"],["Cloudflare","https://cloudflare-dns.com/dns-query?name="+q+"&type=A"],["Quad9","https://dns.quad9.net:5053/dns-query?name="+q+"&type=A"]];
     const rows=await Promise.all(resolvers.map(async([name,url])=>{try{const r=await fetch(url,{headers:{accept:"application/dns-json"}});const j=await r.json();return {resolver:name,status:r.status,answers:(j.Answer||[]).map((a:{data:string;type:number})=>a.data),error:null};}catch(c){return {resolver:name,status:0,answers:[],error:c instanceof Error?c.message:"Resolver request failed"};}}));setData(rows);
   }else{
     const r=await fetch("/api/tools", {method:"POST",headers:{"content-type":"application/json"},body:JSON.stringify({mode:meta.mode,value})});const j=await r.json();if(!r.ok)throw new Error(j.error||"The check failed.");setData(j);
   }
 }catch(c){setError(c instanceof Error?c.message:"Unexpected error.");}finally{setLoading(false)}}
 return <main className="app-shell"><aside className="sidebar"><Link className="brand" href="/"><span className="brand-mark"><Activity size={19}/></span><span className="brand-name">syn<span>.</span></span></Link><div className="workspace-label">WORKSPACE <span>PERSONAL</span></div><Link className="nav-item" href="/">Main</Link><Link className="nav-item active" href="/tools"><Network size={17}/> Tools Hub</Link><div className="sidebar-bottom"><div className="engine-row"><span className="online-dot"/> SYN TOOLKIT</div><div className="sidebar-version">SYN API CHECK <b>v1.0</b></div></div></aside><section className="main-area"><header className="topbar"><div className="crumb"><Link href="/tools">Tools Hub</Link><span>›</span><b>{meta.title}</b></div><div className="top-right"><span className="secure"><ShieldCheck size={13}/> Public targets only</span><span className="avatar">S</span></div></header><div className="content"><Link href="/tools" className="tool-back"><ArrowLeft size={14}/> All tools</Link><div className="hero-line"><div className="page-intro"><div className="eyebrow"><span/> SYN TOOLKIT <i/> DIAGNOSTIC</div><h1>{meta.title.split(" ").slice(0,-1).join(" ")||meta.title}<br/><span>{meta.title.split(" ").at(-1)}</span></h1><p>{meta.desc}</p></div></div><form className="checker" onSubmit={run}><div className="checker-head"><div className="checker-icon"><Network size={17}/></div><div><b>{meta.title}</b><span>ON-DEMAND PUBLIC DIAGNOSTIC</span></div><div className="method-pill">LIVE <i/> CHECK</div></div><label htmlFor="target">Domain or URL</label><div className="url-field"><Network size={18}/><input id="target" value={value} onChange={e=>setValue(e.target.value)} placeholder={meta.placeholder} required/><kbd>Enter ↵</kbd></div><div className="form-bottom"><span><ShieldCheck size={14}/> Public destinations only <i/> No credentials stored</span><button type="submit" disabled={loading||!value.trim()}>{loading?<><LoaderCircle className="spin" size={16}/> Checking</>:<>Run check <ArrowUpRight size={16}/></>}</button></div>{error&&<div className="inline-error">{error}</div>}</form>{loading&&<div className="loading-panel"><LoaderCircle className="spin" size={30}/><b>Running diagnostic</b><span>Resolving target → Inspecting response → Preparing results</span></div>}{data!==null&&<section className="results"><div className="result-card"><div className="card-heading"><div><ShieldCheck size={17}/><b>Diagnostic result</b></div><span>LIVE RESPONSE</span></div><pre className="response-pre">{JSON.stringify(data,null,2)}</pre></div></section>}<p className="disclaimer">Checks are on-demand. DNS propagation compares public resolvers, and uptime checks do not run continuously.</p><footer><span>© 2026 SYN SYSTEMS</span><span>ENGINEERED FOR CLARITY <i/> API INTELLIGENCE</span></footer></div></section></main>;
}
