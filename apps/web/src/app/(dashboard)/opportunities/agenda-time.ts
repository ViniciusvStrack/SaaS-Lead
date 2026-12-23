const timeZone = "America/Sao_Paulo";
const day = new Intl.DateTimeFormat("pt-BR", { timeZone });
const timestamp = new Intl.DateTimeFormat("pt-BR", {
  timeZone, dateStyle: "short", timeStyle: "short",
});

export function formatReturn(dueAt: string) {
  return timestamp.format(Date.parse(dueAt));
}

export function classifyReturn(dueAt: string, now: number) {
  const due = Date.parse(dueAt);
  if (due < now) return "Atrasados";
  return day.format(due) === day.format(now) ? "Hoje" : "Futuros";
}
