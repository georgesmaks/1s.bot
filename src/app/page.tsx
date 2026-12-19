"use client";

import Link from "next/link";
import { Activity, ArrowRight, ArrowUpRight, CheckCircle2, Code2, Layers3, LockKeyhole, Radar, ShieldCheck, Zap } from "lucide-react";

const capabilities = [
  { icon: Activity, title: "Live API diagnostics", description: "Inspect public endpoints and understand response health, status codes, and latency." },
  { icon: Layers3, title: "Response intelligence", description: "Review response headers, content type, redirects, and server metadata." },
  { icon: Code2, title: "Structured response analysis", description: "Preview response payloads and identify JSON structure without storing credentials." },
];

export default function Home() {
  return (
    <main className="home-shell">
      <header className="home-nav">
        <Link className="brand" href="/" aria-label="Syn home">
          <span className="brand-mark"><Activity size={19} /></span>
          <span className="brand-name">syn<span>.</span></span>
        </Link>
        <nav className="home-nav-links" aria-label="Main navigation">
          <Link className="home-nav-link current" href="/">Home</Link>
          <Link className="home-nav-link" href="/tools">Tools</Link>
          <Link className="home-nav-cta" href="/tools">Open API tools <ArrowUpRight size={15} /></Link>
        </nav>
      </header>

      <section className="home-hero">
        <div className="home-hero-copy">
          <div className="eyebrow"><span /> API INTELLIGENCE <i /> BUILT FOR DEVELOPERS</div>
          <h1>Understand your API.<br /><span>Beyond the response.</span></h1>
          <p>One workspace for endpoint diagnostics, response headers, and structured API insights. Fast, focused, and designed to make every response clearer.</p>
          <div className="home-actions">
            <Link className="home-primary" href="/tools">Explore API tools <ArrowRight size={17} /></Link>
            <a className="home-secondary" href="#capabilities">Discover capabilities</a>
          </div>
          <div className="home-trust"><span><ShieldCheck size={15} /> Public endpoints only</span><i /><span><LockKeyhole size={14} /> No credentials stored</span></div>
        </div>
        <div className="home-visual" aria-hidden="true">
          <div className="home-orbit orbit-one" /><div className="home-orbit orbit-two" /><div className="home-orbit orbit-three" />
          <div className="home-core"><Activity size={43} /></div>
          <span className="home-node node-one" /><span className="home-node node-two" /><span className="home-node node-three" />
          <div className="home-float-card"><span className="online-dot" /> ENGINE READY <b>LIVE</b></div>
          <div className="home-float-code"><span>HTTP RESPONSE</span><strong>200 <small>OK</small></strong><i /></div>
        </div>
      </section>

      <section className="home-capabilities" id="capabilities">
        <div className="section-heading">
          <div><div className="mini-label">THE WORKSPACE</div><h2>Everything starts with a clearer signal.</h2></div>
          <Link href="/tools" className="section-link">View all tools <ArrowUpRight size={15} /></Link>
        </div>
        <div className="capability-grid">
          {capabilities.map(({ icon: Icon, title, description }, index) => (
            <article className="capability-card" key={title}>
              <div className="capability-icon"><Icon size={19} /></div>
              <div className="capability-index">0{index + 1}</div>
              <h3>{title}</h3><p>{description}</p>
              <Link href="/tools" aria-label={`Open tools for ${title}`}>Explore <ArrowUpRight size={14} /></Link>
            </article>
          ))}
        </div>
      </section>

      <section className="home-bottom-cta">
        <div><div className="mini-label">READY WHEN YOU ARE</div><h2>Your next API insight starts here.</h2><p>Open the tools workspace and run your first diagnostic.</p></div>
        <Link href="/tools">Open API tools <ArrowRight size={16} /></Link>
      </section>
      <footer className="home-footer"><span>© 2026 SYN SYSTEMS</span><span>ENGINEERED FOR CLARITY <i /> API INTELLIGENCE</span></footer>
    </main>
  );
}
