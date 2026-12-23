import Link from "next/link";
import type { ReactNode } from "react";
import { Identity } from "../identity";

export default function Workspace({ children }: { children: ReactNode }) {
  return <div className="vt-work">
    <header className="vt-bar"><Identity />
      <nav aria-label="Área comercial">
        <Link href="/opportunities">Oportunidades</Link>
        <Link href="/activity">Resultados</Link>
        <Link href="/jarvis">Jarvis</Link>
        <Link href="/settings">Configurações</Link>
        <Link href="/billing">Assinatura</Link>
        <Link href="/ajuda">Ajuda</Link>
      </nav>
      <form method="post" action="/api/auth/logout"><button>Sair</button></form>
    </header>{children}
  </div>;
}
