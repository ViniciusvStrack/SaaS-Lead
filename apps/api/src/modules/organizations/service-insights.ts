import type { DatabaseClient } from "@saas-lead/database";

const demands = [
  ["Preço e orçamento", /\b(precos?|valor|valores|orcamentos?|quanto custa|descontos?|cotacao)\b/],
  ["Agendamento", /\b(agenda|agendar|agendamento|marcar|horarios?|consulta)\b/],
  ["Disponibilidade", /\b(disponivel|disponiveis|disponibilidade|estoque|tem vaga)\b/],
  ["Entrega", /\b(entrega|frete|prazo|envio|retirada)\b/],
  ["Pagamento", /\b(pagamento|pagar|pix|cartao|boleto|parcelas?|parcelar)\b/],
  ["Suporte", /\b(suporte|ajuda|problema|defeito|troca|garantia)\b/]
] as const;

function median(values: number[]) {
  if (!values.length) return null;
  values.sort((a, b) => a - b);
  const middle = Math.floor(values.length / 2);
  return values.length % 2 ? values[middle]! : (values[middle - 1]! + values[middle]!) / 2;
}

export async function serviceInsights(db: DatabaseClient, organizationId: string, now = new Date()) {
  const occurredAt = { gte: new Date(now.getTime() - 30 * 86_400_000), lte: now };
  const where = { organizationId, occurredAt };
  const conversations = await db.conversation.findMany({
    where: { organizationId, status: "OPEN", messages: { some: where } },
    orderBy: [{ lastMessageAt: { sort: "desc", nulls: "last" } }, { id: "desc" }],
    take: 100,
    select: {
      messages: {
        where,
        orderBy: [{ occurredAt: "desc" }, { createdAt: "desc" }, { id: "desc" }],
        take: 50,
        select: { direction: true, occurredAt: true, body: true }
      }
    }
  });

  const minutes: number[] = [];
  const counts = new Map<string, number>();
  let pending = 0;
  const waiting = { oldestMinutes: 0, hourPlus: 0, dayPlus: 0, humanRequests: 0 };
  let outboundCount = 0;
  let texts = 0;
  let questions = 0;
  let greetings = 0;
  let length = 0;

  for (const { messages } of conversations) {
    if (messages[0]?.direction === "INBOUND") {
      pending++;
      let start = messages[0].occurredAt;
      let human = false;
      for (const item of messages) {
        if (item.direction !== "INBOUND") break;
        start = item.occurredAt;
        const text = item.body?.toLowerCase().normalize("NFD").replace(/\p{M}/gu, "") ?? "";
        if (/\b(falar com (?:um |uma |o |a )?(?:atendente|humano|pessoa)|atendimento humano|atendente humano)\b/.test(text)) human = true;
      }
      const age = Math.floor((now.getTime() - start.getTime()) / 60_000);
      waiting.oldestMinutes = Math.max(waiting.oldestMinutes, age);
      if (age >= 60) waiting.hourPlus++;
      if (age >= 1440) waiting.dayPlus++;
      if (human) waiting.humanRequests++;
    }
    const matched = new Set<string>();
    let firstInbound: number | undefined;
    let answered = false;
    for (const message of [...messages].reverse()) {
      const body = message.body?.trim() ?? "";
      const normalized = body.toLowerCase().normalize("NFD").replace(/\p{M}/gu, "");
      if (message.direction === "INBOUND") {
        firstInbound ??= message.occurredAt.getTime();
        for (const [label, pattern] of demands) {
          if (pattern.test(normalized)) matched.add(label);
        }
      } else if (message.direction === "OUTBOUND") {
        outboundCount++;
        if (!answered && firstInbound !== undefined) {
          minutes.push((message.occurredAt.getTime() - firstInbound) / 60_000);
          answered = true;
        }
        if (!body) continue;
        texts++;
        length += Array.from(body).length;
        if (body.includes("?")) questions++;
        if (/^(oi|ola|bom dia|boa tarde|boa noite|opa)\b/.test(normalized)) greetings++;
      }
    }
    for (const label of matched) counts.set(label, (counts.get(label) ?? 0) + 1);
  }

  return {
    sample: conversations.length,
    answered: minutes.length,
    pending,
    waiting,
    medianMinutes: median(minutes),
    outboundCount,
    questionPercent: texts ? Math.round(100 * questions / texts) : null,
    greetingPercent: texts ? Math.round(100 * greetings / texts) : null,
    averageLength: texts ? Math.round(length / texts) : null,
    topics: Array.from(counts, ([label, count]) => ({ label, count }))
      .sort((a, b) => b.count - a.count || a.label.localeCompare(b.label, "pt-BR"))
  };
}
