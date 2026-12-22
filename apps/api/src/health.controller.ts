import { Controller, Get, Headers, HttpException, Inject } from "@nestjs/common";
import { randomUUID } from "node:crypto";

import { ReadinessService } from "./readiness.service.js";
import type { ReadinessResult } from "./readiness.service.js";

@Controller()
export class HealthController {
  constructor(@Inject(ReadinessService) private readonly readiness: ReadinessService) {}

  @Get("health")
  health(): { status: "ok" } {
    return { status: "ok" };
  }

  // Keep /ready for existing probes while exposing the canonical nested path.
  @Get(["ready", "health/ready"])
  async ready(@Headers("x-correlation-id") incomingCorrelationId?: string): Promise<ReadinessResult> {
    const correlationId = incomingCorrelationId?.trim().slice(0, 128) || randomUUID();
    const result = await this.readiness.check(correlationId);
    if (!result.ready) throw new HttpException(result, 503);
    return result;
  }
}
