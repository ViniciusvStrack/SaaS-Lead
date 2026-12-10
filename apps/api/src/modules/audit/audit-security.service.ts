import { Injectable } from "@nestjs/common";

export interface SecurityIssue {
  severity: "critical" | "high" | "medium" | "low";
  category: "auth" | "config" | "secret" | "rbac" | "webhook";
  description: string;
  location: string;
  recommendation: string;
}

export interface SecurityAuditReport {
  passed: boolean;
  issues: SecurityIssue[];
  summary: {
    critical: number;
    high: number;
    medium: number;
    low: number;
  };
}

@Injectable()
export class SecurityAuditService {
  async audit(): Promise<SecurityAuditReport> {
    const issues: SecurityIssue[] = [];

    // Verificar variáveis de ambiente sensíveis
    this.checkEnvVars(issues);

    // Verificar configurações de webhook
    this.checkWebhookConfig(issues);

    // Verificar RBAC
    this.checkRBACConfig(issues);

    const critical = issues.filter(i => i.severity === "critical").length;
    const high = issues.filter(i => i.severity === "high").length;
    const medium = issues.filter(i => i.severity === "medium").length;
    const low = issues.filter(i => i.severity === "low").length;

    return {
      passed: critical === 0 && high === 0,
      issues,
      summary: { critical, high, medium, low },
    };
  }

  private checkEnvVars(issues: SecurityIssue[]): void {
    // Verificar se META_APP_SECRET não está usando valor padrão
    const metaAppSecret = process.env.META_APP_SECRET;
    if (metaAppSecret === "SET_FROM_META_APP_DASHBOARD" || !metaAppSecret) {
      issues.push({
        severity: "critical",
        category: "secret",
        description: "META_APP_SECRET não está configurado ou está usando valor padrão",
        location: ".env.example / .env",
        recommendation: "Definir META_APP_SECRET com um valor seguro gerado aleatoriamente",
      });
    }

    // Verificar se META_WEBHOOK_VERIFY_TOKEN não está usando valor padrão
    const metaWebhookVerifyToken = process.env.META_WEBHOOK_VERIFY_TOKEN;
    if (metaWebhookVerifyToken === "SET_A_RANDOM_VERIFICATION_TOKEN" || !metaWebhookVerifyToken) {
      issues.push({
        severity: "high",
        category: "secret",
        description: "META_WEBHOOK_VERIFY_TOKEN não está configurado ou está usando valor padrão",
        location: ".env.example / .env",
        recommendation: "Definir META_WEBHOOK_VERIFY_TOKEN com um valor seguro",
      });
    }

    // Verificar se META_ACCESS_TOKEN não está exposto
    const metaAccessToken = process.env.META_ACCESS_TOKEN;
    if (metaAccessToken && metaAccessToken.includes("SET_")) {
      issues.push({
        severity: "critical",
        category: "secret",
        description: "META_ACCESS_TOKEN não está configurado corretamente",
        location: ".env.example / .env",
        recommendation: "Definir META_ACCESS_TOKEN com o token de acesso real da Meta",
      });
    }
  }

  private checkWebhookConfig(issues: SecurityIssue[]): void {
    // Verificar se o webhook está configurado com verificação de assinatura
    const metaWebhookVerifyToken = process.env.META_WEBHOOK_VERIFY_TOKEN;
    if (!metaWebhookVerifyToken || metaWebhookVerifyToken.includes("SET_")) {
      issues.push({
        severity: "high",
        category: "webhook",
        description: "Webhook da Meta não tem token de verificação configurado",
        location: ".env.example / .env",
        recommendation: "Configurar META_WEBHOOK_VERIFY_TOKEN para validar assinaturas dos webhooks da Meta",
      });
    }
  }

  private checkRBACConfig(issues: SecurityIssue[]): void {
    // Verificar se há endpoints sem proteção de RBAC
    // Isso é uma verificação básica - em produção seria mais abrangente
    issues.push({
      severity: "medium",
      category: "rbac",
      description: "Verificar se todos os endpoints protegidos validam sessão de usuário",
      location: "apps/api/src/modules/**",
      recommendation: "Revisar todos os controllers para garantir que usam requireSession()",
    });
  }
}
