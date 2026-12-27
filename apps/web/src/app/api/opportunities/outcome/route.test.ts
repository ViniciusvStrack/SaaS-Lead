import {afterEach,beforeEach,expect,it,vi} from "vitest";
import {POST} from "./route";
vi.mock("next/headers",()=>({cookies:async()=>({get:()=>({value:"session"})})}));
const id="11111111-1111-4111-8111-111111111111";
const body={id,status:"WON",expectedStatus:"OPEN",organizationId:"other"};
const send=(payload:unknown,origin="https://app.example")=>POST(new Request("https://app.example/api/opportunities/outcome",{method:"POST",headers:{origin,"content-type":"application/json"},body:JSON.stringify(payload)}));
beforeEach(()=>{vi.stubEnv("API_BASE_URL","https://api.example/");vi.stubEnv("VITRACY_WEB_ORIGIN","https://app.example");vi.stubGlobal("fetch",vi.fn().mockResolvedValue(new Response(null,{status:409})));});
afterEach(()=>{vi.unstubAllGlobals();vi.unstubAllEnvs()});
it("forwards only expected fields and preserves conflict",async()=>{
 expect((await send(body)).status).toBe(409);
 expect(fetch).toHaveBeenCalledWith("https://api.example/opportunities/"+id+"/outcome",expect.objectContaining({body:JSON.stringify({status:"WON",expectedStatus:"OPEN"}),redirect:"error"}));
});
it("blocks cross origin writes and invalid transitions",async()=>{
 expect((await send(body,"https://else.example")).status).toBe(403);
 expect((await send({...body,id:"../path"})).status).toBe(400);
 expect((await send({...body,expectedStatus:"LOST"})).status).toBe(400);
 expect(fetch).not.toHaveBeenCalled();
});
it("only forwards predefined reasons on losses",async()=>{
 expect((await send({...body,lossReason:"PRICE"})).status).toBe(400);
 expect((await send({...body,status:"LOST",lossReason:"private text"})).status).toBe(400);
 expect(fetch).not.toHaveBeenCalled();
 await send({...body,status:"LOST",lossReason:"PRICE"});
 expect(fetch).toHaveBeenCalledWith(expect.any(String),expect.objectContaining({body:JSON.stringify({status:"LOST",expectedStatus:"OPEN",lossReason:"PRICE"})}));
});
it("only accepts exact decimal amounts for wins",async()=>{
 for(const wonValue of ["-1","1e2","10.009","1000000000000",1,null]){
   expect((await send({...body,wonValue})).status).toBe(400);
 }
 expect((await send({...body,status:"LOST",wonValue:"1"})).status).toBe(400);
 expect(fetch).not.toHaveBeenCalled();
 await send({...body,wonValue:"10.09"});
 expect(fetch).toHaveBeenCalledWith(expect.any(String),expect.objectContaining({body:JSON.stringify({status:"WON",expectedStatus:"OPEN",wonValue:"10.09"})}));
});
