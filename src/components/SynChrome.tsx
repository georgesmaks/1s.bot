"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";

const items = [
  { href: "/", label: "Check" },
  { href: "/developers", label: "Tools" },
  { href: "/providers", label: "Providers" },
  { href: "/status", label: "Status" },
  { href: "/developers/api-inspector", label: "Developers" },
  { href: "/docs", label: "Docs" },
  { href: "/about", label: "About" },
];

export default function SynChrome() {
  const pathname = usePathname();
  const navRef = useRef<HTMLElement>(null);
  const linkRefs = useRef<Array<HTMLAnchorElement | null>>([]);
  const indicatorRef = useRef<HTMLSpanElement>(null);
  const [reducedMotion, setReducedMotion] = useState(false);
  const [reducedTransparency, setReducedTransparency] = useState(false);
  const [mounted, setMounted] = useState(false);
  const [gatherReplay, setGatherReplay] = useState(0);

  const activeIndex = pathname === "/" ? 0
    : pathname === "/providers" ? 2
    : pathname === "/status" ? 3
    : pathname.startsWith("/developers/api-inspector") || pathname.startsWith("/playground") ? 4
    : pathname.startsWith("/developers") ? 1 : -1;

  const measure = useCallback(() => {
    const nav = navRef.current?.querySelector(".syn-global-links") as HTMLElement | null;
    const indicator = indicatorRef.current;
    const link = activeIndex >= 0 ? linkRefs.current[activeIndex] : null;
    if (!nav || !indicator || !link) return;
    const navRect = nav.getBoundingClientRect();
    const rect = link.getBoundingClientRect();
    indicator.style.width = rect.width + "px";
    indicator.style.transform = "translateX(" + (rect.left - navRect.left) + "px)";
    indicator.style.opacity = "1";
  }, [activeIndex]);

  useEffect(() => {
    const media = window.matchMedia("(prefers-reduced-motion: reduce)");
    const transparency = window.matchMedia("(prefers-reduced-transparency: reduce)");
    const update = () => { setReducedMotion(media.matches); setReducedTransparency(transparency.matches); };
    update();
    media.addEventListener("change", update);
    transparency.addEventListener("change", update);
    const seen = sessionStorage.getItem("syn-wordmark-gathered") === "1";
    const frame = requestAnimationFrame(() => {
      setMounted(true);
      if (!seen && !media.matches) document.documentElement.classList.add("syn-gather-once");
    });
    if (!seen && !media.matches) sessionStorage.setItem("syn-wordmark-gathered", "1");
    return () => {
      cancelAnimationFrame(frame);
      media.removeEventListener("change", update);
      transparency.removeEventListener("change", update);
    };
  }, []);

  useLayoutEffect(() => {
    if (!mounted) return;
    const nav = navRef.current;
    measure();
    const observer = nav ? new ResizeObserver(measure) : null;
    if (nav) observer?.observe(nav);
    linkRefs.current.forEach(link => { if (link) observer?.observe(link); });
    window.addEventListener("resize", measure);
    return () => { observer?.disconnect(); window.removeEventListener("resize", measure); };
  }, [mounted, measure]);

  const replay = () => { if (!reducedMotion) setGatherReplay(value => value + 1); };
  useEffect(() => {
    document.documentElement.classList.toggle("syn-reduced-transparency", reducedTransparency);
    return () => document.documentElement.classList.remove("syn-reduced-transparency");
  }, [reducedTransparency]);

  return <header className={"syn-global-nav " + (reducedTransparency ? "is-reduced-transparency" : "")} ref={navRef}>
    <Link href="/" className={"syn-global-wordmark " + (gatherReplay ? "syn-replay-" + (gatherReplay % 2) : "")} aria-label="SYN home" onClick={replay} onMouseEnter={replay} onTouchStart={replay}>
      <svg className="syn-mark" viewBox="0 0 32 32" aria-hidden="true" focusable="false">
        <path className="syn-mark-track" d="M3 17h7l4-9 5 16 4-8h6" />
        <path className="syn-mark-pulse" pathLength="100" d="M3 17h7l4-9 5 16 4-8h6" />
        <circle className="syn-mark-node" cx="29" cy="16" r="1.8" />
      </svg>
      <span className="syn-word" key={gatherReplay}><span className="syn-letter syn-letter-s">S</span><span className="syn-letter syn-letter-y">y</span><span className="syn-letter syn-letter-n">n</span></span>
    </Link>
    <nav aria-label="Main navigation" className="syn-global-links">
      {items.map((item, index) => <Link key={item.href} href={item.href} ref={node => { linkRefs.current[index] = node; }} className={"syn-global-link " + (activeIndex === index ? "is-active" : "")}>{item.label}</Link>)}
      <span className="syn-nav-indicator" ref={indicatorRef} aria-hidden="true"/>
    </nav>
  </header>;
}
