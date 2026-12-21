import {describe,expect,it} from "vitest";
import {detectProvider,getProvider,providers} from "./providers";
describe("provider registry",()=>{
 it("includes the supported provider adapters",()=>{expect(providers.map(p=>p.id)).toEqual(["openai","gemini","anthropic","groq","mistral","xai","openrouter","cloudflare"]);});
 it("detects recognizable key formats",()=>{
  expect(detectProvider("sk-ant-example-token").provider?.id).toBe("anthropic");
  expect(detectProvider("gsk_exampletoken").provider?.id).toBe("groq");
  expect(detectProvider("AIza-example-token").provider?.id).toBe("gemini");
 });
 it("does not claim a match for unknown key formats",()=>{expect(detectProvider("unknown-secret-value").provider).toBeNull();});
 it("does not guess Mistral from arbitrary long tokens",()=>{expect(detectProvider("some-long-placeholder-token-value").provider).toBeNull();});
 it("returns null for unknown provider ids",()=>{expect(getProvider("made-up")).toBeNull();});
});
