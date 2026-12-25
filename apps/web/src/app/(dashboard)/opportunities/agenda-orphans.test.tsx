import { renderToStaticMarkup } from "react-dom/server";
import { expect, it } from "vitest";
import { Agenda } from "./agenda";
const row = {id:"one",assigneeId:"former",contactName:"Cliente A",dueAt:"2026-12-01T12:00:00Z",note:"privado",version:1};
const data = {viewerId:"owner",canDelegate:true,members:[{userId:"owner",name:"Ana"}],items:[row]};
it("surfaces a handoff even before switching to the team view without repeating notes",()=>{
  const html=renderToStaticMarkup(<Agenda data={data}/>);
  expect(html).toContain("Redistribuir");
  expect(html).toContain("/opportunities/one");
  expect(html).not.toContain("privado");
});
it("hides manager actions for agents and assigned returns",()=>{
  for(const props of [{...data,canDelegate:false},{...data,items:[{...row,assigneeId:"owner"}]}]){
    expect(renderToStaticMarkup(<Agenda data={props}/>)).not.toContain("Redistribuir");
  }
});
