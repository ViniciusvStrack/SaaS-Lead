import { Controller, Get, HttpException, Inject } from "@nestjs/common";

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
  async ready(): Promise<ReadinessResult> {
    const result = await this.readiness.check();
    if (!result.ready) throw new HttpException(result, 503);
    return result;
  }
}
