import {describe,it,expect} from "vitest";
import {summary,selectQueue,cents} from "./pipeline";
const row={id:"1",contactName:"José",priority:"HIGH",type:"QUOTE_ABANDONED",status:"OPEN",knownValue:"0.10",detectedAt:"2026-01-01",ruleVersion:"1",evidence:["Preço final"]};
const rows=[row,{...row,id:"2",priority:"URGENT",knownValue:"0.20",detectedAt:"2026-02-01"},{...row,id:"3",status:"WON",knownValue:"999",wonValue:"1.50"},{...row,id:"4",status:"LOST"}];
describe("sales queue",()=>{
 it("separates closed deals and adds integer cents",()=>{
  expect(summary(rows)).toMatchObject({rate:"50%",urgent:1,total:30,open:2,won:1,lost:1});
  expect(summary([])).toMatchObject({total:null,rate:"Sem decisões"});
 });
 it("searches names and evidence ignoring accents without mutating inputs",()=>{
  expect(selectQueue(rows,"OPEN","","jose","priority").map(i=>i.id)).toEqual(["2","1"]);
  expect(selectQueue(rows,"OPEN",row.type,"preco","oldest")[0]?.id).toBe("1");
  expect(selectQueue(rows,"ALL","","","value")[0]?.id).toBe("3");
  expect(rows[0]?.id).toBe("1");
 });
 it.each(["0x11","1e5","-1","NaN","0.005",""])("rejects malformed value %s",v=>expect(cents(v)).toBeNull());
});
it("sorts by actual closing values even when estimates were higher",()=>{
 const deals=[{...row,status:"WON",knownValue:"999"},{...row,status:"WON",id:"2",wonValue:"0"}];
 expect(selectQueue(deals,"WON","","","value")[0]?.id).toBe("2");
});
