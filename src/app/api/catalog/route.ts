import { NextResponse } from "next/server";
import { firestore } from "@/lib/firebase";
import { collection, getDocs, limit, query, orderBy, addDoc, serverTimestamp } from "firebase/firestore";
export const runtime="nodejs";
const fallback=[
 {id:"openai",name:"OpenAI",description:"GPT and developer APIs",website:"https://openai.com",docs:"https://platform.openai.com/docs"},
 {id:"gemini",name:"Google Gemini",description:"Gemini API and multimodal models",website:"https://ai.google.dev",docs:"https://ai.google.dev/gemini-api/docs"},
 {id:"anthropic",name:"Anthropic",description:"Claude API",website:"https://anthropic.com",docs:"https://docs.anthropic.com"},
 {id:"groq",name:"Groq",description:"Fast model inference",website:"https://groq.com",docs:"https://console.groq.com/docs"},
 {id:"mistral",name:"Mistral AI",description:"Mistral models and APIs",website:"https://mistral.ai",docs:"https://docs.mistral.ai"}
];
export async function GET(){
 try { if(firestore){ const snap=await getDocs(query(collection(firestore,"providerCatalog"),orderBy("name"),limit(100))); return NextResponse.json({providers:[...fallback,...snap.docs.map(d=>({id:d.id,...d.data()}))].filter((v,i,a)=>a.findIndex(x=>x.id===v.id)===i)}); } } catch {}
 return NextResponse.json({providers:fallback});
}
export async function POST(request:Request){
 try {
  const data:unknown=await request.json(); if(!data||typeof data!=="object") return NextResponse.json({error:"Invalid provider data."},{status:400});
  const p=data as Record<string,unknown>; const name=typeof p.name==="string"?p.name.trim():""; const website=typeof p.website==="string"?p.website.trim():""; const docs=typeof p.docs==="string"?p.docs.trim():"";
  if(name.length<2||name.length>80||!/^https:\/\//i.test(website)||!/^https:\/\//i.test(docs)) return NextResponse.json({error:"Add a provider name and official HTTPS website and documentation URLs."},{status:400});
  const id=name.toLowerCase().replace(/[^a-z0-9]+/g,"-").replace(/^-|-$/g,"").slice(0,50); if(!id) return NextResponse.json({error:"Provider name must contain Latin letters or numbers for a unique catalog id."},{status:400});
  if(!firestore) return NextResponse.json({error:"The cloud catalog is not configured. The provider was not saved."},{status:503});
  const ref=await addDoc(collection(firestore,"providerCatalog"),{name,description:typeof p.description==="string"?p.description.slice(0,300):"Custom provider",website,docs,verified:false,createdAt:serverTimestamp()});
  return NextResponse.json({id:ref.id,name,verified:false,message:"Provider saved to catalog. API validation is not yet supported for custom providers."},{status:201});
 } catch { return NextResponse.json({error:"Unable to save provider. Check Firebase access."},{status:503}); }
}
