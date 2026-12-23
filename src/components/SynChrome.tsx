"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useCallback, useLayoutEffect, useRef } from "react";

const items = [
  { href: "/", label: "API Check" },
  { href: "/developers", label: "Tools" },
  { href: "/providers", label: "Providers" },
  { href: "/status", label: "Status" },
  { href: "/developers/api-inspector", label: "Developers" },
  { href: "/docs", label: "Docs" },
  { href: "/about", label: "About" },
];

function SynMark() {
  return (
    <svg className="syn-brand-mark" viewBox="0 0 36 36" role="img" aria-label="One signal">
      <path className="syn-brand-mark-one" d="M8 11 13 7V29" />
      <path className="syn-brand-mark-wave" d="M27 11C18 8 16 15 22 18C29 21 26 29 17.5 25" />
      <circle className="syn-brand-mark-beacon" cx="27" cy="11" r="2.1" />
    </svg>
  );
}

export default function SynChrome() {
  const pathname = usePathname();
  const navRef = useRef<HTMLElement>(null);
  const linkRefs = useRef<Array<HTMLAnchorElement | null>>([]);
  const indicatorRef = useRef<HTMLSpanElement>(null);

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

  useLayoutEffect(() => {
    const nav = navRef.current;
    measure();
    const observer = nav ? new ResizeObserver(measure) : null;
    if (nav) observer?.observe(nav);
    linkRefs.current.forEach(link => { if (link) observer?.observe(link); });
    window.addEventListener("resize", measure);
    return () => {
      observer?.disconnect();
      window.removeEventListener("resize", measure);
    };
  }, [measure]);

  return (
    <header className="syn-global-nav" ref={navRef}>
      <Link href="/" className="syn-global-wordmark" aria-label="Syn — one signal, clear answers">
        <SynMark />
        <span className="syn-brand-name">Syn</span>
      </Link>
      <nav aria-label="Main navigation" className="syn-global-links">
        {items.map((item, index) => (
          <Link
            key={item.href}
            href={item.href}
            ref={node => { linkRefs.current[index] = node; }}
            className={"syn-global-link " + (activeIndex === index ? "is-active" : "")}
          >
            {item.label}
          </Link>
        ))}
        <span className="syn-nav-indicator" ref={indicatorRef} aria-hidden="true" />
      </nav>
    </header>
  );
}
