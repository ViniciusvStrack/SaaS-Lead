import type { PlanContract } from "./billing.js";

export type CommercialPlan = PlanContract & {
  displayName: string;
  priceBrl: number;
  description: string;
  features: readonly string[];
};

/** Public catalog mirrored by the billing seed migration. Keep codes stable. */
export const COMMERCIAL_PLANS: readonly CommercialPlan[] = [
  {
    "code": "essential_v2",
    "displayName": "Essencial",
    "priceBrl": 197,
    "description": "Para organizar os primeiros retornos.",
    "entitlements": {
      "messages.analyze": 500,
      "users.seat": 2,
      "whatsapp.number": 1,
      "automation.chatbot": false,
      "jarvis.minutes": 0
    },
    "features": [
      "500 conversas/mês",
      "1 conexão WhatsApp",
      "2 usuários",
      "Assistente comercial"
    ]
  },
  {
    "code": "professional_v2",
    "displayName": "Profissional",
    "priceBrl": 397,
    "description": "Para acompanhar o desempenho da equipe.",
    "entitlements": {
      "messages.analyze": 1500,
      "users.seat": 5,
      "whatsapp.number": 2,
      "automation.chatbot": false,
      "jarvis.minutes": 0
    },
    "features": [
      "1.500 conversas/mês",
      "2 conexões WhatsApp",
      "5 usuários",
      "Relatórios comerciais"
    ]
  },
  {
    "code": "business_v2",
    "displayName": "Business",
    "priceBrl": 797,
    "description": "Para operações com várias equipes.",
    "entitlements": {
      "messages.analyze": 4000,
      "users.seat": 12,
      "whatsapp.number": 4,
      "automation.chatbot": false,
      "jarvis.minutes": 0
    },
    "features": [
      "4.000 conversas/mês",
      "4 conexões WhatsApp",
      "12 usuários",
      "Suporte prioritário"
    ]
  }
] as const;

export const COMMERCIAL_PLAN_CODES = COMMERCIAL_PLANS.map(({ code }) => code) as readonly string[];

export function findCommercialPlan(code: string): CommercialPlan | undefined {
  return COMMERCIAL_PLANS.find((plan) => plan.code === code);
}
