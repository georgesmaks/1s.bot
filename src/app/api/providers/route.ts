import { NextResponse } from "next/server";
import { detectProvider, providers, validateCredential, runProviderPrompt } from "@/lib/providers";
export const runtime="nodejs";
const WINDOW=60_000,MAX_REQUESTS=12;
const requests=new Map<string,{count:number;reset:number}>();
function rateLimited(request:Request){
 const forwarded=request.headers.get("x-forwarded-for")?.split(",")[0]?.trim()||"unknown";
 const now=Date.now(); const old=requests.get(forwarded);
 if(!old||now>old.reset){requests.set(forwarded,{count:1,reset:now+WINDOW});return false;}
 if(old.count>=MAX_REQUESTS)return true;
 old.count+=1;return false;
}
function validKey(value:unknown): value is string { return typeof value==="string" && value.length>=8 && value.length<=4096 && !/[\r\n]/.test(value); }
export async function GET(){ return NextResponse.json({providers:providers.map(({id,name,description,website,docs,capabilities})=>({id,name,description,website,docs,capabilities}))},{headers:{"Cache-Control":"no-store"}}); }
export async function POST(request:Request){
 if(rateLimited(request))return NextResponse.json({error:"Too many requests. Please retry shortly."},{status:429,headers:{"Retry-After":"60","Cache-Control":"no-store"}});
 try {
  const declaredLength=Number(request.headers.get("content-length")||"0");
  if(declaredLength>16_384)return NextResponse.json({error:"Request is too large."},{status:413});
  if(!request.body)return NextResponse.json({error:"Invalid request."},{status:400});
  const reader=request.body.getReader();
  const chunks:Uint8Array[]=[];
  let total=0;
  try {
   while(true){
    const {done,value}=await reader.read();
    if(done)break;
    total+=value.byteLength;
    if(total>16_384){await reader.cancel();return NextResponse.json({error:"Request is too large."},{status:413});}
    chunks.push(value);
   }
  } finally { reader.releaseLock(); }
  const raw=new TextDecoder().decode(Buffer.concat(chunks.map(chunk=>Buffer.from(chunk))));
  let data:unknown;
  try { data=JSON.parse(raw); } catch { return NextResponse.json({error:"Invalid request."},{status:400}); }
  if(!data || typeof data!=="object") return NextResponse.json({error:"Invalid request."},{status:400});
  const input=data as Record<string,unknown>;
  if(input.action==="detect" && validKey(input.key)){ const result=detectProvider(input.key); return NextResponse.json({provider:result.provider?{id:result.provider.id,name:result.provider.name}:null,confidence:result.confidence},{headers:{"Cache-Control":"no-store"}}); }
  if(input.action==="validate" && validKey(input.key) && typeof input.provider==="string"){ const result=await validateCredential(input.provider,input.key,typeof input.accountId==="string"?input.accountId.slice(0,64):""); return NextResponse.json(result,{headers:{"Cache-Control":"no-store"}}); }
  if(input.action==="playground" && validKey(input.key) && typeof input.provider==="string" && typeof input.model==="string" && input.model.length<=180 && typeof input.prompt==="string" && input.prompt.length<=12000){ const result=await runProviderPrompt(input.provider,input.key,input.model,input.prompt,typeof input.accountId==="string"?input.accountId.slice(0,64):""); return NextResponse.json(result,{headers:{"Cache-Control":"no-store"}}); }
  return NextResponse.json({error:"Missing or invalid request fields."},{status:400});
 } catch { return NextResponse.json({error:"Invalid request."},{status:400}); }
}
