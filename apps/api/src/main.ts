import "reflect-metadata";

import { NestFactory } from "@nestjs/core";
import { loadConfig } from "@saas-lead/config";
import { createLogger, withCorrelation } from "@saas-lead/observability";

import { AppModule } from "./app.module.js";
import { RequestRateLimiter } from "./request-rate-limiter.js";

const config = loadConfig(process.env);
const logger = createLogger(withCorrelation({}));
const app = await NestFactory.create(AppModule, { rawBody: true });
const rateLimit = Number(process.env.API_RATE_LIMIT ?? 60);
const rateWindowMs = Number(process.env.API_RATE_WINDOW_MS ?? 60_000);
app.use(new RequestRateLimiter(rateLimit, rateWindowMs).middleware());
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
