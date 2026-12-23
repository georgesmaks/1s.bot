import {describe,expect,it} from "vitest";
import {validateApiUrl, validateRedirectTarget} from "./inspect";
describe("validateApiUrl",()=>{
 it("accepts an HTTPS endpoint and infers scheme",()=>{
  expect(validateApiUrl("api.example.com/v1").href).toBe("https://api.example.com/v1");
  expect(validateApiUrl("https://example.com").protocol).toBe("https:");
 });
 it("rejects localhost and private addresses",()=>{
  for(const u of ["http://localhost:3000","http://127.0.0.1","http://10.0.0.5","http://192.168.1.2"])expect(()=>validateApiUrl(u)).toThrow();
 });
 it("rejects additional IPv4 special-purpose ranges",()=>{
  for(const u of [
   "http://192.0.2.1",
   "http://192.0.2.255",
  ]) expect(()=>validateApiUrl(u)).toThrow();
 });
 it("rejects IPv6 special-purpose and multicast destinations",()=>{
  for(const u of [
   "http://[ff02::1]",
   "http://[fec0::1]",
   "http://[2001:1::1]",
   "http://[2002:c000:0201::1]",
   "http://[5f00::1]",
   "http://[100::1]",
   "http://[100:0:0:1::1]",
   "http://[::ffff:127.0.0.1]",
  ]) expect(()=>validateApiUrl(u)).toThrow();
 });
 it("revalidates every redirect destination",()=>{
  const base = new URL("https://public.example/path");
  expect(validateRedirectTarget("/next", base).href).toBe("https://public.example/next");
  for(const target of [
   "http://127.0.0.1",
   "https://metadata.google.internal",
   "ftp://public.example/file",
   "https://user:pass@public.example/path",
  ]) expect(()=>validateRedirectTarget(target, base)).toThrow();
 });
 it("accepts globally routed IPv6 destinations",()=>{
  expect(validateApiUrl("https://[2606:4700:4700::1111]").hostname).toContain("2606");
  expect(validateApiUrl("https://[2001:4860:4860::8888]").protocol).toBe("https:");
 });
 it("rejects embedded credentials and unsupported protocols",()=>{
  expect(()=>validateApiUrl("https://user:pass@example.com")).toThrow();
  expect(()=>validateApiUrl("ftp://example.com")).toThrow();
 });
});

