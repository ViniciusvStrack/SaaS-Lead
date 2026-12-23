"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import type { ReturnsData } from "../../../lib/returns";
import { classifyReturn, formatReturn } from "./agenda-time";
import "./agenda.css";

export function Agenda({ data }: { data: ReturnsData }) {
  const [team, setTeam] = useState(false);
  const [now, setNow] = useState<number | null>(null);

  useEffect(() => {
    const tick = () => setNow(Date.now());
    const initial = window.setTimeout(tick, 0);
    const timer = window.setInterval(tick, 30_000);
    return () => {
      window.clearTimeout(initial);
      window.clearInterval(timer);
    };
  }, []);

  const names = new Map(data.members.map(member => [member.userId, member.name]));
  const groups: Record<ReturnType<typeof classifyReturn>, ReturnsData["items"]> = {
    Atrasados: [], Hoje: [], Futuros: [],
  };
  if (now !== null) {
    const visible = data.items.filter(item => team || item.assigneeId === data.viewerId);
    visible.sort((a, b) => Date.parse(a.dueAt) - Date.parse(b.dueAt));
    for (const item of visible) groups[classifyReturn(item.dueAt, now)].push(item);
  }

  return (
    <section className="return-agenda" aria-label="Agenda de retornos">
      <header>
        <div>
          <h2>Agenda de retornos</h2>
          <small>Horário de Brasília</small>
        </div>
        <div role="group" aria-label="Filtrar retornos">
          <button type="button" aria-pressed={!team} onClick={() => setTeam(false)}>Meus</button>
          <button type="button" aria-pressed={team} onClick={() => setTeam(true)}>Equipe</button>
        </div>
      </header>
      {now === null ? <p>Carregando agenda…</p> : (
        <div className="return-columns">
          {Object.entries(groups).map(([label, items]) => (
            <section key={label}>
              <h3>{label} ({items.length})</h3>
              {items.length === 0 ? <small>Nenhum retorno</small> : (
                <ul>
                  {items.map(item => (
                    <li key={item.id}>
                      <time dateTime={item.dueAt}>{formatReturn(item.dueAt)}</time>
                      <Link prefetch={false} href={`/opportunities/${item.id}`}>{item.contactName}</Link>
                      <small>{names.get(item.assigneeId) ?? "Responsável indisponível"}</small>
                      {item.note && <p>{item.note}</p>}
                    </li>
                  ))}
                </ul>
              )}
            </section>
          ))}
        </div>
      )}
    </section>
  );
}
