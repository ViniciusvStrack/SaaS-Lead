"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import type { ReturnsData } from "../../../../lib/returns";
import "./follow-up.css";
import {suggestOwner} from "../../../../lib/return-load";

function brasilia(ms:number) {
  return new Date(ms-3*3600000).toISOString().slice(0,16);
}

export function FollowUp({data,id}:{data:ReturnsData;id:string}){
  const router=useRouter();
  const existing=data.items[0];
  const suggested=suggestOwner(data);
  const registered=data.members.some(m=>m.userId===existing?.assigneeId);
  const [owner,setOwner]=useState(registered && existing ? existing.assigneeId : existing && data.canDelegate ? "" : data.viewerId);
  const [when,setWhen]=useState(existing?brasilia(Date.parse(existing.dueAt)):"");
  const [note,setNote]=useState(existing?.note??"");
  const [message,setMessage]=useState("");
  const [busy,setBusy]=useState(false);
  const locked=existing && existing.assigneeId!==data.viewerId && !data.canDelegate;
  async function save(complete:boolean){
    if(busy||locked) return;
    const due=new Date(when+":00-03:00");
    if(!complete && (!(due.getTime()>Date.now())||!note.trim())) {
      setMessage("Escolha uma data futura e descreva a próxima ação.");return;
    }
    setBusy(true);
    setMessage("");
    try{
      const res=await fetch("/api/returns",{method:"POST",headers:{"Content-Type":"application/json"},
        body:JSON.stringify({id,expectedVersion:data.version,...(complete?{complete:true}:{dueAt:due.toISOString(),assigneeId:owner,note:note.trim()})})});
      if(res.ok){setMessage(complete?"Retorno concluído.":"Retorno salvo na agenda.");router.refresh();}
      else if(res.status===409){setMessage("A agenda mudou. Confira a versão atual antes de editar.");router.refresh();}
      else if(res.status===400) setMessage("Confira o prazo e o responsável.");
      else if(res.status===403||res.status===401)setMessage("Confira sua sessão e a permissão para alterar este retorno.");
      else setMessage("Não foi possível confirmar. Atualize a página antes de repetir.");
    } catch { setMessage("Sem conexão. Confira a agenda antes de repetir."); }
    finally { setBusy(false); }
  }
  return <section className="review-card follow-up">
    <h2>{existing?"Retorno agendado":"Agendar retorno"}</h2>
    <p>Lembrete no painel, em horário de Brasília. Nenhuma mensagem será enviada.</p>
    {locked ? <p>{data.members.find(m=>m.userId===existing.assigneeId)?.name??"Responsável indisponível"} · {new Date(existing.dueAt).toLocaleString("pt-BR",{timeZone:"America/Sao_Paulo"})} · {existing.note}</p> :
    <form onSubmit={e=>{e.preventDefault();void save(false)}}>
      {existing&&!registered&&<p role="alert">O responsável anterior está indisponível. Escolha quem vai assumir.</p>}
      <label>Próxima ação<textarea required maxLength={300} rows={2} placeholder="Ex. Confirmar a proposta e combinar a entrega" value={note} onChange={e=>setNote(e.target.value)}/></label>
      {suggested && <fieldset disabled={busy}>
        <legend>Distribuir retornos</legend>
        <p>{suggested.length?"Menor fila entre atendentes sem atrasos. Confirme a disponibilidade antes de salvar.":"Todos os atendentes têm atrasos. Revise a fila antes de delegar."}</p>
        {suggested.map(member=><button type="button" key={member.userId} aria-pressed={owner===member.userId}
          onClick={()=>setOwner(member.userId)}>{member.name} · {data.workload?.[member.userId]?.pending} pendentes</button>)}
        <small>Considera os outros retornos em aberto no momento da consulta. A seleção só muda a atribuição ao salvar.</small>
      </fieldset>}
      <label>Responsável<select required value={owner} disabled={!data.canDelegate} onChange={e=>setOwner(e.target.value)}>{existing && !registered && <option value="">Selecione um novo responsável</option>}{data.members.filter(m=>data.canDelegate||m.userId===data.viewerId).map(m=><option value={m.userId} key={m.userId}>{m.name}{data.workload?.[m.userId] && ` · ${data.workload[m.userId]!.pending} pendentes, ${data.workload[m.userId]!.overdue} vencidos`}{m.userId===data.viewerId?" (você)":""}</option>)}</select></label>
      <label>Data e hora<input required type="datetime-local" value={when} onChange={e=>setWhen(e.target.value)}/></label>
      <div className="sales-actions">
        <button type="button" onClick={()=>setWhen(brasilia(Date.now()+3600000))}>Em 1 hora</button>
        <button type="button" onClick={()=>setWhen(brasilia(Date.now()+86400000).slice(0,10)+"T09:00")}>Amanhã às 9h</button>
      </div>
      <div className="sales-actions">
        <button className="primary" disabled={busy}>{existing?"Salvar alterações":"Agendar retorno"}</button>
        {existing&&<button type="button" disabled={busy} onClick={()=>save(true)}>Concluir retorno</button>}
      </div>
      <p role="status">{busy?"Salvando…":message}</p>
    </form>}
  </section>;
}
