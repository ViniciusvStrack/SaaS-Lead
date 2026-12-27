import {afterEach,expect,it,vi} from "vitest";
import {searchHistory} from "./history-search-action";
const get=vi.hoisted(()=>vi.fn());
vi.mock("next/headers",()=>({cookies:async()=>({get})}));
afterEach(()=>{vi.unstubAllEnvs();vi.unstubAllGlobals();get.mockReset();});
it("keeps contact details and cursor out of URLs and forwards only the session",async()=>{
  vi.stubEnv("API_BASE_URL","https://api.example/");
  get.mockReturnValue({value:"session"});
  const fetcher=vi.fn().mockResolvedValue(Response.json({items:[]}));
  vi.stubGlobal("fetch",fetcher);
  expect(await searchHistory("Cliente A","OPEN","cursor")).toEqual({items:[]});
  expect(fetcher).toHaveBeenCalledWith("https://api.example/opportunities/search",expect.objectContaining({
    method:"POST",cache:"no-store",redirect:"error",body:JSON.stringify({query:"Cliente A",status:"OPEN",after:"cursor"})
  }));
});
it("avoids requests without a session and rejects repeated cursors",async()=>{
  vi.stubEnv("API_BASE_URL","https://api.example");
  const fetcher=vi.fn().mockResolvedValue(Response.json({items:[],nextCursor:"same"}));
  vi.stubGlobal("fetch",fetcher);
  expect(await searchHistory("Cliente A","OPEN")).toBeNull();
  expect(fetcher).not.toHaveBeenCalled();
  get.mockReturnValue({value:"session"});
  expect(await searchHistory("Cliente A","OPEN","same")).toBeNull();
});
