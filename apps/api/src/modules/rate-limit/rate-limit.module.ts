import { Global, Module } from "@nestjs/common";
import { RateLimitMiddleware } from "./rate-limit.middleware.js";
import { RateLimitService } from "./rate-limit.service.js";
@Global()
@Module({ providers: [RateLimitService, RateLimitMiddleware], exports: [RateLimitService, RateLimitMiddleware] })
export class RateLimitModule {}
