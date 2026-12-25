import { randomUUID } from "node:crypto";
import { expect, it } from "vitest";
import { createDatabaseClient } from "@saas-lead/database";
import { AuthorizationService } from "../src/modules/auth/authorization.service.js";
import type { SessionService } from "../src/modules/auth/session.service.js";
import { OpportunitiesController } from "../src/modules/opportunities/opportunities.controller.js";
import { PrismaOpportunityRead } from "../src/modules/opportunities/prisma-opportunity.read.js";

const url = process.env.RETURNS_TEST_DATABASE_URL;
it.skipIf(!url)("persists one concurrent return, enforces tenant isolation and clears a closed deal", async () => {
  if (!url || !new URL(url).pathname.startsWith("/vit_sales_qa_")) throw new Error("Use a dedicated QA database");
  const db = createDatabaseClient(url);
  const key = randomUUID();
  const org = async (name:string) => db.organization.create({data:{name,slug:key+name}});
  try {
    const a = await org("alpha");
    const b = await org("beta");
    async function member(organizationId:string, role:"OWNER"|"AGENT") {
      const user = await db.user.create({data:{name:role,email:randomUUID()+"@example.invalid"}});
      await db.organizationMember.create({data:{organizationId,userId:user.id,role}});
      const sessions = { requireSession:async()=>({userId:user.id,organizationId}) } as unknown as SessionService;
      return { id:user.id, api:new OpportunitiesController(sessions,new PrismaOpportunityRead(db),db,new AuthorizationService()) };
    }
    const owner = await member(a.id,"OWNER");
    const rep = await member(a.id,"AGENT");
    const other = await member(b.id,"OWNER");
    const organizationId = a.id;
    const account = await db.whatsAppAccount.create({data:{organizationId,externalAccountId:key,credentialReference:"fixture"}});
    const number = await db.whatsAppNumber.create({data:{organizationId,accountId:account.id,externalNumberId:key}});
    const contact = await db.contact.create({data:{organizationId,externalContactId:key,displayName:"Loja de teste"}});
    const conversation = await db.conversation.create({data:{organizationId,contactId:contact.id,numberId:number.id}});
    const base = {organizationId,conversationId:conversation.id,priority:"HIGH",type:"QUOTE_ABANDONED",ruleVersion:"test",evidence:["proposta"]};
    const {id} = await db.opportunity.create({data:{...base,deduplicationKey:key,detectedAt:new Date(0)}});
    await db.opportunity.createMany({data:Array.from({length:51},(_,i)=>({...base,deduplicationKey:key+i}))});
    expect((await owner.api.list()).items.some(row=>row.id===id)).toBe(false);
    expect(await owner.api.results()).toMatchObject({ total:52, active:52, unscheduled:52, amount:null });
    expect(await other.api.results()).toMatchObject({ total:0, review:[], priced:0 });
    const input = {assigneeId:rep.id,note:"Revisar prazo",expectedVersion:0,dueAt:new Date(Date.now()+3600000).toISOString()};
    await expect(owner.api.saveReturn(id,{...input,assigneeId:other.id})).rejects.toMatchObject({status:400});
    const attempts = await Promise.allSettled([owner.api.saveReturn(id,input),owner.api.saveReturn(id,input)]);
    expect(attempts.filter(r=>r.status==="fulfilled")).toHaveLength(1);
    expect(attempts.find(r=>r.status==="rejected")).toMatchObject({reason:{status:409}});
    expect((await other.api.returns()).items).toHaveLength(0);
    await expect(other.api.saveReturn(id,input)).rejects.toMatchObject({status:404});
    expect((await rep.api.returns()).items[0]).toMatchObject({id,version:1,assigneeId:rep.id});
    const second = (await owner.api.list()).items[0]!.id;
    expect((await owner.api.returns(second)).workload).toEqual({[rep.id]:{pending:1,overdue:0}});
    expect((await owner.api.returns(id)).workload).toEqual({[rep.id]:{pending:0,overdue:0}});
    expect(await rep.api.returns(second)).not.toHaveProperty("workload");
    await db.opportunity.update({where:{id},data:{followUpAt:new Date(0)}});
    expect((await owner.api.returns(second)).workload).toEqual({[rep.id]:{pending:1,overdue:1}});
    await rep.api.saveReturn(id,{expectedVersion:1,complete:true});
    await rep.api.saveReturn(id,{...input,expectedVersion:2});
    await owner.api.outcome(id,{expectedStatus:"OPEN",status:"WON"});
    expect((await rep.api.returns()).items).toHaveLength(0);
    await db.opportunity.update({where:{id}, data:{knownValue:"10.09"}});
    expect(await owner.api.results()).toMatchObject({won:1,active:51,priced:1,amount:"10.09"});
    await owner.api.outcome(id,{expectedStatus:"WON",status:"OPEN"});
    expect(await owner.api.results()).toMatchObject({won:0,active:52,amount:null});
    expect(await owner.api.returns(id)).toMatchObject({items:[],version:5});
    expect(await db.opportunityEvent.count({where:{opportunityId:id}})).toBe(5);
  } finally { await db.$disconnect(); }
},20000);
