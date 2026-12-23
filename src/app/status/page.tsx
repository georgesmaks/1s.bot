import { ArrowUpRight, Radio, ShieldCheck } from "lucide-react";
import AssistantContextPublisher from "@/components/AssistantContextPublisher";

const sources = [
  { name: "OpenRouter", scope: "API gateway and model routing", url: "https://status.openrouter.ai/" },
  { name: "Groq", scope: "Inference API and developer platform", url: "https://status.groq.com/" },
  { name: "Google AI Studio", scope: "Gemini Developer API", url: "https://aistudio.google.com/status" },
  { name: "Cloudflare", scope: "Workers AI platform", url: "https://www.cloudflarestatus.com/" },
];

export default function StatusPage() {
  return <main className="syn-shell"><AssistantContextPublisher context={{ facts: { monitoringStatus: "not_active", officialSourceCount: sources.length } }} /><section className="syn-main"><div className="syn-content">
    <div className="syn-eyebrow"><i/> SYN STATUS <i/> PROVIDER-REPORTED SOURCES</div>
    <div className="syn-hero"><div><h1>Service status.<br/><em>Evidence first.</em></h1><p>Open the official status source for each provider. SYN&apos;s independent synthetic monitoring and historical reliability measurements are not active yet, so no live uptime verdict is presented here.</p></div><div className="syn-hero-art"><div className="syn-orbit o1"/><div className="syn-orbit o2"/><div className="syn-core"><Radio size={31}/></div></div></div>
    <section className="syn-panel"><div className="syn-panel-head"><div className="syn-icon"><ShieldCheck size={18}/></div><div><b>Monitoring coverage</b><small>TRANSPARENT CAPABILITY STATUS</small></div><span className="syn-badge">NOT YET ACTIVE</span></div><p className="syn-muted">Official provider status pages are external sources. SYN does not yet collect independent probes, latency percentiles, sample counts or incident history. A provider status page being green is not proof that every model or API route works.</p></section>
    <div className="syn-model-list">{sources.map(source=><article className="syn-status" key={source.name}><div><b>{source.name}</b><small>{source.scope}</small></div><a href={source.url} target="_blank" rel="noreferrer">Open official status <ArrowUpRight size={14}/></a></article>)}</div>
    <footer className="syn-footer"><span>SYN CHECK / STATUS</span><span>OFFICIAL SOURCES <i/> INDEPENDENT MONITORING PENDING</span></footer>
  </div></section></main>;
}
