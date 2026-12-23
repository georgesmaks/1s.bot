import {describe,expect,it,vi} from "vitest";
import {POST} from "./route";

function request(body:string,headers:HeadersInit={}){
 return new Request("https://syn.test/api/providers",{method:"POST",headers:{"content-type":"application/json",...headers},body});
}

describe("provider POST request boundary",()=>{
 it("rejects a body exceeding 16 KB even without content-length",async()=>{
  const response=await POST(request(JSON.stringify({action:"detect",key:"x".repeat(17_000)})));
  expect(response.status).toBe(413);
 });
 it("rejects malformed JSON with a client error",async()=>{
  const response=await POST(request("{"));
  expect(response.status).toBe(400);
 });
 it("rejects unknown actions without processing credentials",async()=>{
  const response=await POST(request(JSON.stringify({action:"unknown"})));
  expect(response.status).toBe(400);
 });
});

it("detects the current Gemini authorization-key format without calling a provider", async () => {
  const externalFetch = vi.spyOn(globalThis, "fetch");
  const response = await POST(request(JSON.stringify({
    action: "detect",
    key: "AQ." + "A".repeat(64),
  })));
  const body = await response.json();

  expect(response.status).toBe(200);
  expect(body.provider.id).toBe("gemini");
  expect(body.confidence).toBe("high");
  expect(externalFetch).not.toHaveBeenCalled();
});

it("does not mislabel an ambiguous sk-prefixed token as OpenAI", async () => {
  const response = await POST(request(JSON.stringify({
    action: "detect",
    key: "sk-" + "x".repeat(48),
  })));
  const body = await response.json();

  expect(response.status).toBe(200);
  expect(body.provider).toBeNull();
  expect(body.confidence).toBe("low");
});
