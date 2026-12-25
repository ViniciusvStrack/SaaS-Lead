import {renderToStaticMarkup} from "react-dom/server";
import {expect,it} from "vitest";
import {ProfileReport} from "./profile-report.js";
const data={sample:10,answered:7,pending:4,medianMinutes:8,outboundCount:20,greetingPercent:75,questionPercent:20,averageLength:49,topics:[{label:"Preço e orçamento",count:6}]};
it("uses observed demand to coach without changing policy",()=>{
 const html=renderToStaticMarkup(<ProfileReport data={data}/>);
 expect(html).toContain("combine uma data");
 expect(html).toContain("75%");
 expect(html).toContain("8 min");
 expect(html).toContain("não altera as regras");
});
it("distinguishes lack of data from a connection failure",()=>{
 expect(renderToStaticMarkup(<ProfileReport data={null}/>)).toContain("indisponível");
 expect(renderToStaticMarkup(<ProfileReport data={{...data,sample:0}}/>)).toContain("Ainda não há conversas");
});
it("separates aging bands and recommends handoff only for pending threads",()=>{
 const waiting={oldestMinutes:1445,hourPlus:4,dayPlus:1,humanRequests:1};
 const html=renderToStaticMarkup(<ProfileReport data={{...data,waiting}}/>);
 expect(html).toContain("24 h e 5 min");
 expect(html).toContain("<strong>3</strong>entre");
 expect(html).toContain("repasse o contexto");
 expect(renderToStaticMarkup(<ProfileReport data={{...data,waiting,pending:0}}/>)).not.toContain("Maior espera");
});
