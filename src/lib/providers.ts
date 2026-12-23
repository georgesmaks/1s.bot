export type ProviderId = "openai" | "gemini" | "anthropic" | "groq" | "mistral" | "xai" | "openrouter" | "cloudflare";
export type Provider = {
  id: ProviderId; name: string; description: string; website: string; docs: string;
  auth: "bearer" | "x-api-key"; capabilities: string[]; detect: (key: string) => boolean;
};
export const providers: Provider[] = [
  { id:"openai", name:"OpenAI", description:"GPT models, embeddings, audio and tools.", website:"https://openai.com", docs:"https://platform.openai.com/docs", auth:"bearer", capabilities:["Chat Completions","Models","Embeddings","Audio"], detect:key=>key.startsWith("sk-proj-") || key.startsWith("sk-svcacct-") },
  { id:"gemini", name:"Google Gemini", description:"Gemini models, multimodal generation and structured output.", website:"https://ai.google.dev", docs:"https://ai.google.dev/gemini-api/docs", auth:"bearer", capabilities:["Generate Content","Models","Multimodal"], detect:key=>key.startsWith("AIza") || /^AQ\./i.test(key) },
  { id:"anthropic", name:"Anthropic Claude", description:"Claude models for reasoning, coding and text generation.", website:"https://anthropic.com", docs:"https://docs.anthropic.com", auth:"x-api-key", capabilities:["Messages","Models","Token Counting"], detect:key=>key.startsWith("sk-ant-") },
  { id:"groq", name:"Groq", description:"Fast inference API with an OpenAI-compatible interface.", website:"https://groq.com", docs:"https://console.groq.com/docs", auth:"bearer", capabilities:["Chat Completions","Models"], detect:key=>key.startsWith("gsk_") },
  { id:"mistral", name:"Mistral AI", description:"Mistral models for chat, embeddings, OCR and agent workflows.", website:"https://mistral.ai", docs:"https://docs.mistral.ai", auth:"bearer", capabilities:["Chat Completions","Models","Embeddings"], detect:()=>false },
  { id:"xai", name:"xAI Grok", description:"Grok inference API using the current Responses API and model catalog.", website:"https://x.ai", docs:"https://docs.grok.com/developers", auth:"bearer", capabilities:["Responses API","Models","Reasoning","Tools"], detect:()=>false },
  { id:"openrouter", name:"OpenRouter", description:"Unified model gateway with rotating free-model routing and OpenAI-compatible APIs.", website:"https://openrouter.ai", docs:"https://openrouter.ai/docs", auth:"bearer", capabilities:["Chat Completions","Models","Free model routing"], detect:key=>key.startsWith("sk-or-") },
  { id:"cloudflare", name:"Cloudflare Workers AI", description:"Cloudflare-hosted inference with a daily no-cost Workers Free allocation.", website:"https://www.cloudflare.com/developer-platform/products/workers-ai/", docs:"https://developers.cloudflare.com/workers-ai/", auth:"bearer", capabilities:["Model catalog","Text generation","Daily free allocation"], detect:key=>/^(?:cfk_|cfut_|cfat_)/i.test(key) },
];
export function detectProvider(key: string): { provider: Provider | null; confidence: "high" | "low" | "none" } {
  const normalized = key.trim();
  if (!normalized || normalized.length < 8 || normalized.length > 4096) {
    return { provider: null, confidence: "none" };
  }

  const match = providers.filter(provider => provider.detect(normalized));
  if (match.length === 1) return { provider: match[0], confidence: "high" };
  if (match.length > 1) return { provider: null, confidence: "low" };

  // Several providers use overlapping sk- prefixes; do not guess OpenAI.
  if (/^sk-/i.test(normalized)) return { provider: null, confidence: "low" };
  return { provider: null, confidence: "none" };
}
export function getProvider(id: string) { return providers.find(p=>p.id===id) ?? null; }
type ProviderResult = { ok:boolean; status:number; message:string; models?:Array<{id:string;name?:string;description?:string}> };
const timeout = (ms:number) => AbortSignal.timeout(ms);
function providerError(data: unknown, status: number) {
  const record = data && typeof data === "object" ? data as Record<string, unknown> : {};
  const nestedError = record.error && typeof record.error === "object" ? record.error as Record<string, unknown> : {};
  const errors = Array.isArray(record.errors) ? record.errors : [];
  const firstError = errors[0] && typeof errors[0] === "object" ? errors[0] as Record<string, unknown> : {};
  const message = nestedError.message ?? firstError.message ?? record.message ?? record.error ?? "";
  return typeof message === "string" && message.length
    ? `Provider rejected the request (HTTP ${status}): ${message.slice(0,240)}`
    : `Provider rejected the credential or request (HTTP ${status}).`;
}
export async function validateCredential(providerId: string, key: string, accountId=""): Promise<ProviderResult> {
  const provider=getProvider(providerId);
  if(!provider) return {ok:false,status:400,message:"Unsupported provider. Choose a supported integration."};
  let endpoint="";
  let headers:Record<string,string> = provider.auth==="x-api-key" ? {"x-api-key":key,"anthropic-version":"2023-06-01"} : {authorization:`Bearer ${key}`};
  if(providerId==="openai") endpoint="https://api.openai.com/v1/models";
  if(providerId==="gemini") { endpoint="https://generativelanguage.googleapis.com/v1beta/models"; headers={"x-goog-api-key":key}; }
  if(providerId==="anthropic") endpoint="https://api.anthropic.com/v1/models?limit=100";
  if(providerId==="groq") endpoint="https://api.groq.com/openai/v1/models";
  if(providerId==="mistral") endpoint="https://api.mistral.ai/v1/models";
  if(providerId==="xai") endpoint="https://api.grok.com/v1/models";
  if(providerId==="openrouter") endpoint="https://openrouter.ai/api/v1/key";
  if(providerId==="cloudflare") {
    if(!/^[a-f0-9]{32}$/i.test(accountId)) return {ok:false,status:400,message:"Enter the 32-character Cloudflare Account ID to validate Workers AI."};
    endpoint=`https://api.cloudflare.com/client/v4/accounts/${accountId}/ai/models/search?per_page=100&hide_experimental=true`;
  }
  try {
    const response=await fetch(endpoint,{headers,signal:timeout(15000),cache:"no-store"});
    const body=await response.json().catch(()=>({}));
    if(!response.ok) return {ok:false,status:response.status,message:providerError(body,response.status)};
    if(providerId==="cloudflare" && body.success===false) return {ok:false,status:400,message:providerError(body,400)};
    if(providerId==="openrouter") {
      const catalog=await fetch("https://openrouter.ai/api/v1/models",{headers,signal:timeout(15000),cache:"no-store"});
      const catalogBody=await catalog.json().catch(()=>({}));
      if(!catalog.ok) return {ok:false,status:catalog.status,message:providerError(catalogBody,catalog.status)};
      const rows=Array.isArray(catalogBody.data)?catalogBody.data:[];
      const models: Array<{id:string;name?:string;description?:string}> = rows.map((row:Record<string,unknown>)=>({id:String(row.id??""),name:String(row.name??row.id??""),description:typeof row.description==="string"?row.description.slice(0,240):undefined})).filter((m:{id:string})=>m.id).slice(0,250);
      models.unshift({id:"openrouter/free",name:"OpenRouter Free Router",description:"Automatically selects an available free model; subject to provider rate limits."});
      return {ok:true,status:response.status,message:"OpenRouter API key accepted.",models};
    }
    const rows=Array.isArray(body.data)?body.data:Array.isArray(body.models)?body.models:Array.isArray(body.result)?body.result:[];
    const models: Array<{id:string;name?:string;description?:string}> = rows.map((row:Record<string,unknown>)=>({id:String(row.id??row.model_id??row.name??""),name:String(row.displayName??row.name??row.model_id??row.id??""),description:typeof row.description==="string"?row.description.slice(0,240):undefined})).filter((m:{id:string})=>m.id).slice(0,250);
    if(providerId==="cloudflare") models.splice(100);

    return {ok:true,status:response.status,message:`Credential accepted by ${provider.name}.`,models};
  } catch { return {ok:false,status:0,message:`Could not reach ${provider.name}. Check network connectivity and retry.`}; }
}
export async function runProviderPrompt(providerId:string,key:string,model:string,prompt:string,accountId=""):Promise<{ok:boolean;status:number;output:string}> {
  const provider=getProvider(providerId);
  if(!provider || !model || !prompt.trim()) return {ok:false,status:400,output:"Choose a provider, model and prompt."};
  try {
    let endpoint=""; let headers:Record<string,string>={}; let body:Record<string,unknown>={};
    if(providerId==="cloudflare") {
      if(!/^[a-f0-9]{32}$/i.test(accountId)) return {ok:false,status:400,output:"Enter a valid 32-character Cloudflare Account ID."};
      if(!/^@cf\/[a-z0-9-]+\/[a-z0-9.-]+$/i.test(model)) return {ok:false,status:400,output:"Choose a valid Workers AI model ID from the discovered catalog."};
      endpoint=`https://api.cloudflare.com/client/v4/accounts/${accountId}/ai/run/${model}`;
      headers={authorization:`Bearer ${key}`}; body={messages:[{role:"user",content:prompt}],max_tokens:1024};
    } else if(providerId==="gemini") {
      const modelName=model.replace(/^models\//,"");
      endpoint=`https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(modelName)}:generateContent`;
      headers={"x-goog-api-key":key};
      body={contents:[{parts:[{text:prompt}]}]};
    } else if(providerId==="anthropic") {
      endpoint="https://api.anthropic.com/v1/messages"; headers={"x-api-key":key,"anthropic-version":"2023-06-01"}; body={model,max_tokens:1024,messages:[{role:"user",content:prompt}]};
    } else if(providerId==="xai") {
      endpoint="https://api.grok.com/v1/responses"; headers={authorization:`Bearer ${key}`}; body={model,input:prompt,max_output_tokens:1024,store:false};
    } else {
      const base=providerId==="openai"?"https://api.openai.com/v1":providerId==="groq"?"https://api.groq.com/openai/v1":providerId==="mistral"?"https://api.mistral.ai/v1":"https://openrouter.ai/api/v1";
      endpoint=base+"/chat/completions"; headers={authorization:`Bearer ${key}`};
      if(providerId==="openrouter") { headers["HTTP-Referer"]="https://1s.bot.cd"; headers["X-Title"]="SYN Check"; }
      body={model,messages:[{role:"user",content:prompt}],...(providerId==="mistral"?{max_tokens:1024}:{max_completion_tokens:1024})};
    }
    const response=await fetch(endpoint,{method:"POST",headers:{"content-type":"application/json",...headers},body:JSON.stringify(body),signal:timeout(45000),cache:"no-store"});
    const data=await response.json().catch(()=>({}));
    if(!response.ok) return {ok:false,status:response.status,output:providerError(data,response.status)};
    let output:unknown;
    if(providerId==="cloudflare") output=data.result?.response ?? data.result?.output ?? data.result?.text;
    else if(providerId==="gemini") output=data.candidates?.[0]?.content?.parts?.map((p:{text?:string})=>p.text??"").join("\n");
    else if(providerId==="anthropic") output=data.content?.map((p:{text?:string})=>p.text??"").join("\n");
    else if(providerId==="xai") output=data.output?.flatMap((item:{type?:string;content?:Array<{type?:string;text?:string}>})=>item.type==="message"?(item.content??[]).filter(c=>c.type==="output_text").map(c=>c.text??[]):[]).join("\n") || data.output_text;
    else output=data.choices?.[0]?.message?.content;
    return {ok:true,status:response.status,output:typeof output==="string"&&output.trim()?output:"The provider returned a response without displayable text."};
  } catch { return {ok:false,status:0,output:"The request failed or timed out. Retry and check the provider status page."}; }
}
