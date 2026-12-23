import InviteForm from "./invite-form";

export default async function InvitePage({ searchParams }: { searchParams: Promise<{ token?: string }> }) {
  const params = await searchParams;
  return (
    <main className="auth-card">
      <h1>Aceitar convite</h1>
      <p>Confirme seu e-mail para entrar na organização.</p>
      <InviteForm initialToken={params.token ?? ""} />
    </main>
  );
}
