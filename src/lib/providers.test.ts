import {describe,expect,it} from "vitest";
import {detectProvider,getProvider,providers} from "./providers";
describe("provider registry",()=>{
 it("includes the supported provider adapters",()=>{expect(providers.map(p=>p.id)).toEqual(["openai","gemini","anthropic","groq","mistral"]);});
 it("detects recognizable key formats",()=>{
  expect(detectProvider("sk-ant-example-token").provider?.id).toBe("anthropic");
  expect(detectProvider("gsk_exampletoken").provider?.id).toBe("groq");
  expect(detectProvider("AIza-example-token").provider?.id).toBe("gemini");
 });
 it("does not claim a confident match for an unknown key",()=>{expect(detectProvider("unknown-secret-value").provider).toBeNull();});
 it("does not use weak format matches as high confidence",()=>{expect(detectProvider("some-long-placeholder-token-value").confidence).not.toBe("high");});
 it("returns null for unknown provider ids",()=>{expect(getProvider("made-up")).toBeNull();});
});
