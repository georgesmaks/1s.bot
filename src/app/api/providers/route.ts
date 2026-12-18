import { NextResponse } from "next/server";
import { detectProvider, providers, validateCredential, runProviderPrompt } from "@/lib/providers";
export const runtime="nodejs";
function validKey(value:unknown): value is string { return typeof value==="string" && value.length>=8 && value.length<=4096 && !/[\r\n]/.test(value); }
export async function GET(){ return NextResponse.json({providers:providers.map(({id,name,description,website,docs,capabilities})=>({id,name,description,website,docs,capabilities}))},{headers:{"Cache-Control":"no-store"}}); }
export async function POST(request:Request){
 try {
  const data:unknown=await request.json();
  if(!data || typeof data!=="object") return NextResponse.json({error:"Invalid request."},{status:400});
  const input=data as Record<string,unknown>;
  if(input.action==="detect" && validKey(input.key)){ const result=detectProvider(input.key); return NextResponse.json({provider:result.provider?{id:result.provider.id,name:result.provider.name}:null,confidence:result.confidence},{headers:{"Cache-Control":"no-store"}}); }
  if(input.action==="validate" && validKey(input.key) && typeof input.provider==="string"){ const result=await validateCredential(input.provider,input.key); return NextResponse.json(result,{headers:{"Cache-Control":"no-store"}}); }
  if(input.action==="playground" && validKey(input.key) && typeof input.provider==="string" && typeof input.model==="string" && typeof input.prompt==="string" && input.prompt.length<=12000){ const result=await runProviderPrompt(input.provider,input.key,input.model,input.prompt); return NextResponse.json(result,{headers:{"Cache-Control":"no-store"}}); }
  return NextResponse.json({error:"Missing or invalid request fields."},{status:400});
 } catch { return NextResponse.json({error:"Invalid request."},{status:400}); }
}
