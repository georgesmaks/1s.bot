"use client";

import Link from "next/link";
import {usePathname} from "next/navigation";
import {useCallback,useEffect,useLayoutEffect,useRef,useState} from "react";

const items=[
  {href:"/developers",label:"Tools"},
  {href:"/developers/api-inspector",label:"API Inspector"},
  {href:"/providers",label:"Keys & Tokens"},
  {href:"/providers#mcp",label:"MCP"},
];

export default function SynChrome(){
  const pathname=usePathname();
  const navRef=useRef<HTMLElement>(null);
  const linkRefs=useRef<Array<HTMLAnchorElement|null>>([]);
  const indicatorRef=useRef<HTMLSpanElement>(null);
  const [reducedMotion,setReducedMotion]=useState(false);
  const [reducedTransparency,setReducedTransparency]=useState(false);
  const [mounted,setMounted]=useState(false);
  const [gatherReplay,setGatherReplay]=useState(0);

  const measure=useCallback(()=>{
    const nav=navRef.current?.querySelector(".syn-global-links") as HTMLElement | null, indicator=indicatorRef.current;
    const index=pathname==="/providers"?2:pathname.startsWith("/developers/api-inspector")?1:pathname.startsWith("/developers")?0:-1;
    const link=index>=0?linkRefs.current[index]:null;
    if(!nav||!indicator||!link)return;
    const navRect=nav.getBoundingClientRect(), rect=link.getBoundingClientRect();
    indicator.style.width=rect.width+"px";
    indicator.style.transform="translateX("+(rect.left-navRect.left)+"px)";
    indicator.style.opacity="1";
  },[pathname]);

  useEffect(()=>{
    const media=window.matchMedia("(prefers-reduced-motion: reduce)");
    const transparency=window.matchMedia("(prefers-reduced-transparency: reduce)");
    const update=()=>{setReducedMotion(media.matches);setReducedTransparency(transparency.matches);};
    update();media.addEventListener("change",update);transparency.addEventListener("change",update);
    const seen=sessionStorage.getItem("syn-wordmark-gathered")==="1";
    setMounted(true);
    if(!seen&&!media.matches){
      requestAnimationFrame(()=>document.documentElement.classList.add("syn-gather-once"));
      sessionStorage.setItem("syn-wordmark-gathered","1");
    }
    return()=>{media.removeEventListener("change",update);transparency.removeEventListener("change",update);};
  },[]);

  useLayoutEffect(()=>{
    if(!mounted)return;
    const nav=navRef.current;
    measure();
    const observer=nav?new ResizeObserver(measure):null;
    if(nav)observer?.observe(nav);
    linkRefs.current.forEach(link=>{if(link)observer?.observe(link);});
    window.addEventListener("resize",measure);
    return()=>{observer?.disconnect();window.removeEventListener("resize",measure);};
  },[mounted,measure]);

  const replay=()=>{
    if(reducedMotion)return;
    setGatherReplay(value=>value+1);
  };
  useEffect(()=>{document.documentElement.classList.toggle("syn-reduced-transparency",reducedTransparency);return()=>document.documentElement.classList.remove("syn-reduced-transparency");},[reducedTransparency]);

  const activeIndex=pathname==="/providers"?2:pathname.startsWith("/developers/api-inspector")?1:pathname.startsWith("/developers")?0:-1;

  return <header className={"syn-global-nav "+(reducedTransparency?"is-reduced-transparency":"")} ref={navRef}>
    <Link href="/" className={"syn-global-wordmark "+(gatherReplay?"syn-replay-"+(gatherReplay%2):"")} aria-label="SYN home" onClick={replay} onMouseEnter={replay} onTouchStart={replay}>
      <span className="syn-word" key={gatherReplay}><span className="syn-letter syn-letter-s">S</span><span className="syn-letter syn-letter-y">y</span><span className="syn-letter syn-letter-n">n</span></span><span className="syn-word-dot" aria-hidden="true"/><span className="syn-lockup">/ 1s</span>
    </Link>
    <nav aria-label="Main navigation" className="syn-global-links">
      {items.map((item,index)=><Link key={item.href} href={item.href} ref={node=>{linkRefs.current[index]=node;}} className={"syn-global-link "+(activeIndex===index?"is-active":"")}>{item.label}</Link>)}
      <span className="syn-nav-indicator" ref={indicatorRef} aria-hidden="true"/>
    </nav>
  </header>;
}
