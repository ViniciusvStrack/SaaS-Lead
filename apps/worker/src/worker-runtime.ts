export type QueueHandler = (data: unknown) => Promise<unknown>;
export type SafeWorkerError = { queue: string; errorType: string };
export type DeadLetterEntry = { queue: string; jobId: string; attempts: number; maxAttempts: number; errorType: string };
export type WorkerMetric = "started" | "completed" | "retrying" | "failed" | "dead_lettered";
export type SafeWorkerMetric = { queue: string; metric: WorkerMetric };
export interface QueueWorker {
  close(): Promise<void>;
  onError(listener: (error: Error) => void): void;
  onFailed?(listener: (job: { id?: string; attemptsMade?: number; maxAttempts?: number } | undefined, error: Error) => void): void;
  onCompleted?(listener: () => void): void;
  onRetry?(listener: () => void): void;
}
export type QueueWorkerFactory = (queue: string, process: QueueHandler) => QueueWorker;

export function isTerminalFailure(attemptsMade: number, maxAttempts: number): boolean {
  return Number.isFinite(attemptsMade) && Number.isFinite(maxAttempts) && attemptsMade >= Math.max(1, maxAttempts);
}

export class WorkerRuntime {
  private workers: QueueWorker[] = [];
  private started = false;
  private closed = false;

  constructor(
    private readonly factory: QueueWorkerFactory,
    private readonly handlers: Readonly<Record<string, QueueHandler>>,
    private readonly logError: (entry: SafeWorkerError) => void = () => undefined,
    private readonly deadLetter: (entry: DeadLetterEntry) => void = () => undefined,
    private readonly metric: (entry: SafeWorkerMetric) => void = () => undefined,
  ) {}

  start() {
    if (this.closed) throw new Error("Worker runtime is closed");
    if (this.started) return;
    this.started = true;
    for (const [queue, handler] of Object.entries(this.handlers)) {
      const worker = this.factory(queue, handler);
      this.metric({ queue, metric: "started" });
      worker.onError((error) => this.logError({ queue, errorType: error.name || "Error" }));
      worker.onCompleted?.(() => this.metric({ queue, metric: "completed" }));
      worker.onRetry?.(() => this.metric({ queue, metric: "retrying" }));
      worker.onFailed?.((job, error) => {
        const attempts = job?.attemptsMade ?? 0;
        const maxAttempts = job?.maxAttempts ?? 1;
        if (!isTerminalFailure(attempts, maxAttempts)) {
          this.metric({ queue, metric: "failed" });
          return;
        }
        this.metric({ queue, metric: "dead_lettered" });
        this.deadLetter({ queue, jobId: job?.id ?? "unknown", attempts, maxAttempts, errorType: error.name || "Error" });
      });
      this.workers.push(worker);
    }
  }

  async close() {
    if (this.closed) return;
    this.closed = true;
    await Promise.all(this.workers.map((worker) => worker.close()));
  }
}
