import { requestsStop } from "./stop-request.js";
import type { ConversationSnapshot, InboundMessageEvent, OrganizationId, WebhookEventId } from "@saas-lead/contracts";

import type { NormalizeWebhookJob } from "../queues/webhook-normalize.queue.js";
import { requireJobIdentity } from "../tenant-job-contract.js";

export interface StoredInboundWebhook {
  id: string;
  organizationId: string;
  phoneNumberId: string;
  senderId: string;
  senderName?: string;
  messageId: string;
  body: string;
  occurredAt: Date;
}

export type InboundProcessingStatus = "PENDING" | "PROCESSING" | "PROCESSED" | "FAILED";

export interface InboundProcessingMetrics {
  increment(name: "received" | "processed" | "deduplicated" | "failed", organizationId: string): void;
}

export interface ConversationStore {
  loadWebhookForTenant(webhookEventId: string, organizationId: string): Promise<StoredInboundWebhook | undefined>;
  applyInboundAtomically(event: InboundMessageEvent): Promise<ConversationSnapshot>;
  markProcessing?(webhookEventId: string, organizationId: string): Promise<boolean>;
  markFailed?(webhookEventId: string, organizationId: string): Promise<void>;
}

export class NormalizeInboundProcessor {
  constructor(private readonly store: ConversationStore, private readonly metrics: InboundProcessingMetrics = { increment: () => undefined }) {}

  async process(job: NormalizeWebhookJob): Promise<ConversationSnapshot & {skipAnalysis?:boolean}> {
    requireJobIdentity(job);
    this.metrics.increment("received", job.organizationId);
    const claimed = await this.store.markProcessing?.(job.webhookEventId, job.organizationId);
    if (claimed === false) this.metrics.increment("deduplicated", job.organizationId);
    const webhook = await this.store.loadWebhookForTenant(job.webhookEventId, job.organizationId);
    if (!webhook) throw new Error("Webhook event not found");
    try {
      const snapshot = await this.store.applyInboundAtomically({
      webhookEventId: webhook.id as WebhookEventId,
      organizationId: webhook.organizationId as OrganizationId,
      phoneNumberId: webhook.phoneNumberId,
      externalMessageId: webhook.messageId,
      externalContactId: webhook.senderId,
      ...(webhook.senderName ? { contactName: webhook.senderName } : {}),
      body: webhook.body,
      occurredAt: webhook.occurredAt,
      });
      this.metrics.increment("processed", job.organizationId);
      return requestsStop(webhook.body) ? {...snapshot,skipAnalysis:true} : snapshot;
    } catch (error) {
      await this.store.markFailed?.(job.webhookEventId, job.organizationId);
      this.metrics.increment("failed", job.organizationId);
      throw error;
    }
  }
}
