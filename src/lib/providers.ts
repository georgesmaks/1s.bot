export type ProviderId = "openai" | "gemini" | "anthropic" | "groq" | "mistral";
export type Provider = {
  id: ProviderId; name: string; description: string; website: string; docs: string;
  auth: "bearer" | "x-api-key"; capabilities: string[]; detect: (key: string) => boolean;
};
export const providers: Provider[] = [
  { id:"openai", name:"OpenAI", description:"API for GPT models, embeddings, audio and other AI capabilities.", website:"https://openai.com", docs:"https://platform.openai.com/docs", auth:"bearer", capabilities:["Chat Completions","Models","Embeddings","Audio"], detect:key=>key.startsWith("sk-") && !key.startsWith("sk-ant-") },
  { id:"gemini", name:"Google Gemini", description:"Gemini models for generation, multimodal input and structured output.", website:"https://ai.google.dev", docs:"https://ai.google.dev/gemini-api/docs", auth:"bearer", capabilities:["Generate Content","Models","Multimodal"], detect:key=>key.startsWith("AIza") },
  { id:"anthropic", name:"Anthropic Claude", description:"Claude models for reasoning, coding and text generation.", website:"https://anthropic.com", docs:"https://docs.anthropic.com", auth:"x-api-key", capabilities:["Messages","Models","Token Counting"], detect:key=>key.startsWith("sk-ant-") },
  { id:"groq", name:"Groq", description:"Fast inference API with an OpenAI-compatible interface.", website:"https://groq.com", docs:"https://console.groq.com/docs", auth:"bearer", capabilities:["Chat Completions","Models"], detect:key=>key.startsWith("gsk_") },
  { id:"mistral", name:"Mistral AI", description:"Models for chat, embeddings, OCR and agent workflows.", website:"https://mistral.ai", docs:"https://docs.mistral.ai", auth:"bearer", capabilities:["Chat Completions","Models","Embeddings"], detect:()=>false }
];
export function detectProvider(key: string): { provider: Provider | null; confidence: "high" | "low" | "none" } {
  const match = providers.filter(p=>p.detect(key));
  if (match.length === 1) return {provider:match[0],confidence:"high"};
  return {provider:null,confidence:match.length?"low":"none"};
}
export function getProvider(id: string) { return providers.find(p=>p.id===id) ?? null; }
type ProviderResult = { ok:boolean; status:number; message:string; models?:Array<{id:string;name?:string;description?:string}> };
const timeout = (ms:number) => AbortSignal.timeout(ms);
export async function validateCredential(providerId: string, key: string): Promise<ProviderResult> {
  const provider=getProvider(providerId);
  if(!provider) return {ok:false,status:400,message:"Unsupported provider. Use the custom provider workflow."};
  const headers:Record<string,string> = provider.auth==="x-api-key" ? {"x-api-key":key,"anthropic-version":"2023-06-01"} : {authorization:`Bearer ${key}`};
  try {
    let endpoint="";
    if(providerId==="openai") endpoint="https://api.openai.com/v1/models";
    if(providerId==="gemini") endpoint="https://generativelanguage.googleapis.com/v1beta/models";
    if(providerId==="anthropic") endpoint="https://api.anthropic.com/v1/models?limit=100";
    if(providerId==="groq") endpoint="https://api.groq.com/openai/v1/models";
    if(providerId==="mistral") endpoint="https://api.mistral.ai/v1/models";
    if(providerId==="gemini") headers={"x-goog-api-key":key};
    const response=await fetch(endpoint,{headers,signal:timeout(12000),cache:"no-store"});
    const body=await response.json().catch(()=>({}));
    if(!response.ok) return {ok:false,status:response.status,message:`Provider rejected the credential (HTTP ${response.status}).`};
    const rows=Array.isArray(body.data)?body.data:Array.isArray(body.models)?body.models:[];
    const models=rows.map((row:Record<string,unknown>)=>({id:String(row.id??row.name??""),name:String(row.displayName??row.name??row.id??""),description:typeof row.description==="string"?row.description.slice(0,240):undefined})).filter((m:{id:string})=>m.id).slice(0,200);
    return {ok:true,status:response.status,message:"Credential accepted by the provider.",models};
  } catch { return {ok:false,status:0,message:"The provider could not be reached. Check connectivity and try again."}; }
}
export async function runProviderPrompt(providerId:string,key:string,model:string,prompt:string):Promise<{ok:boolean;status:number;output:string}> {
  const provider=getProvider(providerId);
  if(!provider || !model || !prompt.trim()) return {ok:false,status:400,output:"Choose a provider, model and prompt."};
  try {
    let endpoint=""; let headers:Record<string,string>={}; let body:Record<string,unknown>={};
    if(providerId==="gemini") {
      const modelName=model.replace(/^models\//,"");
      endpoint=`https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(modelName)}:generateContent`;
      headers={"x-goog-api-key":key};
      body={contents:[{parts:[{text:prompt}]}]};
    } else if(providerId==="anthropic") {
      endpoint="https://api.anthropic.com/v1/messages"; headers={"x-api-key":key,"anthropic-version":"2023-06-01"}; body={model,max_tokens:1024,messages:[{role:"user",content:prompt}]};
    } else {
      const base=providerId==="openai"?"https://api.openai.com/v1":providerId==="groq"?"https://api.groq.com/openai/v1":"https://api.mistral.ai/v1";
      endpoint=base+"/chat/completions"; headers={authorization:`Bearer ${key}`}; body={model,messages:[{role:"user",content:prompt}],max_tokens:1024};
    }
    const response=await fetch(endpoint,{method:"POST",headers:{"content-type":"application/json",...headers},body:JSON.stringify(body),signal:timeout(30000),cache:"no-store"});
    const data=await response.json().catch(()=>({}));
    if(!response.ok) return {ok:false,status:response.status,output:`Request rejected by provider (HTTP ${response.status}).`};
    const output=providerId==="gemini" ? data.candidates?.[0]?.content?.parts?.map((p:{text?:string})=>p.text??"").join("\n") : providerId==="anthropic" ? data.content?.map((p:{text?:string})=>p.text??"").join("\n") : data.choices?.[0]?.message?.content;
    return {ok:true,status:response.status,output:typeof output==="string"?output:"The provider returned a response that could not be displayed."};
  } catch { return {ok:false,status:0,output:"Request failed or timed out. Try again."}; }
}
