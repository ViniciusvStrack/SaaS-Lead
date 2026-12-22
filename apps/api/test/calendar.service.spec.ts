import { describe, expect, it } from "vitest";
import { CalendarService, InMemoryCalendarRepository } from "../src/modules/calendar/calendar.service.js";

const event = (organizationId = "org-a", startDate = new Date("2026-12-21T10:00:00Z")) => ({ organizationId, title: "Aprovar envio: Lead quente", description: "Retornar ao lead", startDate, endDate: new Date(startDate.getTime() + 30 * 60_000), taskId: "task-1", assigneeId: "user-1" });
describe("CalendarService", () => {
  it("creates an event and preserves task assignment", async () => {
    const service = new CalendarService(new InMemoryCalendarRepository());
    await expect(service.create(event())).resolves.toMatchObject({ id: "calendar-1", taskId: "task-1", assigneeId: "user-1" });
  });
  it("lists only events from the organization and requested period", async () => {
    const service = new CalendarService(new InMemoryCalendarRepository());
    await service.create(event()); await service.create(event("org-b")); await service.create(event("org-a", new Date("2026-12-22T10:00:00Z")));
    const result = await service.list("org-a", new Date("2026-12-21T00:00:00Z"), new Date("2026-12-22T00:00:00Z"));
    expect(result).toHaveLength(1); expect(result[0]?.organizationId).toBe("org-a");
  });
  it("deletes only an event owned by the organization", async () => {
    const repository = new InMemoryCalendarRepository(); const service = new CalendarService(repository); const created = await service.create(event());
    await expect(service.delete("org-b", created.id)).rejects.toThrow("Calendar event not found");
    await service.delete("org-a", created.id); await expect(service.list("org-a", new Date("2026-12-21"), new Date("2026-12-22"))).resolves.toHaveLength(0);
  });
  it("rejects an event whose end precedes its start", async () => {
    const service = new CalendarService(new InMemoryCalendarRepository());
    await expect(service.create({ ...event(), endDate: new Date("2026-12-21T09:00:00Z") })).rejects.toThrow("end must be after start");
  });
  it("rejects invalid calendar ranges before querying the repository", async () => {
    const service = new CalendarService(new InMemoryCalendarRepository());
    await expect(service.list("org-a", new Date("invalid"), new Date("2026-12-22"))).rejects.toThrow("range must be valid");
    await expect(service.list("org-a", new Date("2026-12-22"), new Date("2026-12-21"))).rejects.toThrow("range must be valid");
  });
});
