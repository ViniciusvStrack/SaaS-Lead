import { PublicBar } from "../identity";
import Link from "next/link";

export default function PrivacyPage() {
  return <><PublicBar /><main className="vt-copy"><article><p>PRIVACIDADE</p><h1>Política de privacidade</h1><p>Tratamos dados comerciais para analisar oportunidades, sugerir follow-ups e operar a conta da sua empresa.</p><h2>Dados tratados</h2><p>Dados de cadastro, configurações comerciais, mensagens integradas e registros de uso necessários para prestar o serviço.</p><h2>Controle da empresa</h2><p>A empresa pode solicitar acesso, correção, exportação ou exclusão dos dados, respeitadas as obrigações legais e de segurança.</p><h2>Segurança</h2><p>Aplicamos controle de acesso por organização, auditoria e proteção de credenciais. Nunca use dados reais em ambientes de teste.</p><p><Link href="/terms">Leia também os termos de uso</Link></p></article></main></>;
}
