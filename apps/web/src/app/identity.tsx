import Link from "next/link";
import { VitracyMark } from "./site/vitracy-mark";

export function Identity() {
  return <Link className="vt-id" href="/" aria-label="Vitracy, início"><VitracyMark />Vitracy</Link>;
}

export function PublicBar() {
  return <header className="vt-bar"><Identity /><nav aria-label="Site">
    <Link href="/demo">Demonstração</Link><Link href="/planos">Planos</Link>
    <Link href="/ajuda">Ajuda</Link><Link href="/login">Entrar</Link>
  </nav></header>;
}

export function LegalLinks() {
  return <footer className="vt-legal"><Link href="/privacy">Privacidade</Link>
    <Link href="/terms">Termos de uso</Link><Link href="/ajuda">Central de ajuda</Link></footer>;
}
