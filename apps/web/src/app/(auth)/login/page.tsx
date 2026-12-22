import LoginForm from "./login-form";
import "./login.css";

type LoginPageProps = { searchParams: Promise<{ sent?: string; error?: string; next?: string }> };

export default async function LoginPage({ searchParams }: LoginPageProps) {
  const state = await searchParams;
  const next = state.next?.startsWith("/") && !state.next.startsWith("//") ? state.next : "/";
  return <main className="auth-page"><section className="auth-card" aria-labelledby="login-title"><span className="auth-eyebrow">SAAS LEAD</span><h1 id="login-title">Entre na sua central de leads</h1><p>Receba um link seguro de acesso no seu e-mail. Sem senha para lembrar.</p>{state.sent === "1" && <p role="status" className="auth-success">Se o e-mail estiver cadastrado, o link de acesso será enviado.</p>}{state.error && <p role="alert" className="auth-error">Não foi possível concluir o acesso. Tente novamente.</p>}<LoginForm next={next} /><p className="auth-help">Ainda não configurou sua operação? <a href="/onboarding">Conheça o onboarding</a>.</p></section></main>;
}
