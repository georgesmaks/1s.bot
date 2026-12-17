import {describe,expect,it} from "vitest";
import {validateApiUrl} from "./inspect";
describe("validateApiUrl",()=>{
 it("accepts an HTTPS endpoint and infers scheme",()=>{
  expect(validateApiUrl("api.example.com/v1").href).toBe("https://api.example.com/v1");
  expect(validateApiUrl("https://example.com").protocol).toBe("https:");
 });
 it("rejects localhost and private addresses",()=>{
  for(const u of ["http://localhost:3000","http://127.0.0.1","http://10.0.0.5","http://192.168.1.2"])expect(()=>validateApiUrl(u)).toThrow();
 });
 it("rejects embedded credentials and unsupported protocols",()=>{
  expect(()=>validateApiUrl("https://user:pass@example.com")).toThrow();
  expect(()=>validateApiUrl("ftp://example.com")).toThrow();
 });
});

