import type { DatabaseClient } from "@saas-lead/database";
import type { SubscriptionStatus } from "@saas-lead/contracts";

export class PrismaSubscriptionStore {
  constructor(private readonly database: DatabaseClient) {}

  async findByIdempotency(organizationId: string, key: string) {
    return this.database.subscription.findUnique({ where: { organizationId_creationIdempotencyKey: { organizationId, creationIdempotencyKey: key } } });
  }

  async findByOrganization(organizationId: string) {
    return this.database.subscription.findFirst({ where: { organizationId, provider: "mercadopago" }, include: { plan: true }, orderBy: { createdAt: "desc" } });
  }

  async create(input: { organizationId: string; planCode: string; idempotencyKey: string; payerEmail: string; externalSubscriptionId: string; checkoutUrl?: string }) {
    const plan = await this.database.plan.findUnique({ where: { code: input.planCode } });
    if (!plan) throw new Error(`Plan not found: ${input.planCode}`);
    return this.database.subscription.create({
      data: {
        organizationId: input.organizationId,
        planId: plan.id,
        provider: "mercadopago",
        externalCustomerId: input.payerEmail,
        externalSubscriptionId: input.externalSubscriptionId,
        creationIdempotencyKey: input.idempotencyKey,
        ...(input.checkoutUrl ? { checkoutUrl: input.checkoutUrl } : {}),
        status: "INCOMPLETE",
      },
    });
  }

  async recordEvent(input: { externalEventId: string; externalSubscriptionId: string; eventCreatedAt: Date; payload: unknown; status: SubscriptionStatus; organizationId: string }) {
    const existing = await this.database.billingEvent.findUnique({ where: { provider_externalEventId: { provider: "mercadopago", externalEventId: input.externalEventId } } });
    if (existing) return { duplicate: true } as const;
    const result = await this.database.$transaction(async (transaction) => {
      await transaction.billingEvent.create({ data: { provider: "mercadopago", externalEventId: input.externalEventId, eventCreatedAt: input.eventCreatedAt, status: "PROCESSED", processedAt: new Date(), payloadRef: JSON.stringify(input.payload) } });
      const updated = await transaction.subscription.updateMany({
        where: {
          organizationId: input.organizationId,
          provider: "mercadopago",
          externalSubscriptionId: input.externalSubscriptionId,
          OR: [{ lastEventAt: null }, { lastEventAt: { lt: input.eventCreatedAt } }],
        },
        data: { status: input.status, lastEventAt: input.eventCreatedAt },
      });
      return updated.count;
    });
    return { duplicate: false, applied: result > 0 } as const;
  }
}
