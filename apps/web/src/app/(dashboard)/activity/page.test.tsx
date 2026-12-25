import { renderToStaticMarkup as render } from "react-dom/server";
import { expect, it } from "vitest";
import { Results } from "./results";
const item = (status:string, knownValue:string|null,id=status) => ({
  id, status, knownValue, contactName:"Cliente", type:"lead", priority:"HIGH", evidence:[], ruleVersion:"1"
});
it("excludes active deals from win rate and excludes lost amounts",()=>{
  const html=render(<Results result={{status:"ready",items:[
    item("WON","10.09"),item("WON",null,"2"),item("LOST","3000"),item("OPEN","500")
  ]}}/>);
  expect(html).toContain("66,7%");
  expect(html).toContain("10,09");
  expect(html).toContain("1 de 2");
  expect(html).toContain("/opportunities/OPEN");
  expect(html).not.toContain("3.000");
});
it("handles missing, invalid and zero amounts separately",()=>{
  for(const [value,label] of [["0","0,00"],["-1","Sem valor"],["1e6","Sem valor"]] as const){
    expect(render(<Results result={{status:"ready",items:[item("WON",value)]}}/>)).toContain(label);
  }
  expect(render(<Results result={{status:"ready",items:[item("OPEN",null)]}}/>)).toContain("Sem base");
});
it("never substitutes sample metrics for unavailable data",()=>{
  expect(render(<Results result={{status:"unauthenticated"}}/>)).toContain("/login");
  expect(render(<Results result={{status:"unavailable"}}/>)).toContain("indisponíveis");
  expect(render(<Results result={{status:"ready",items:[]}}/>)).toContain("Ainda não");
});
