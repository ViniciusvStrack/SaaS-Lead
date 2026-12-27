"use client";
import {lossReasons} from "../../../../lib/loss";
import {useState} from "react";
import {useRouter} from "next/navigation";
import {stageName} from "../pipeline";
import "../queue.css";

export function Outcome({id,status}:{id:string;status:string}) {
  const router=useRouter();
  const [amount,setAmount]=useState("");
  const [reason,setReason]=useState("");
  const [choice,setChoice]=useState("");
  const [busy,setBusy]=useState(false);
  const [feedback,setFeedback]=useState("");
  if(!["OPEN","WON","LOST"].includes(status)) return null;
  async function save(){
    const wonValue=choice==="WON" ? amount.trim().replace(",",".") : "";
    if(wonValue && !/^\d{1,12}(\.\d{1,2})?$/.test(wonValue)){
      setFeedback("Informe o valor sem separador de milhar, como 1250,90.");return;
    }
    setBusy(true);
    setFeedback("");
    try{
      const res=await fetch("/api/opportunities/outcome",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({id,status:choice,expectedStatus:status,wonValue:wonValue||undefined,lossReason:choice==="LOST" && reason ? reason : undefined})});
      if(res.ok){setFeedback("Resultado salvo. Atualizando…");router.refresh();setChoice("");setBusy(false);return;}
      if(res.status===409) {setFeedback("Outra pessoa atualizou este registro. Confira o resultado atual.");router.refresh();}
      else setFeedback(res.status===403?"Você não tem permissão para registrar o resultado.":res.status===401?"Sessão expirada. Entre novamente.":"Não foi possível confirmar. Atualize a página antes de tentar novamente.");
    }catch{setFeedback("Conexão interrompida. Atualize a página para conferir o resultado.");}
    setBusy(false);
  }
  return <section className="review-card"><h2>Resultado da negociação</h2>
    <p>{choice ? "Confirmar mudança para “"+stageName(choice)+"”?" : "Atualiza o acompanhamento da equipe sem enviar mensagens ou registrar pagamentos."}</p>
    {choice==="WON" && <label>Valor fechado em reais (opcional)<input inputMode="decimal" disabled={busy} value={amount} onChange={e=>setAmount(e.target.value)} placeholder="1250,90"/><small>Informe o valor combinado após descontos. Deixe em branco se desconhecido. O orçamento original será preservado.</small></label>}
    {choice==="LOST" && <label>Motivo da perda (opcional)
      <select disabled={busy} value={reason} onChange={e=>setReason(e.target.value)}>
        <option value="">Não informado</option>
        {Object.entries(lossReasons).map(([code,[label]])=><option key={code} value={code}>{label}</option>)}
      </select>
    </label>}
    <div className="sales-actions">{choice ? <>
      <button className="primary" disabled={busy} onClick={save}>{busy?"Atualizando…":"Confirmar"}</button>
      <button disabled={busy} onClick={()=>{setChoice("");setFeedback("")}}>Cancelar</button>
    </> : status==="OPEN" ? <>
      <button className="primary" onClick={()=>{setAmount("");setChoice("WON")}}>Marcar como ganha</button>
      <button onClick={()=>{setReason("");setChoice("LOST")}}>Marcar como perdida</button>
    </> : <button onClick={()=>setChoice("OPEN")}>Reabrir oportunidade</button>}</div>
    {feedback && <p role="status">{feedback}</p>}</section>;
}

export function Draft({text}:{text:string}){
  const [value,setValue]=useState(text);
  const [notice,setNotice]=useState("");
  return <section className="review-card sales-draft"><h2>Preparar resposta</h2>
    <label>Revise os detalhes antes de copiar. O rascunho fica apenas nesta tela.
      <textarea rows={5} value={value} onChange={e=>{setValue(e.target.value);setNotice("")}}/></label>
    <div className="sales-actions"><button disabled={!value.trim()} onClick={async()=>{
      try{await navigator.clipboard.writeText(value);setNotice("Copiado. Envie pelo canal autorizado.");}
      catch{setNotice("Selecione o texto e copie manualmente.");}
    }}>Copiar resposta</button></div><p role="status">{notice}</p></section>
}
