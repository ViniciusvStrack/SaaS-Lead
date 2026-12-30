import { describe, expect, it } from "vitest";
import type { OrganizationId } from "@saas-lead/contracts";
import { isTerminalFailure, WorkerRuntime, type QueueWorkerFactory } from "../src/worker-runtime.js";
import { createWorkerHandlers } from "../src/worker-handlers.js";

describe("WorkerRuntime", () => {
  it("registers typed handlers and closes every consumer gracefully", async () => {
    const registered: Array<{ queue: string; process: (data: unknown) => Promise<unknown> }> = [];
    const closed: string[] = [];
    const factory: QueueWorkerFactory = (queue, process) => {
      registered.push({ queue, process });
      return { close: async () => { closed.push(queue); }, onError: () => undefined };
    };
    const runtime = new WorkerRuntime(factory, {
      "webhook.normalize": async (data) => ({ accepted: (data as { webhookEventId: string }).webhookEventId }),
      "message.send": async () => ({ sent: true }),
    });

    runtime.start();
    expect(registered.map(({ queue }) => queue)).toEqual(["webhook.normalize", "message.send"]);
    await expect(registered[0]!.process({ webhookEventId: "webhook-1" })).resolves.toEqual({ accepted: "webhook-1" });
    await runtime.close();
    await runtime.close();
    expect(closed).toEqual(["webhook.normalize", "message.send"]);
  });

  it("does not restart consumers after shutdown", async () => {
    const factory: QueueWorkerFactory = () => ({ close: async () => undefined, onError: () => undefined });
    const runtime = new WorkerRuntime(factory, { "webhook.normalize": async () => undefined });

    await runtime.close();
    expect(() => runtime.start()).toThrow("Worker runtime is closed");
  });

  it("logs queue failures without job payloads or credentials", () => {
    const errors: Array<Record<string, unknown>> = [];
    let report: ((error: Error) => void) | undefined;
    const factory: QueueWorkerFactory = () => ({ close: async () => undefined, onError: (listener) => { report = listener; } });
    const runtime = new WorkerRuntime(factory, { "webhook.normalize": async () => undefined }, (entry) => errors.push(entry));

    runtime.start();
    report?.(new Error("redis://user:secret@cache message body"));

    expect(errors).toEqual([{ queue: "webhook.normalize", errorType: "Error" }]);
    expect(JSON.stringify(errors)).not.toContain("secret");
    expect(JSON.stringify(errors)).not.toContain("message body");
  });

  it("records terminal failures as safe dead-letter metadata", () => {
    const deadLetters: Array<Record<string, unknown>> = [];
    let report: ((job: { id?: string; attemptsMade?: number; maxAttempts?: number } | undefined, error: Error) => void) | undefined;
    const factory: QueueWorkerFactory = () => ({ close: async () => undefined, onError: () => undefined, onFailed: (listener) => { report = listener; } });
    const runtime = new WorkerRuntime(factory, { "conversation.analyze": async () => undefined }, undefined, (entry) => deadLetters.push(entry));

    runtime.start();
    report?.({ id: "job-7", attemptsMade: 5, maxAttempts: 5 }, new Error("provider timeout with secret"));

    expect(deadLetters).toEqual([{ queue: "conversation.analyze", jobId: "job-7", attempts: 5, maxAttempts: 5, errorType: "Error" }]);
    expect(JSON.stringify(deadLetters)).not.toContain("secret");
  });

  it("emits bounded lifecycle metrics for retries, terminal failures and completion", () => {
    const metrics: string[] = [];
    let failed: ((job: { id?: string; attemptsMade?: number; maxAttempts?: number } | undefined, error: Error) => void) | undefined;
    let completed: (() => void) | undefined;
    let retry: (() => void) | undefined;
    const factory: QueueWorkerFactory = () => ({
      close: async () => undefined,
      onError: () => undefined,
      onFailed: (listener) => { failed = listener; },
      onCompleted: (listener) => { completed = listener; },
      onRetry: (listener) => { retry = listener; },
    });
    const runtime = new WorkerRuntime(factory, { "webhook.normalize": async () => undefined }, undefined, undefined, (entry) => metrics.push(entry.metric));

    runtime.start();
    completed?.();
    retry?.();
    failed?.({ id: "job-1", attemptsMade: 5, maxAttempts: 5 }, new Error("terminal"));

    expect(metrics).toEqual(["started", "completed", "retrying", "dead_lettered"]);
  });

  it("does not dead-letter a transient failure before the retry budget is exhausted", () => {
    const deadLetters: unknown[] = [];
    let report: ((job: { id?: string; attemptsMade?: number; maxAttempts?: number } | undefined, error: Error) => void) | undefined;
    const factory: QueueWorkerFactory = () => ({ close: async () => undefined, onError: () => undefined, onFailed: (listener) => { report = listener; } });
    const runtime = new WorkerRuntime(factory, { "conversation.analyze": async () => undefined }, undefined, (entry) => deadLetters.push(entry));

    runtime.start();
    report?.({ id: "job-transient", attemptsMade: 2, maxAttempts: 5 }, new Error("temporary provider failure"));

    expect(deadLetters).toEqual([]);
  });

  it("waits for every active consumer to close during shutdown and ignores repeated close", async () => {
    const releases: Array<() => void> = [];
    const closed: string[] = [];
    const factory: QueueWorkerFactory = (queue) => ({
      close: () => new Promise<void>((resolve) => { releases.push(() => { closed.push(queue); resolve(); }); }),
      onError: () => undefined,
    });
    const runtime = new WorkerRuntime(factory, { "webhook.normalize": async () => undefined, "conversation.analyze": async () => undefined });

    runtime.start();
    const closing = runtime.close();
    await Promise.resolve();
    expect(closed).toEqual([]);
    releases.forEach((release) => release());
    await closing;
    await runtime.close();
    expect(closed).toEqual(["webhook.normalize", "conversation.analyze"]);
  });
});

describe("retry policy", () => {
  it("classifies only exhausted attempts as terminal", () => {
    expect(isTerminalFailure(1, 5)).toBe(false);
    expect(isTerminalFailure(4, 5)).toBe(false);
    expect(isTerminalFailure(5, 5)).toBe(true);
    expect(isTerminalFailure(6, 5)).toBe(true);
  });
});

describe("createWorkerHandlers", () => {
  it("enqueues normalized conversations, routes analysis and rejects malformed queue data", async () => {
    const received: unknown[] = [];
    const analyses: unknown[] = [];
    const enqueued: unknown[] = [];
    const scheduled: unknown[] = [];
    const analysisResult = {
      analysis: { intent: "PURCHASE" as const, stage: "READY_TO_BUY" as const, sentiment: "NEUTRAL" as const, urgency: 0.7, summary: "Lead pronto.", suggestedNextAction: "Responder.", commercial: { discountRequested: false, discountAllowed: false, allowedDiscountPercent: null } },
      cached: false,
      lastInboundAt: new Date("2026-10-01T12:00:00.000Z"),
    };
    const snapshot = {
      conversationId: "conversation-1",
      organizationId: "org-a" as OrganizationId,
      contactId: "contact-1",
      lastMessageBody: "Olá",
      lastMessageAt: new Date("2026-10-01T12:00:00.000Z")
    };
    const handlers = createWorkerHandlers(
      { process: async (job) => { received.push(job); return snapshot; } },
      { process: async (job) => { analyses.push(job); return analysisResult; } },
      { add: async (job) => { enqueued.push(job); } },
      { schedule: async (job, dueAt) => { scheduled.push({ job, dueAt }); } },
      { process: async () => [] },
    );

    await expect(handlers["webhook.normalize"]!({ webhookEventId: "webhook-1", organizationId: "org-a" })).resolves.toEqual(snapshot);
    await expect(handlers["conversation.analyze"]!({ conversationId: "conversation-1", organizationId: "org-a", sourceWebhookEventId: "webhook-1" })).resolves.toEqual(analysisResult);
    await expect(handlers["webhook.normalize"]!({ webhookEventId: "webhook-1" })).rejects.toThrow();
    expect(received).toEqual([{ webhookEventId: "webhook-1", organizationId: "org-a" }]);
    expect(enqueued).toEqual([{ conversationId: "conversation-1", organizationId: "org-a", sourceWebhookEventId: "webhook-1" }]);
    snapshot.lastMessageBody="STOP";
    await handlers["webhook.normalize"]!({webhookEventId:"webhook-2",organizationId:"org-a"});
    expect(enqueued).toHaveLength(1);
    expect(analyses).toEqual([{ conversationId: "conversation-1", organizationId: "org-a", sourceWebhookEventId: "webhook-1" }]);
    expect(scheduled).toEqual([{ job: { conversationId: "conversation-1", organizationId: "org-a", sourceWebhookEventId: "webhook-1" }, dueAt: new Date("2026-10-01T16:00:00.000Z") }]);
  });
});
