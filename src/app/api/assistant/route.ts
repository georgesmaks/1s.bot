import { NextResponse } from "next/server";
export const runtime="nodejs";
export async function POST(request:Request){
 try {
  const data:unknown=await request.json(); const q=data&&typeof data==="object"&&"question" in data?(data as {question?:unknown}).question:null;
  if(typeof q!=="string"||!q.trim()||q.length>3000) return NextResponse.json({error:"Enter a question (up to 3000 characters)."},{status:400});
  const key=process.env.GEMINI_API_KEY;
  if(!key) return NextResponse.json({answer:"The Syn assistant is not connected yet. Add a free Gemini API key as GEMINI_API_KEY in Vercel to enable AI help. Provider checking and Playground work independently.",configured:false});
  const response=await fetch(`https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent?key=${encodeURIComponent(key)}`,{method:"POST",headers:{"content-type":"application/json"},body:JSON.stringify({systemInstruction:{parts:[{text:"You are Syn's built-in developer assistant. Help users understand API keys, provider authentication, model access, API testing and MCP. Never ask for or repeat secrets. Explain that keys are never stored. Be accurate and concise."}]},contents:[{parts:[{text:q}]}]}),signal:AbortSignal.timeout(20000),cache:"no-store"});
  const result=await response.json().catch(()=>({})); if(!response.ok) return NextResponse.json({answer:"The assistant provider is temporarily unavailable. API checking remains available.",configured:true},{status:200});
  return NextResponse.json({answer:result.candidates?.[0]?.content?.parts?.map((p:{text?:string})=>p.text??"").join("\n")??"No response.",configured:true});
 } catch { return NextResponse.json({answer:"Assistant request failed. The API checker is still available.",configured:true}); }
}
