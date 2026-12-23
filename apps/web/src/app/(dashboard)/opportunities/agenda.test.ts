import { expect, it } from "vitest";
import { classifyReturn } from "./agenda-time";

it("separa atrasos e usa a meia-noite de Brasília mesmo após a virada UTC", () => {
  const now = Date.parse("2026-12-31T23:30:00Z");
  expect(classifyReturn("2026-12-31T23:29:59Z", now)).toBe("Atrasados");
  expect(classifyReturn("2026-12-31T23:30:00Z", now)).toBe("Hoje");
  expect(classifyReturn("2027-01-01T02:59:59Z", now)).toBe("Hoje");
  expect(classifyReturn("2027-01-01T03:00:00Z", now)).toBe("Futuros");
});
