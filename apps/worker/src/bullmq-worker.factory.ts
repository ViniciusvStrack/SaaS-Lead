import { Queue, Worker } from "bullmq";
import { isTerminalFailure, type QueueWorkerFactory } from "./worker-runtime.js";

export const DEFAULT_ATTEMPTS = 5;
export const DEFAULT_BACKOFF_MS = 2_000;

export function createBullMqWorkerFactory(redisUrl: string, concurrency = 5): QueueWorkerFactory {
  if (!redisUrl) throw new Error("REDIS_URL is required");
  return (queue, process) => {
    const worker = new Worker(queue, (job) => process(job.data), {
      connection: { url: redisUrl, maxRetriesPerRequest: null },
      concurrency,
      autorun: true,
      settings: { backoffStrategy: (_attemptsMade: number) => DEFAULT_BACKOFF_MS },
      prefix: "saas-lead",
    });
    const deadLetterQueue = new Queue(`${queue}.dead-letter`, {
      connection: { url: redisUrl, maxRetriesPerRequest: null },
      prefix: "saas-lead",
    });
    return {
      close: async () => { await worker.close(); await deadLetterQueue.close(); },
      onError: (listener) => { worker.on("error", listener); },
      onCompleted: (listener) => { worker.on("completed", () => listener()); },
      onRetry: (listener) => { worker.on("failed", (job) => {
        if (job && !isTerminalFailure(job.attemptsMade, job.opts.attempts ?? 1)) listener();
      }); },
      onFailed: (listener) => {
        worker.on("failed", async (job, error) => {
          if (!job) return;
          const maxAttempts = job.opts.attempts ?? 1;
          if (!isTerminalFailure(job.attemptsMade, maxAttempts)) return;
          const jobInfo = { ...(job.id ? { id: job.id } : {}), attemptsMade: job.attemptsMade, maxAttempts };
          listener(jobInfo, error);
          await deadLetterQueue.add("dead-letter", {
            originalQueue: queue,
            originalJobId: job.id ?? "unknown",
            attempts: job.attemptsMade,
            errorType: error.name || "Error",
            failedAt: new Date().toISOString(),
          }, { jobId: `${job.id ?? "unknown"}:${job.attemptsMade}`, removeOnComplete: 1_000, removeOnFail: 5_000 });
        });
      },
    };
  };
}
