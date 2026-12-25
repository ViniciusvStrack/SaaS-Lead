import { renderToStaticMarkup as render } from "react-dom/server";
import { expect, it, vi } from "vitest";
import { Results } from "./results";
import {loadResults,type Summary} from "./load";
const data:Summary={total:55,won:2,lost:1,active:52,amount:"10.09",priced:1,unscheduled:51,overdue:1,
  review:[{id:"abc",contactName:null,timing:"late"}]};
it("counts closed outcomes only and surfaces overdue work",()=>{
  const html=render(<Results result={{status:"ready",data}}/>);
  for(const label of ["55 oportunidades","66,7%","10,09","1 de 2","/opportunities/abc","Retorno vencido","51 sem retorno"]) expect(html).toContain(label);
});
it("distinguishes zero from missing values without losing cents",()=>{
  for(const [amount,label] of [["0.00","0,00"],[null,"Sem valor"],["999999999999999.09","999.999.999.999.999,09"]] as const){
    expect(render(<Results result={{status:"ready",data:{...data,amount,priced:amount?1:0}}}/>)).toContain(label);
  }
  expect(render(<Results result={{status:"ready",data:{...data,won:0,lost:0,priced:0,amount:null}}}/>)).toContain("Sem base");
});
it("rejects inconsistent totals and does not cache private results",async()=>{
  const fetcher=vi.fn().mockResolvedValueOnce(Response.json(data)).mockResolvedValueOnce(Response.json({...data,priced:3}));
  vi.stubGlobal("fetch",fetcher);
  try {
    expect((await loadResults(undefined,"http://api")).status).toBe("unauthenticated");
    expect(fetcher).not.toHaveBeenCalled();
    expect((await loadResults("test","http://api")).status).toBe("ready");
    expect(fetcher).toHaveBeenCalledWith("http://api/opportunities/results",expect.objectContaining({cache:"no-store",redirect:"error"}));
    expect((await loadResults("test","http://api")).status).toBe("unavailable");
  } finally {vi.unstubAllGlobals();}
});
it("offers a practical response to delays without rendering arbitrary labels",()=>{
 const html=render(<Results result={{status:"ready",data:{...data,lost:2,active:51,lossReasons:[{code:"DELAY",count:1},{code:"private",count:1}]}}}/>);
 expect(html).toContain("redistribua");
 expect(html).toContain("Não informado");
 expect(html).not.toContain("private");
});
