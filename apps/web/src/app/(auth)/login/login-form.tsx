"use client";

import { useState } from "react";
import type { FormEvent } from "react";

export default function LoginForm() {
  const [email, setEmail] = useState("");
  const [status, setStatus] = useState<"idle" | "loading" | "error">("idle");
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); setStatus("loading");
    try {
      const response = await fetch("/api/auth/request-link", { method: "POST", body: new FormData(event.currentTarget), redirect: "follow" });
      if (!response.ok) throw new Error("login request failed");
      window.location.assign(response.url || "/login?sent=1");
    }
    catch { setStatus("error"); }
  }
  return <form method="post" action="/api/auth/request-link" onSubmit={submit}><label htmlFor="email">E-mail profissional</label><input id="email" name="email" type="email" autoComplete="email" value={email} onChange={(event) => setEmail(event.target.value)} required />{status === "error" && <p role="alert" className="auth-error">Não foi possível conectar agora. Verifique sua internet e tente novamente.</p>}<button type="submit" disabled={status === "loading" || !email.includes("@")}>{status === "loading" ? "Enviando link..." : "Enviar link de acesso"}</button></form>;
}
