import { NextResponse } from "next/server";
export const runtime="nodejs";
export async function POST(request:Request){
 try {
  const data:unknown=await request.json();
  const q=data&&typeof data==="object"&&"question" in data?(data as {question?:unknown}).question:null;
  if(typeof q!=="string"||!q.trim()||q.length>3000) return NextResponse.json({error:"Enter a question (up to 3000 characters)."},{status:400});
  const key=process.env.GEMINI_API_KEY;
  const model=process.env.SYN_ASSISTANT_GEMINI_MODEL;
  if(!key||!model) return NextResponse.json({answer:"Syn AI is not enabled yet. Configure Firebase AI Logic on the Firebase Spark project and App Check to activate the built-in assistant. API validation and Playground remain available.",configured:false});
  const response=await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent?key=${encodeURIComponent(key)}`,{
   method:"POST",headers:{"content-type":"application/json"},
   body:JSON.stringify({systemInstruction:{parts:[{text:"You are Syn's built-in developer assistant. Help users understand API keys, provider authentication, model access, API testing and MCP. Never ask for or repeat secrets. Do not request API keys in chat. Be accurate and concise."}]},contents:[{parts:[{text:q}]}],generationConfig:{maxOutputTokens:700}}),
   signal:AbortSignal.timeout(20000),cache:"no-store"
  });
  if(!response.ok) return NextResponse.json({answer:"The AI assistant is temporarily unavailable. API checking and Playground remain available.",configured:true});
  const result=await response.json().catch(()=>({}));
  return NextResponse.json({answer:result.candidates?.[0]?.content?.parts?.map((p:{text?:string})=>p.text??"").join("\n")??"No response.",configured:true});
 } catch { return NextResponse.json({answer:"Assistant request failed. API tools remain available.",configured:true}); }
}
