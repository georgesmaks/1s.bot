"use client";
import {useEffect,useState} from "react";

export default function CheckerRing({checking,latency}:{checking:boolean;latency?:number|null}){
 const [reduced,setReduced]=useState(false);
 useEffect(()=>{
  const media=window.matchMedia("(prefers-reduced-motion: reduce)");
  const update=()=>setReduced(media.matches);
  update();media.addEventListener("change",update);
  return()=>media.removeEventListener("change",update);
 },[]);
 return <span className={"syn-checker-mark "+(checking&&!reduced?"is-checking":"")} aria-label={checking?"Checking":latency!=null?latency+" milliseconds":"1s"}>
  <svg viewBox="0 0 40 40" aria-hidden="true"><circle className="syn-ring-track" cx="20" cy="20" r="17"/><circle className="syn-ring-progress" cx="20" cy="20" r="17"/></svg>
  <b>1s</b>
 </span>;
}
