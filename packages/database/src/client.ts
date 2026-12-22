import { PrismaPg } from "@prisma/adapter-pg";
import type { PrismaClient } from "@prisma/client";
import { PrismaClient as RuntimePrismaClient } from "@prisma/client";
import { requireDatabaseUrl } from "./migration-safety.js";

export type DatabaseClient = PrismaClient;

export function requireDatabaseClient(client: PrismaClient | undefined): PrismaClient {
  if (!client) {
    throw new Error("Database client has not been initialized");
  }
  return client;
}

export function createDatabaseClient(connectionString: string): PrismaClient {
  const safeConnectionString = requireDatabaseUrl(connectionString);
  const adapter = new PrismaPg({ connectionString: safeConnectionString });
  return new RuntimePrismaClient({ adapter });
}
