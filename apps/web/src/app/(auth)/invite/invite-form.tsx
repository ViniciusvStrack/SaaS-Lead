"use client";

import { useState } from "react";

export default function InviteForm({ initialToken }: { initialToken: string }) {
  const [token, setToken] = useState(initialToken);
  const [userId, setUserId] = useState("");
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  async function accept() { setBusy(true); setMessage(""); try { const response = await fetch("/api/memberships/invitations/accept", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ token, userId }) }); const body = await response.json().catch(() => ({})); if (!response.ok) throw new Error(body.message ?? "Convite inválido ou expirado"); setMessage("Convite aceito. Você já pode acessar a organização."); } catch (error) { setMessage(error instanceof Error ? error.message : "Não foi possível aceitar o convite"); } finally { setBusy(false); } }
  return <form onSubmit={(event) => { event.preventDefault(); void accept(); }} aria-busy={busy}><label htmlFor="invite-token">Token do convite</label><input id="invite-token" required value={token} onChange={(event) => setToken(event.target.value)} /><label htmlFor="invite-user">Seu ID de usuário</label><input id="invite-user" required value={userId} onChange={(event) => setUserId(event.target.value)} /><button type="submit" disabled={busy}>{busy ? "Validando…" : "Aceitar convite"}</button>{message ? <p role="status">{message}</p> : null}</form>;
}
