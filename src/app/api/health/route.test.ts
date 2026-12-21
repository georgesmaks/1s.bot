import {describe,expect,it} from "vitest";
import {GET} from "./route";
describe("health route",()=>{it("returns a no-store application health response",async()=>{const response=await GET();expect(response.status).toBe(200);expect(response.headers.get("cache-control")).toBe("no-store");await expect(response.json()).resolves.toMatchObject({status:"ok",service:"syn-api-check",checks:{application:"ok"}});});});
