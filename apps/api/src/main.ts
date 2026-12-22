import "reflect-metadata";

import { NestFactory } from "@nestjs/core";
import { loadConfig } from "@saas-lead/config";
import { createLogger, withCorrelation } from "@saas-lead/observability";

import { AppModule } from "./app.module.js";
import { RateLimitMiddleware } from "./modules/rate-limit/rate-limit.middleware.js";
import { RateLimitService } from "./modules/rate-limit/rate-limit.service.js";
import { ApiExceptionFilter } from "./http-exception.filter.js";

const config = loadConfig(process.env);
const logger = createLogger(withCorrelation({}));
const app = await NestFactory.create(AppModule, { rawBody: true });
app.useGlobalFilters(new ApiExceptionFilter());
const rateLimitMiddleware = new RateLimitMiddleware(new RateLimitService());
app.use(rateLimitMiddleware.use.bind(rateLimitMiddleware));
const port = Number(process.env.API_PORT ?? 3001);

let shuttingDown = false;
const shutdown = async (signal: string) => {
  if (shuttingDown) return;
  shuttingDown = true;
  logger.info("api shutdown requested", { signal });
  await app.close();
};

process.once("SIGTERM", () => void shutdown("SIGTERM"));
process.once("SIGINT", () => void shutdown("SIGINT"));

await app.listen(port);
logger.info("api ready", { nodeEnv: config.nodeEnv });
