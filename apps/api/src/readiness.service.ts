import { Inject, Injectable } from "@nestjs/common";

export type DependencyProbe = () => Promise<boolean>;
export const DATABASE_PROBE = Symbol("DATABASE_PROBE");
export const REDIS_PROBE = Symbol("REDIS_PROBE");

export interface ReadinessResult {
  status: "ready" | "not_ready";
  ready: boolean;
  dependencies: { database: boolean; redis: boolean };
  latencyMs: { database: number; redis: number };
  correlationId?: string;
}

const emptyReadiness = (healthy: boolean, latency: number) => ({ healthy, latency });
const DEFAULT_PROBE_TIMEOUT_MS = 1_500;

@Injectable()
export class ReadinessService {
  constructor(
    @Inject(DATABASE_PROBE) private readonly databaseProbe: DependencyProbe,
    @Inject(REDIS_PROBE) private readonly redisProbe: DependencyProbe,
  ) {}

  async check(correlationId?: string): Promise<ReadinessResult> {
    const probe = async (check: DependencyProbe) => {
      const started = Date.now();
      const timeout = new Promise<false>((resolve) => setTimeout(() => resolve(false), DEFAULT_PROBE_TIMEOUT_MS));
      const healthy = await Promise.race([check(), timeout]).catch(() => false);
      return emptyReadiness(healthy, Math.max(0, Date.now() - started));
    };
    const [database, redis] = await Promise.all([probe(this.databaseProbe), probe(this.redisProbe)]);
    const ready = database.healthy && redis.healthy;
    return { status: ready ? "ready" : "not_ready", ready, dependencies: { database: database.healthy, redis: redis.healthy }, latencyMs: { database: database.latency, redis: redis.latency }, ...(correlationId ? { correlationId } : {}) };
  }
}
