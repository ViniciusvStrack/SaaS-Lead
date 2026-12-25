import { expect, it } from "vitest";
import { suggestOwner } from "./return-load";
const data = {
  viewerId:"owner",canDelegate:true,items:[],
  members:["owner","a","b"].map(userId=>({userId,name:userId,agent:userId!=="owner"})),
  workload:{a:{pending:1,overdue:1},b:{pending:2,overdue:0}}
};
it("protects overloaded agents and excludes the manager",()=>{
  expect(suggestOwner(data)?.map(m=>m.userId)).toEqual(["b"]);
  expect(suggestOwner({...data,workload:{...data.workload,b:{pending:2,overdue:1}}})).toEqual([]);
});
it("preserves ties and avoids guesses for incomplete or unauthorized snapshots",()=>{
  expect(suggestOwner({...data,workload:{...data.workload,a:data.workload.b}})).toHaveLength(2);
  expect(suggestOwner({...data,canDelegate:false})).toBeNull();
  expect(suggestOwner({...data,workload:{}})).toBeNull();
});
