import type { DatabaseClient } from "@saas-lead/database";

export type PriorityLevel = "LOW" | "MEDIUM" | "HIGH" | "CRITICAL";
export type PriorityStatus = "APPROVED" | "BLOCKED";

export interface PriorityScore {
  id: string;
  organizationId: string;
  opportunityId: string;
  score: number; // 0-100
  level: PriorityLevel;
  status: PriorityStatus;
  reasons: string[];
  factors: {
    hasSuggestion: number;
    priorityLevel: number;
    knownValue: number;
    noOutboundSent: number;
    cooldownPenalty: number;
    opportunityOpen: number;
  };
  calculatedAt: Date;
}

export interface PriorityEngineInput {
  id: string;
  organizationId: string;
  opportunityId: string;
  type: string;
  priority: string;
  status: string;
  knownValue?: number | null;
  detectedAt?: Date;
  hasSuggestion: boolean;
  hasOutbound: boolean;
  cooldownActive: boolean;
}

const SCORE_WEIGHTS = {
  HAS_SUGGESTION: 25,
  PRIORITY_URGENT: 25,
  PRIORITY_HIGH: 15,
  PRIORITY_MEDIUM: 10,
  PRIORITY_LOW: -10,
  KNOWN_VALUE_HIGH: 20,    // > 5000
  KNOWN_VALUE_MEDIUM: 10,  // > 1000
  KNOWN_VALUE_LOW: 0,      // > 0
  NO_OUTBOUND_SENT: 10,
  OPPORTUNITY_OPEN: 5,
  COOLDOWN_PENALTY: -60,
};

const SCORE_THRESHOLDS = {
  CRITICAL: 80,
  HIGH: 60,
  MEDIUM: 40,
  LOW: 0,
};

export class PriorityEngine {
  calculate(input: PriorityEngineInput): PriorityScore {
    const factors = this.calculateFactors(input);
    const score = this.calculateScore(factors);
    const level = this.getLevel(score);
    const status = this.getStatus(input, score);
    const reasons = this.getReasons(factors, input);

    return {
      id: input.id,
      organizationId: input.organizationId,
      opportunityId: input.opportunityId,
      score,
      level,
      status,
      reasons,
      factors,
      calculatedAt: new Date(),
    };
  }

  private calculateFactors(input: PriorityEngineInput) {
    const hasSuggestionScore = input.hasSuggestion ? SCORE_WEIGHTS.HAS_SUGGESTION : 0;
    const priorityScore = this.getPriorityScore(input.priority);
    const knownValueScore = this.getKnownValueScore(input.knownValue);
    const noOutboundScore = input.hasOutbound ? 0 : SCORE_WEIGHTS.NO_OUTBOUND_SENT;
    const cooldownPenalty = input.cooldownActive ? SCORE_WEIGHTS.COOLDOWN_PENALTY : 0;
    const opportunityOpenScore = input.status === "OPEN" ? SCORE_WEIGHTS.OPPORTUNITY_OPEN : 0;

    return {
      hasSuggestion: hasSuggestionScore,
      priorityLevel: priorityScore,
      knownValue: knownValueScore,
      noOutboundSent: noOutboundScore,
      cooldownPenalty,
      opportunityOpen: opportunityOpenScore,
    };
  }

  private calculateScore(factors: ReturnType<this["calculateFactors"]>): number {
    let score =
      factors.hasSuggestion +
      factors.priorityLevel +
      factors.knownValue +
      factors.noOutboundSent +
      factors.cooldownPenalty +
      factors.opportunityOpen;

    // Clamp between 0 and 100
    return Math.max(0, Math.min(100, score));
  }

  private getLevel(score: number): PriorityLevel {
    if (score >= SCORE_THRESHOLDS.CRITICAL) return "CRITICAL";
    if (score >= SCORE_THRESHOLDS.HIGH) return "HIGH";
    if (score >= SCORE_THRESHOLDS.MEDIUM) return "MEDIUM";
    return "LOW";
  }

  private getStatus(input: PriorityEngineInput, score: number): PriorityStatus {
    // Regras de negócio:
    // 1. Sem sugestão aprovada → BLOCKED
    // 2. Já tem outbound enviado → BLOCKED
    // 3. Score baixo (< 50) → BLOCKED
    // 4. Senão → APPROVED
    if (!input.hasSuggestion) return "BLOCKED";
    if (input.hasOutbound) return "BLOCKED";
    if (score < 50) return "BLOCKED";
    return "APPROVED";
  }

  private getReasons(
    factors: ReturnType<this["calculateFactors"]>,
    input: PriorityEngineInput,
  ): string[] {
    const reasons: string[] = [];

    if (!input.hasSuggestion) {
      reasons.push("no_approved_suggestion");
    } else {
      reasons.push("has_approved_suggestion");
    }

    if (input.hasOutbound) {
      reasons.push("outbound_already_sent");
    } else {
      reasons.push("no_outbound_sent");
    }

    if (factors.priorityLevel >= SCORE_WEIGHTS.PRIORITY_URGENT) {
      reasons.push("high_urgency");
    } else if (factors.priorityLevel >= SCORE_WEIGHTS.PRIORITY_HIGH) {
      reasons.push("high_priority");
    } else if (factors.priorityLevel >= SCORE_WEIGHTS.PRIORITY_MEDIUM) {
      reasons.push("medium_priority");
    } else if (factors.priorityLevel >= SCORE_WEIGHTS.PRIORITY_LOW) {
      reasons.push("low_priority");
    }

    if (factors.knownValue >= SCORE_WEIGHTS.KNOWN_VALUE_HIGH) {
      reasons.push("high_known_value");
    } else if (factors.knownValue >= SCORE_WEIGHTS.KNOWN_VALUE_MEDIUM) {
      reasons.push("medium_known_value");
    } else if (factors.knownValue >= SCORE_WEIGHTS.KNOWN_VALUE_LOW) {
      reasons.push("low_known_value");
    }

    if (factors.cooldownPenalty < 0) {
      reasons.push("cooldown_active");
    }

    if (factors.opportunityOpen > 0) {
      reasons.push("opportunity_open");
    }

    return reasons;
  }

  private getPriorityScore(priority: string): number {
    switch (priority.toUpperCase()) {
      case "URGENT":
        return SCORE_WEIGHTS.PRIORITY_URGENT;
      case "HIGH":
        return SCORE_WEIGHTS.PRIORITY_HIGH;
      case "MEDIUM":
        return SCORE_WEIGHTS.PRIORITY_MEDIUM;
      case "LOW":
        return SCORE_WEIGHTS.PRIORITY_LOW;
      default:
        return 0;
    }
  }

  private getKnownValueScore(knownValue?: number | null): number {
    if (!knownValue || knownValue <= 0) return 0;
    if (knownValue >= 5000) return SCORE_WEIGHTS.KNOWN_VALUE_HIGH;
    if (knownValue >= 1000) return SCORE_WEIGHTS.KNOWN_VALUE_MEDIUM;
    return SCORE_WEIGHTS.KNOWN_VALUE_LOW;
  }
}
