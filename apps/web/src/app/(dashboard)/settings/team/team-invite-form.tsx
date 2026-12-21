"use client";

import { useState } from "react";
import type { FormEvent } from "react";

export default function TeamInviteForm() {
  const [email, setEmail] = useState("");
  const [role, setRole] = useState<"ADMIN" | "AGENT">("AGENT");
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  async function submit(event: FormEvent<HTMLFormElement>) { event.preventDefault(); setBusy(true); setMessage(""); try { const response = await fetch("/api/memberships/invitations", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ email, role }) }); const body = await response.json().catch(() => ({})); if (!response.ok) throw new Error(body.message ?? "Não foi possível enviar o convite"); setMessage("Convite criado com sucesso."); setEmail(""); } catch (error) { setMessage(error instanceof Error ? error.message : "Não foi possível enviar o convite"); } finally { setBusy(false); } }
  return <form onSubmit={submit} aria-busy={busy}><label htmlFor="invite-email">E-mail</label><input id="invite-email" type="email" required value={email} onChange={(event) => setEmail(event.target.value)} placeholder="pessoa@empresa.com" /><label htmlFor="invite-role">Permissão</label><select id="invite-role" value={role} onChange={(event) => setRole(event.target.value as "ADMIN" | "AGENT")}><option value="AGENT">Agente</option><option value="ADMIN">Administrador</option></select><button type="submit" disabled={busy}>{busy ? "Enviando…" : "Enviar convite"}</button>{message ? <p role="status">{message}</p> : null}</form>;
}
