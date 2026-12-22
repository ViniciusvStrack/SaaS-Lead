import { readFile } from "node:fs/promises";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";

const contractPath = resolve(process.cwd(), "infra/monitoring/observability.contract.json");

describe("observability operations contract", () => {
  it("defines safe logs, bounded metrics, alerts and DLQ controls", async () => {
    const contract = JSON.parse(await readFile(contractPath, "utf8")) as {
      dataPolicy: { forbiddenFields: string[] };
      logs: { requiredFields: string[] };
      metrics: { required: Array<{ name: string; dimensions: string[] }> };
      alerts: Array<{ name: string; severity: string }>;
      deadLetterQueue: { requiredFields: string[]; forbiddenFields: string[] };
    };

    expect(contract.logs.requiredFields).toEqual(
      expect.arrayContaining(["timestamp", "service", "environment", "correlationId"]),
    );
    expect(contract.metrics.required.map((metric) => metric.name)).toEqual(
      expect.arrayContaining([
        "http_requests_total",
        "http_request_duration_ms",
        "rate_limit_rejections_total",
        "queue_jobs_total",
        "queue_dlq_depth",
        "readiness_dependency_up",
      ]),
    );
    expect(contract.alerts.map((alert) => alert.name)).toEqual(
      expect.arrayContaining([
        "ReadinessDependencyDown",
        "QueueDeadLetterGrowth",
        "RateLimitRejectionSpike",
        "HttpServerErrorRate",
      ]),
    );
    expect(contract.deadLetterQueue.requiredFields).toEqual(
      expect.arrayContaining(["queue", "jobId", "attempts", "failureClass", "correlationId"]),
    );
    expect([...contract.dataPolicy.forbiddenFields, ...contract.deadLetterQueue.forbiddenFields]).toEqual(
      expect.arrayContaining(["email", "phone", "token", "secret", "payload", "stack"]),
    );
  });

  it("does not permit unbounded tenant or identity dimensions", async () => {
    const contract = JSON.parse(await readFile(contractPath, "utf8")) as {
      dataPolicy: { forbiddenFields: string[] };
      metrics: { required: Array<{ dimensions: string[] }> };
    };
    const dimensions = contract.metrics.required.flatMap((metric) => metric.dimensions);
    expect(dimensions).not.toEqual(expect.arrayContaining(["organizationId", "userId", "email", "phone"]));
    expect(contract.dataPolicy.forbiddenFields).toEqual(expect.arrayContaining(["organizationId", "userId"]));
  });
});
