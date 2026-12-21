import "reflect-metadata";
import { Test } from "@nestjs/testing";
import { afterEach, describe, expect, it } from "vitest";
import { HealthController } from "../src/health.controller.js";
import { DATABASE_PROBE, REDIS_PROBE, ReadinessService } from "../src/readiness.service.js";

describe("health contract", () => {
  let module: { close: () => Promise<void> } | undefined;
  afterEach(async () => module?.close());
  async function createController(database: () => Promise<boolean>, redis: () => Promise<boolean>) {
    const testingModule = await Test.createTestingModule({ controllers: [HealthController], providers: [ReadinessService, { provide: DATABASE_PROBE, useValue: database }, { provide: REDIS_PROBE, useValue: redis }] }).compile();
    module = testingModule;
    return testingModule.get(HealthController);
  }
  it("keeps liveness minimal", async () => {
    const controller = await createController(async () => false, async () => false);
    expect(controller.health()).toEqual({ status: "ok" });
  });
  it("returns a stable ready shape", async () => {
    const controller = await createController(async () => true, async () => true);
    const result = await controller.ready();
    expect(result).toMatchObject({ status: "ready", ready: true, dependencies: { database: true, redis: true } });
    expect(result.latencyMs).toEqual({ database: expect.any(Number), redis: expect.any(Number) });
  });
  it("does not expose probe errors or secrets", async () => {
    const controller = await createController(async () => { throw new Error("postgres://user:password@host/db"); }, async () => true);
    await expect(controller.ready()).rejects.toMatchObject({ status: 503, response: { status: "not_ready", ready: false, dependencies: { database: false, redis: true } } });
    try { await controller.ready(); } catch (error) { expect(JSON.stringify(error)).not.toContain("password"); }
  });
});
