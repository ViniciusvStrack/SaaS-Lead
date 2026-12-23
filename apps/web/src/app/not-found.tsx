import Link from "next/link";
import { PublicBar } from "./identity";
export default function Missing() {
  return <><PublicBar /><main className="vt-copy"><p>404</p><h1>Página não encontrada</h1>
    <Link href="/">Voltar ao início</Link> ou <Link href="/ajuda">consultar a ajuda</Link>.</main></>;
}
