import type { DatabaseClient } from "@saas-lead/database";
import { expect, it, vi } from "vitest";
import { serviceInsights } from "../src/modules/organizations/service-insights.js";

const now = new Date("2026-12-01T00:00:00Z");
function message(minutesAgo: number, direction: string, body: string | null) {
  return { occurredAt: new Date(now.getTime() - minutesAgo * 60_000), direction, body };
}

function setup(...threads: ReturnType<typeof message>[][]) {
  const findMany = vi.fn().mockResolvedValue(threads.map(messages => ({ messages })));
  const db = { conversation: { findMany } } as unknown as DatabaseClient;
  return { findMany, result: serviceInsights(db, "private-org", now) };
}

it("limits open conversations and messages to the tenant and rolling window", async () => {
  const { findMany, result } = setup();
  expect(await result).toEqual({
    waiting: { oldestMinutes: 0, hourPlus: 0, dayPlus: 0, humanRequests: 0 },
    sample: 0, answered: 0, pending: 0, medianMinutes: null, outboundCount: 0,
    questionPercent: null, greetingPercent: null, averageLength: null, topics: []
  });
  const where = { organizationId: "private-org", occurredAt: { gte: new Date("2026-11-01T00:00:00Z"), lte: now } };
  expect(findMany).toHaveBeenCalledWith(expect.objectContaining({
    where: { organizationId: "private-org", status: "OPEN", messages: { some: where } },
    take: 100,
    select: { messages: expect.objectContaining({ where, take: 50 }) }
  }));
});

it("counts each demand and first reply once per conversation, including reopened requests", async () => {
  const { result } = setup(
    [
      message(1, "INBOUND", "Preço?"),
      message(2, "OUTBOUND", "Pix!"),
      message(3, "OUTBOUND", "Olá?"),
      message(5, "INBOUND", "Orçamento"),
      message(7, "INBOUND", "Frete para cliente privado")
    ],
    [message(4, "OUTBOUND", null), message(14, "INBOUND", "Qual o valor?")]
  );
  expect(await result).toEqual({
    waiting: { oldestMinutes: 1, hourPlus: 0, dayPlus: 0, humanRequests: 0 },
    sample: 2, answered: 2, pending: 1, medianMinutes: 7, outboundCount: 3,
    questionPercent: 50, greetingPercent: 50, averageLength: 4,
    topics: [{ label: "Preço e orçamento", count: 2 }, { label: "Entrega", count: 1 }]
  });
});

it("ignores unsolicited outbound messages for response time and keeps elapsed nights", async () => {
  const { result } = setup(
    [message(1, "INBOUND", null), message(2, "OUTBOUND", null)],
    [message(0, "OUTBOUND", null), message(1500, "INBOUND", null)]
  );
  expect(await result).toMatchObject({
    answered: 1, pending: 1, medianMinutes: 1500, outboundCount: 2,
    questionPercent: null, greetingPercent: null, averageLength: null
  });
});

it("keeps the original wait across reminders and resets after a reply", async () => {
  const { result } = setup(
    [message(1,"INBOUND","Olá?"), message(1440,"INBOUND","Quero falar com uma atendente")],
    [message(60,"INBOUND",null)],
    [message(59,"INBOUND","privado"), message(61,"OUTBOUND","ok"), message(2000,"INBOUND","Atendimento humano")],
    [message(3,"OUTBOUND","ok"), message(70,"INBOUND","Atendente humano")]
  );
  const report = await result;
  expect(report.pending).toBe(3);
  expect(report.waiting).toEqual({ oldestMinutes:1440, hourPlus:2, dayPlus:1, humanRequests:1 });
  expect(JSON.stringify(report)).not.toContain("privado");
});
