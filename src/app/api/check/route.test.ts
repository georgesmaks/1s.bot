import {describe,expect,it} from "vitest";
import {POST} from "./route";

describe("API inspector route",()=>{
 it("rejects malformed JSON",async()=>{
  const response=await POST(new Request("https://syn.test/api/check",{method:"POST",headers:{"content-type":"application/json"},body:"{"}));
  expect(response.status).toBe(400);
 });
 it("rejects a missing URL",async()=>{
  const response=await POST(new Request("https://syn.test/api/check",{method:"POST",headers:{"content-type":"application/json"},body:JSON.stringify({})}));
  expect(response.status).toBe(400);
 });
 it("rejects local network destinations",async()=>{
  const response=await POST(new Request("https://syn.test/api/check",{method:"POST",headers:{"content-type":"application/json"},body:JSON.stringify({url:"http://127.0.0.1"})}));
  expect(response.status).toBe(400);
 });
});
