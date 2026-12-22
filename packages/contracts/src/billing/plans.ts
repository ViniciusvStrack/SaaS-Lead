import type { PlanContract } from "./billing.js";

export type CommercialPlan = PlanContract & {
  displayName: string;
  priceBrl: number;
  description: string;
  features: readonly string[];
};

/** Public catalog mirrored by the billing seed migration. Keep codes stable. */
export const COMMERCIAL_PLANS: readonly CommercialPlan[] = [
  { code: "essential", displayName: "Essencial", priceBrl: 397, description: "Para começar com clareza.", entitlements: { "messages.analyze": 2000, "users.seat": 3, "whatsapp.number": 1, "automation.chatbot": false, "jarvis.minutes": 0 }, features: ["2.000 conversas/mês", "1 conexão WhatsApp", "Assistente de leads", "Suporte por e-mail"] },
  { code: "professional", displayName: "Crescimento", priceBrl: 897, description: "Para times comerciais em operação.", entitlements: { "messages.analyze": 10000, "users.seat": 8, "whatsapp.number": 2, "automation.chatbot": false, "jarvis.minutes": 0 }, features: ["10.000 conversas/mês", "2 conexões WhatsApp", "Insights e prioridades", "Suporte prioritário"] },
  { code: "performance", displayName: "Escala", priceBrl: 1797, description: "Para operações comerciais em crescimento.", entitlements: { "messages.analyze": 30000, "users.seat": 20, "whatsapp.number": 5, "automation.chatbot": true, "jarvis.minutes": 0 }, features: ["30.000 conversas/mês", "5 conexões WhatsApp", "Chatbot e relatórios executivos", "Atendimento dedicado"] },
  { code: "jarvis", displayName: "Jarvis", priceBrl: 3497, description: "Para automações e voz executiva.", entitlements: { "messages.analyze": 60000, "users.seat": 50, "whatsapp.number": 10, "automation.chatbot": true, "jarvis.minutes": 300 }, features: ["60.000 conversas/mês", "10 conexões WhatsApp", "Jarvis com 300 minutos", "Atendimento dedicado"] },
] as const;

export const COMMERCIAL_PLAN_CODES = COMMERCIAL_PLANS.map(({ code }) => code) as readonly string[];

export function findCommercialPlan(code: string): CommercialPlan | undefined {
  return COMMERCIAL_PLANS.find((plan) => plan.code === code);
}
