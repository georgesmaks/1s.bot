import {describe,expect,it} from "vitest";
import {NextRequest} from "next/server";
import {GET} from "./route";
describe("DNSHE zone records route",()=>{
 it("rejects malformed zone IDs before making an upstream request",async()=>{
  const response=await GET(new NextRequest("https://syn.example/api/dnshe/zones/not-a-zone/records"),{params:Promise.resolve({zoneId:"not-a-zone"})});
  expect(response.status).toBe(400);
  await expect(response.json()).resolves.toMatchObject({error:"Invalid DNSHE zone ID."});
 });
});
