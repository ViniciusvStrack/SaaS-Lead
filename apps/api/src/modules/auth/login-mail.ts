import { ServiceUnavailableException } from "@nestjs/common";

export function loginMailer(env: NodeJS.ProcessEnv, send: typeof fetch = fetch) {
  const { RESEND_API_KEY: key, VITRACY_MAIL_FROM: from, VITRACY_WEB_ORIGIN: origin } = env;
  const unavailable = new ServiceUnavailableException("Login delivery unavailable");
  if (!key?.trim() || !from?.trim() || !origin || !URL.canParse(origin)) throw unavailable;
  const url = new URL(origin);
  if (url.protocol !== "https:" || url.username || url.password || url.href !== url.origin + "/") throw unavailable;
  return async (email: string, token: string) => {
    const link = new URL("/api/auth/verify", url.origin);
    link.searchParams.set("token", token);
    const response = await send("https://api.resend.com/emails", {
      method: "POST", redirect: "error", signal: AbortSignal.timeout(7000),
      headers: { Authorization: "Bearer " + key, "Content-Type": "application/json" },
      body: JSON.stringify({
        from, to: [email], subject: "Seu acesso à Vitracy",
        text: `Entre na Vitracy pelo link abaixo. Ele é pessoal, de uso único e expira em 15 minutos.\n\n${link.href}\n\nSe você não pediu este acesso, ignore a mensagem.`,
      }),
    }).catch(() => { throw unavailable; });
    if (!response.ok) throw unavailable;
  };
}
