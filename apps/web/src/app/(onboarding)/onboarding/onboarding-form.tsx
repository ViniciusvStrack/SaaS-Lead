"use client";
import { useState } from "react";
import Link from "next/link";

export default function OnboardingForm({ planCode }: { planCode: string | undefined }) {
  const [name, setName] = useState("Minha empresa"); const [industry, setIndustry] = useState(""); const [description, setDescription] = useState(""); const [tone, setTone] = useState("consultivo"); const [timezone, setTimezone] = useState("America/Sao_Paulo"); const [opensAt, setOpensAt] = useState("09:00"); const [closesAt, setClosesAt] = useState("18:00"); const [allowDiscounts, setAllowDiscounts] = useState(false); const [saving, setSaving] = useState(false); const [error, setError] = useState("");
  async function save() {
    if (!name.trim() || opensAt >= closesAt) { setError("Preencha o nome e informe um horário válido."); return; }
    setSaving(true); setError("");
    try {
      const response = await fetch("/api/settings", { method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ name: name.trim(), industry: industry.trim(), description: description.trim(), tone, timezone, allowDiscounts, planCode, businessHours: ["MONDAY", "TUESDAY", "WEDNESDAY", "THURSDAY", "FRIDAY"].map((day) => ({ day, opensAt, closesAt })) }) });
      if (response.status === 401) { window.location.href = "/login?next=%2Fonboarding"; return; }
      if (!response.ok) throw new Error("settings request failed");
      window.location.href = "/";
    } catch { setError("Não foi possível salvar. Verifique sua sessão e tente novamente."); }
    finally { setSaving(false); }
  }
  return <form onSubmit={(event) => { event.preventDefault(); void save(); }} aria-busy={saving}><div className="form-grid"><label>Nome da empresa<input value={name} onChange={(event) => setName(event.target.value)} required /></label><label>Segmento<input value={industry} onChange={(event) => setIndustry(event.target.value)} placeholder="Ex.: tecnologia, varejo, serviços" /></label></div><label>Descrição<textarea value={description} onChange={(event) => setDescription(event.target.value)} placeholder="O que sua empresa oferece e para quem?" /></label><div className="form-grid"><label>Tom de comunicação<select value={tone} onChange={(event) => setTone(event.target.value)}><option value="consultivo">Consultivo</option><option value="direto">Direto</option><option value="acolhedor">Acolhedor</option></select></label><label>Fuso horário<select value={timezone} onChange={(event) => setTimezone(event.target.value)}><option>America/Sao_Paulo</option><option>America/Recife</option><option>America/Manaus</option></select></label></div><fieldset><legend>Horário de atendimento</legend><div className="hours-row"><span>Segunda a sexta</span><input aria-label="Abertura" type="time" value={opensAt} onChange={(event) => setOpensAt(event.target.value)} /><span>até</span><input aria-label="Fechamento" type="time" value={closesAt} onChange={(event) => setClosesAt(event.target.value)} /></div></fieldset><label className="check-row"><input type="checkbox" checked={allowDiscounts} onChange={(event) => setAllowDiscounts(event.target.checked)} />Permitir descontos</label><p className="field-note">Desativado por padrão. A IA nunca cria descontos sem esta permissão.</p>{error && <p role="alert" className="field-note">{error}</p>}<footer><Link href="/site">Continuar depois</Link><button type="submit" disabled={saving}>{saving ? "Salvando..." : "Salvar e continuar →"}</button></footer></form>;
}
