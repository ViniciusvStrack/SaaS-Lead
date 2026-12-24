"use client";

import Link from "next/link";
import { useEffect, useState, type FormEvent } from "react";
import type { BusinessSettings } from "../lib/settings";

const lists = [
  ["goals", "Objetivos comerciais", "Agendar uma demonstração após qualificar o contato."],
  ["commercialPolicies", "Políticas comerciais", "Descreva as etapas, os limites e quando encaminhar para atendimento humano."],
  ["allowedClaims", "Diferenciais confirmados", "Oferecemos suporte em português de segunda a sexta."],
] as const;

type Profile = BusinessSettings & Partial<Record<typeof lists[number][0], string[]>>;
const tones = ["consultivo", "direto", "acolhedor"];
const zones = ["America/Sao_Paulo", "America/Recife", "America/Manaus"];
const weekdays = ["MONDAY", "TUESDAY", "WEDNESDAY", "THURSDAY", "FRIDAY"];

export function ProfileForm({ initial, onboarding = false, planCode }: {
  initial?: Profile | null;
  onboarding?: boolean;
  planCode?: string | undefined;
}) {
  const [profile, setProfile] = useState(initial);
  const [status, setStatus] = useState<"loading" | "ready" | "failed">("loading");
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    const controller = new AbortController();
    async function load() {
      try {
        const response = await fetch("/api/settings", { cache: "no-store", signal: controller.signal });
        if (response.status === 401 && onboarding) {
          window.location.href = "/login?next=%2Fonboarding";
          return;
        }
        if (!response.ok) throw new Error();
        const data: Profile = await response.json();
        if (!Number.isInteger(data.version)) throw new Error();
        if (!controller.signal.aborted) {
          setProfile(data);
          setStatus("ready");
        }
      } catch {
        if (!controller.signal.aborted) setStatus("failed");
      }
    }
    void load();
    return () => controller.abort();
  }, [onboarding]);

  const first = profile?.businessHours?.[0];
  const tone = profile?.tone || "consultivo";
  const timezone = profile?.timezone || "America/Sao_Paulo";
  const disabled = status !== "ready" || saving;

  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (disabled) return;
    const form = new FormData(event.currentTarget);
    const read = (key: string) => String(form.get(key) ?? "").trim();
    const name = read("name");
    const opensAt = read("opensAt");
    const closesAt = read("closesAt");
    setSaved(false);
    if (!name || !opensAt || !closesAt || opensAt >= closesAt) {
      setError("Preencha o nome e informe um horário válido.");
      return;
    }
    const values: Partial<Record<typeof lists[number][0], string[]>> = {};
    for (const [key, label] of lists) {
      const items = read(key).split(/\r?\n/).map(item => item.trim()).filter(Boolean);
      if (items.length > 8 || items.some(item => item.length > 180)) {
        setError("No campo «" + label + "», use até 8 itens de 180 caracteres cada.");
        return;
      }
      values[key] = items;
    }
    const businessHours = first && first.opensAt === opensAt && first.closesAt === closesAt
      ? profile?.businessHours
      : weekdays.map(day => ({ day, opensAt, closesAt }));
    setSaving(true);
    setError("");
    try {
      const response = await fetch("/api/settings", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name, industry: read("industry"), description: read("description"),
          tone: read("tone"), timezone: read("timezone"), allowDiscounts: form.has("allowDiscounts"),
          planCode, businessHours, ...values,
        }),
      });
      if (response.status === 401 && onboarding) {
        window.location.href = "/login?next=%2Fonboarding";
        return;
      }
      if (!response.ok) throw new Error();
      setProfile(current => current && businessHours ? { ...current, businessHours } : current);
      if (onboarding) window.location.href = "/settings";
      else setSaved(true);
    } catch {
      setError("Não foi possível salvar. Verifique sua sessão e tente novamente.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <form key={status} onSubmit={save} aria-busy={saving} onChange={() => { setSaved(false); setError(""); }}>
      {status === "loading" && <p role="status">Carregando configurações…</p>}
      {status === "failed" && <p role="alert">Não foi possível carregar as configurações. <button type="button" onClick={() => window.location.reload()}>Tentar novamente</button></p>}
      <div className="form-grid">
        <label>Nome da empresa<input disabled={disabled} name="name" defaultValue={profile?.name ?? (onboarding ? "Minha empresa" : "")} required /></label>
        <label>Segmento<input disabled={disabled} name="industry" defaultValue={profile?.industry} placeholder="Ex.: tecnologia, varejo, serviços" /></label>
      </div>
      <label>Descrição<textarea disabled={disabled} name="description" defaultValue={profile?.description} placeholder="O que sua empresa oferece e para quem?" /></label>
      <div className="form-grid">
        <label>Tom de comunicação<select disabled={disabled} name="tone" defaultValue={tone}>
          {Array.from(new Set([...tones, tone])).map(value => <option key={value} value={value}>{value}</option>)}
        </select></label>
        <label>Fuso horário<select disabled={disabled} name="timezone" defaultValue={timezone}>
          {Array.from(new Set([...zones, timezone])).map(value => <option key={value}>{value}</option>)}
        </select></label>
      </div>
      <p className="field-note" id="profile-limits">Em cada campo abaixo, escreva um item por linha. Use até 8 itens de 180 caracteres cada.</p>
      {lists.map(([key, label, hint]) => (
        <label key={key}>{label}
          <textarea disabled={disabled} name={key} rows={3} aria-describedby="profile-limits" defaultValue={profile?.[key]?.join("\n")} placeholder={hint} />
        </label>
      ))}
      <fieldset disabled={disabled}>
        <legend>Horário de atendimento</legend>
        <div className="hours-row">
          <span>Segunda a sexta</span>
          <input aria-label="Abertura" type="time" name="opensAt" defaultValue={first?.opensAt ?? "09:00"} />
          <span>até</span>
          <input aria-label="Fechamento" type="time" name="closesAt" defaultValue={first?.closesAt ?? "18:00"} />
        </div>
      </fieldset>
      <label className="check-row"><input disabled={disabled} type="checkbox" name="allowDiscounts" defaultChecked={profile?.allowDiscounts ?? false} />Permitir descontos</label>
      {onboarding && <p className="field-note">Desativado por padrão. A IA nunca cria descontos sem esta permissão.</p>}
      {error && <p role="alert" className="field-note">{error}</p>}
      <footer>
        {onboarding ? <Link href="/site">Continuar depois</Link> : <span role="status">{saved ? "Alterações salvas." : ""}</span>}
        <button type="submit" disabled={disabled}>{saving ? "Salvando..." : onboarding ? "Salvar e continuar →" : "Salvar alterações"}</button>
      </footer>
    </form>
  );
}
