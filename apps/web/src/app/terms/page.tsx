import { PublicBar } from "../identity";
import Link from "next/link";

export default function TermsPage() {
  return <><PublicBar /><main className="vt-copy"><article><p>TERMOS</p><h1>Termos de uso</h1><p>O Vitracy é uma ferramenta de apoio comercial. A IA sugere análises e ações; a decisão e a aprovação continuam com a equipe da empresa.</p><h2>Uso responsável</h2><p>Você deve ter autorização para conectar canais, respeitar consentimentos e revisar mensagens antes de qualquer envio.</p><h2>Planos e limites</h2><p>Os recursos, limites e valores dependem do plano contratado e podem ser consultados na área de billing.</p><h2>Disponibilidade</h2><p>Trabalhamos para manter o serviço disponível, mas integrações externas podem sofrer indisponibilidade própria.</p><p><Link href="/privacy">Leia também a política de privacidade</Link></p></article></main></>;
}
