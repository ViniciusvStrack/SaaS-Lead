"use client";
import Link from "next/link";
import {useState} from "react";
import {searchHistory} from "./history-search-action";
import {stageName} from "./pipeline";

export function HistorySearch(){
  const [query,setQuery]=useState("");
  const [status,setStatus]=useState("ALL");
  const [page,setPage]=useState<Awaited<ReturnType<typeof searchHistory>>>(null);
  const [busy,setBusy]=useState(false);
  const [error,setError]=useState(false);
  function clear(){setPage(null);setError(false);}
  async function search(after?:string){
    if(busy)return;
    setBusy(true);
    setError(false);
    try {
      const result=await searchHistory(query.trim(),status,after);
      if(result) setPage(result);
      else setError(true);
    } catch {setError(true);} finally {setBusy(false);}
  }
  return <section className="sales" aria-label="Consulta ao histórico">
    <h2>Buscar em todo o histórico</h2>
    <form onSubmit={event=>{event.preventDefault();void search();}} className="sales-filters">
      <label>Nome ou número do contato<input type="search" autoComplete="off" disabled={busy} maxLength={100}
        placeholder="Mínimo de 2 caracteres" value={query} onChange={e=>{setQuery(e.target.value);clear();}}/></label>
      <label>Etapa<select disabled={busy} value={status} onChange={e=>{setStatus(e.target.value);clear();}}>
        <option value="ALL">Todas</option><option value="OPEN">Em aberto</option>
        <option value="IN_PROGRESS">Em andamento</option><option value="WON">Ganhas</option><option value="LOST">Perdidas</option>
      </select></label>
      <button disabled={busy || (query.trim().length<2 && (status==="ALL" || !!query.trim()))}>{busy?"Buscando…":"Buscar no histórico"}</button>
    </form>
    {error && <p role="alert">Busca indisponível. Confira a sessão e tente novamente.</p>}
    {page && <>
      <p role="status">{page.items.length? "Resultados nesta página · "+page.items.length:"Nenhuma negociação encontrada."}</p>
      <ul>{page.items.map(item=><li key={item.id}>
        <Link href={"/opportunities/"+encodeURIComponent(item.id)}>{item.contactName}</Link>
        {" · "}{item.status==="IN_PROGRESS"?"Em andamento":stageName(item.status)}{" · "}
        {new Date(item.detectedAt).toLocaleDateString("pt-BR",{timeZone:"America/Sao_Paulo"})}
      </li>)}</ul>
      {page.nextCursor && <button disabled={busy} onClick={()=>void search(page.nextCursor)}>Mais resultados</button>}
      <button disabled={busy} onClick={()=>{clear();setQuery("");setStatus("ALL");}}>Limpar busca</button>
    </>}
  </section>;
}
