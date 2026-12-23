import { findCommercialPlan } from "@saas-lead/contracts";
import { BadRequestException, Body, Controller, Get, Headers, HttpCode, Inject, Post, Query, UnauthorizedException } from "@nestjs/common";
import type { DatabaseClient } from "@saas-lead/database";
import { SessionService } from "../auth/session.service.js";
import { AuthorizationService } from "../auth/authorization.service.js";
import { readSessionToken } from "../auth/session.service.js";
import type { SessionRecord } from "../auth/session.service.js";
import { createHmac, timingSafeEqual } from "node:crypto";
import type { MercadoPagoProvider } from "./mercadopago.provider.js";
import { idempotencyKeyForSubscription } from "./mercadopago.provider.js";
import type { PrismaSubscriptionStore } from "./prisma-subscription.store.js";
import { SubscriptionEntitlementService } from "./subscription-entitlement.service.js";
import { analyzedConversations } from "./billing-metric-mapping.js";

@Controller("subscriptions")
export class SubscriptionsController {
  constructor(
    @Inject("MERCADOPAGO_PROVIDER") private readonly provider: MercadoPagoProvider,
    @Inject("SUBSCRIPTION_STORE") private readonly store: PrismaSubscriptionStore,
    @Inject("MERCADOPAGO_WEBHOOK_SECRET") private readonly webhookSecret: string,
    @Inject(SessionService) private readonly sessions: SessionService,
    @Inject(AuthorizationService) private readonly authorization: AuthorizationService,
    @Inject("SUBSCRIPTIONS_DATABASE") private readonly database: DatabaseClient,
    @Inject(SubscriptionEntitlementService) private readonly entitlements: SubscriptionEntitlementService,
  ) {}

  @Get("current")
  async current(@Headers("cookie") cookie?: string) {
    const organizationId = await this.organizationId(cookie);
    const subscription = await this.store.findByOrganization(organizationId);
    if (!subscription) return { subscription: null };
    return { subscription: { id: subscription.id, planCode: subscription.plan.code, planName: subscription.plan.name, status: subscription.status, checkoutUrl: subscription.checkoutUrl, trialEndsAt: subscription.trialEndsAt, currentPeriodEndsAt: subscription.currentPeriodEndsAt, createdAt: subscription.createdAt } };
  }

  @Get("usage")
  async usage(@Headers("cookie") cookie?: string) {
    const organizationId = await this.organizationId(cookie);
    const subscription = await this.database.subscription.findFirst({ where: { organizationId }, include: { plan: true }, orderBy: { createdAt: "desc" } });
    const start = new Date(); start.setUTCDate(1); start.setUTCHours(0, 0, 0, 0);
    const rows = await this.database.usageRecord.groupBy({ by: ["metric"], where: { organizationId, occurredAt: { gte: start } }, _sum: { quantity: true } });
    const entitlements = subscription?.plan.entitlements && typeof subscription.plan.entitlements === "object" ? subscription.plan.entitlements as Record<string, unknown> : {};
    const usage = Object.fromEntries(rows.map((row) => [row.metric, row._sum.quantity ?? 0]));
    const limits = Object.fromEntries(Object.entries(entitlements)
      .filter(([, value]) => typeof value === "number")
      .map(([key, value]) => [key, value]));
    const metricUsage: Record<string, number> = {
      ...usage,
      "messages.analyze": await analyzedConversations(this.database, organizationId, start),
    };
    for (const key of Object.keys(limits)) if (!(key in metricUsage)) metricUsage[key] = 0;
    return { periodStart: start.toISOString(), planCode: subscription?.plan.code ?? null, usage: metricUsage, limits };
  }

  @Post()
  async create(@Headers("cookie") cookie: string | undefined, @Body() body: { planCode?: string; payerEmail?: string; idempotencyKey?: string }) {
    const session = await this.session(cookie);
    this.authorization.require("billing.manage", session);
    const organizationId = session.organizationId;
    if (!body.planCode || !body.payerEmail) throw new UnauthorizedException("planCode and payerEmail are required");
    if (!findCommercialPlan(body.planCode)) throw new BadRequestException("Plano indisponível para novas assinaturas");
    const idempotencyKey = body.idempotencyKey ?? idempotencyKeyForSubscription(organizationId, body.planCode);
    const existing = await this.store.findByIdempotency(organizationId, idempotencyKey);
    if (existing) return { id: existing.id, status: existing.status, externalSubscriptionId: existing.externalSubscriptionId };
    const external = await this.provider.createSubscription({ organizationId, planCode: body.planCode, payerEmail: body.payerEmail, idempotencyKey });
    const subscription = await this.store.create({ organizationId, planCode: body.planCode, payerEmail: body.payerEmail, idempotencyKey, externalSubscriptionId: external.externalSubscriptionId, ...(external.checkoutUrl ? { checkoutUrl: external.checkoutUrl } : {}) });
    return { id: subscription.id, status: subscription.status, externalSubscriptionId: subscription.externalSubscriptionId, ...(external.checkoutUrl ? { checkoutUrl: external.checkoutUrl } : {}) };
  }

  @Post("authorize")
  async authorize(@Headers("cookie") cookie: string | undefined, @Body() body: { action?: string }) {
    const organizationId = await this.organizationId(cookie);
    if (!body.action || !/^[a-z][a-z0-9_.-]{1,80}$/.test(body.action)) throw new UnauthorizedException("action is required");
    return this.entitlements.authorize({ organizationId, action: body.action });
  }

  private async session(cookie: string | undefined): Promise<Omit<SessionRecord, "tokenHash">> {
    const session = await this.sessions.requireSession(readSessionToken(cookie));
    const membership = await this.database.organizationMember.findUnique({ where: { organizationId_userId: { organizationId: session.organizationId, userId: session.userId } }, include: { organization: true, user: true } });
    if (!membership || membership.status !== "ACTIVE" || membership.organization.status !== "ACTIVE" || membership.user.status !== "ACTIVE") throw new UnauthorizedException("Authentication required");
    return { ...session, organizationId: membership.organizationId, role: membership.role };
  }

  private async organizationId(cookie: string | undefined): Promise<string> {
    return (await this.session(cookie)).organizationId;
  }

  @Post("webhook")
  @HttpCode(200)
  async webhook(@Query("data.id") dataId: string | undefined, @Query("id") eventId: string | undefined, @Headers("x-signature") signature: string | undefined, @Headers("x-request-id") requestId: string | undefined, @Body() body: { id?: string; date_created?: string; data?: { id?: string }; external_reference?: string; action?: string; type?: string }) {
    const resourceId = dataId ?? body.data?.id;
    if (!resourceId || !eventId || !this.verifySignature(signature, requestId, resourceId)) throw new UnauthorizedException("Invalid Mercado Pago webhook signature");
    const eventCreatedAt = parseWebhookDate(body.date_created);
    if (!eventCreatedAt || !isWithinReplayWindow(eventCreatedAt)) throw new UnauthorizedException("Invalid or expired Mercado Pago webhook timestamp");
    const subscription = await this.provider.getSubscription(resourceId);
    const organizationId = subscription.organizationId;
    if (!organizationId) return { received: true, ignored: true };
    const status = mapStatus(subscription.status ?? body.action);
    await this.store.recordEvent({ externalEventId: eventId, externalSubscriptionId: resourceId, eventCreatedAt, payload: body, status, organizationId });
    return { received: true };
  }

  private verifySignature(signature: string | undefined, requestId: string | undefined, dataId: string): boolean {
    if (!signature || !requestId) return false;
    const values = Object.fromEntries(signature.split(",").map((item) => item.split("=", 2) as [string, string]));
    const ts = values.ts; const v1 = values.v1;
    if (!ts || !v1 || !/^[a-f\d]{64}$/i.test(v1)) return false;
    const timestamp = Number(ts);
    if (!Number.isInteger(timestamp) || !isWithinReplayWindow(new Date(timestamp * 1000))) return false;
    const manifest = `id:${dataId};request-id:${requestId};ts:${ts};`;
    const expected = createHmac("sha256", this.webhookSecret).update(manifest).digest();
    const received = Buffer.from(v1, "hex");
    return received.length === expected.length && timingSafeEqual(received, expected);
  }
}

const MERCADO_PAGO_REPLAY_WINDOW_MS = 10 * 60 * 1000;

export function parseWebhookDate(value: string | undefined): Date | undefined {
  if (!value) return undefined;
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? undefined : date;
}

export function isWithinReplayWindow(date: Date, now = Date.now()): boolean {
  const age = now - date.getTime();
  return age <= MERCADO_PAGO_REPLAY_WINDOW_MS && age >= -MERCADO_PAGO_REPLAY_WINDOW_MS;
}

function mapStatus(action: string | undefined): "ACTIVE" | "PAST_DUE" | "CANCELED" | "INCOMPLETE" | "TRIALING" {
  if (action === "cancelled" || action?.includes("cancel")) return "CANCELED";
  if (action === "authorized" || action === "active" || action?.includes("approved")) return "ACTIVE";
  if (action === "paused" || action === "pending" || action?.includes("rejected") || action?.includes("failed")) return "PAST_DUE";
  return "INCOMPLETE";
}
