import { Module } from "@nestjs/common";
import { createDatabaseClient } from "@saas-lead/database";
import { AuthModule } from "../auth/auth.module.js";
import { AnalyticsController } from "./analytics.controller.js";
import { ProductMetricsService } from "./product-metrics.service.js";

@Module({ imports: [AuthModule], controllers: [AnalyticsController], providers: [ProductMetricsService, { provide: "ANALYTICS_DATABASE", useFactory: () => createDatabaseClient(process.env.DATABASE_URL ?? "") }], exports: [ProductMetricsService] })
export class AnalyticsModule {}
