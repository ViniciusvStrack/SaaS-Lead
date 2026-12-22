import { Module } from "@nestjs/common";

import { HealthController } from "./health.controller.js";
import { createConnectivityProbe } from "./connectivity-probe.js";
import { OrganizationsModule } from "./modules/organizations/organizations.module.js";
import { AuthModule } from "./modules/auth/auth.module.js";
import { OpportunitiesModule } from "./modules/opportunities/opportunities.module.js";
import { WebhooksModule } from "./modules/webhooks/webhooks.module.js";
import { SubscriptionsModule } from "./modules/subscriptions/subscriptions.module.js";
import { BusinessSettingsModule } from "./modules/business-settings/business-settings.module.js";
import { WhatsAppModule } from "./modules/whatsapp/whatsapp.module.js";
import { PrivacyModule } from "./modules/privacy/privacy.module.js";
import { MembershipsModule } from "./modules/memberships/memberships.module.js";
import { JarvisModule } from "./modules/jarvis/jarvis.module.js";
import { DATABASE_PROBE, ReadinessService, REDIS_PROBE } from "./readiness.service.js";
import { RateLimitModule } from "./modules/rate-limit/rate-limit.module.js";
import { AnalyticsModule } from "./modules/analytics/analytics.module.js";

@Module({
  imports: [RateLimitModule, AuthModule, AnalyticsModule, OrganizationsModule, OpportunitiesModule, WebhooksModule, SubscriptionsModule, BusinessSettingsModule, WhatsAppModule, PrivacyModule, MembershipsModule, JarvisModule],
  controllers: [HealthController],
  providers: [
    ReadinessService,
    { provide: DATABASE_PROBE, useValue: createConnectivityProbe(process.env.DATABASE_URL) },
    { provide: REDIS_PROBE, useValue: createConnectivityProbe(process.env.REDIS_URL) },
  ],
})
export class AppModule {}
