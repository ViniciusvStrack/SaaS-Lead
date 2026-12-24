import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import OnboardingPage from "./page.js";
import { nextOnboardingStep } from "./state.js";
import SettingsPage from "../../(dashboard)/settings/page.js";

vi.mock("next/headers",()=>({cookies:async()=>({get:()=>undefined})}));

describe("horizontal onboarding",()=>{
  it("starts with the business profile when settings are empty",()=>{expect(nextOnboardingStep({version:0,whatsappConnected:false})).toBe("BUSINESS_PROFILE");});
  it("resumes at connection after universal settings were saved",()=>{expect(nextOnboardingStep({version:2,whatsappConnected:false})).toBe("WHATSAPP_CONNECTION");});
  it("finishes only after settings and WhatsApp are ready",()=>{expect(nextOnboardingStep({version:1,whatsappConnected:true})).toBe("COMPLETE");});
  it("renders universal profile, hours and policy fields",async()=>{const html=renderToStaticMarkup(await OnboardingPage({ searchParams: Promise.resolve({}) }));expect(html).toContain("Configure sua operação");expect(html).toContain("Horário de atendimento");expect(html).toContain("Permitir descontos");expect(html).toContain("Fuso horário");});
  it("preserves and displays a valid selected plan", async ()=>{const html=renderToStaticMarkup(await OnboardingPage({ searchParams: Promise.resolve({ plan: "professional_v2" }) }));expect(html).toContain("Plano selecionado:");expect(html).toContain("Profissional");});
  it("ignores unknown plans", async ()=>{const html=renderToStaticMarkup(await OnboardingPage({ searchParams: Promise.resolve({ plan: "unknown" }) }));expect(html).not.toContain("Plano selecionado:");});
  it("keeps the onboarding action accessible and session-aware", async ()=>{const html=renderToStaticMarkup(await OnboardingPage({ searchParams: Promise.resolve({}) }));expect(html).toContain('aria-busy="false"');expect(html).toContain("Salvar e continuar");});
  it("renders a settings screen that does not depend on an industry",async()=>{const html=renderToStaticMarkup(await SettingsPage());expect(html).toContain("Objetivos comerciais");expect(html).toContain("Como sua equipe atende");expect(html).toContain("Configurações da empresa");expect(html).toContain("Tom de comunicação");expect(html).toContain('href="/billing"');expect(html).not.toContain("oficina");});
});
