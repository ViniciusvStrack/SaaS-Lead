import Link from "next/link";
import TeamInviteForm from "./team-invite-form";
import TeamInvitationList from "./team-invitation-list";

export default function TeamPage() {
  return <main><nav><Link href="/settings">Configurações</Link><Link href="/site">Sair</Link></nav><section><p>EQUIPE</p><h1>Convide sua equipe</h1><p>Adicione administradores e agentes para acompanhar oportunidades juntos.</p><TeamInviteForm /><TeamInvitationList /></section></main>;
}
