import { NextResponse } from "next/server";
import { firestore } from "@/lib/firebase";
import { collection, getDocs, limit, query, orderBy } from "firebase/firestore";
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
