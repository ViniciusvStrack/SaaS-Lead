import { createConnection } from "node:net";

export function databaseTestUrl(): string | undefined {
  return process.env.TEST_DATABASE_URL;
}

export function redisTestUrl(): string | undefined {
  return process.env.REDIS_URL;
}

export async function canConnectToRedis(redisUrl: string): Promise<boolean> {
  const url = new URL(redisUrl);
  const port = Number(url.port || 6379);
  const host = url.hostname;

  return new Promise((resolve) => {
    const socket = createConnection({ host, port });
    const finish = (connected: boolean) => {
      socket.destroy();
      resolve(connected);
    };
    socket.once("connect", () => finish(true));
    socket.once("error", () => finish(false));
    socket.setTimeout(1_000, () => finish(false));
  });
}
