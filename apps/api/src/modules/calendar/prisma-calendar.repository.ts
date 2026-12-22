import type { DatabaseClient } from "@saas-lead/database";
import type { CalendarEvent, CalendarEventInput, CalendarRepository } from "./calendar.service.js";

export class PrismaCalendarRepository implements CalendarRepository {
  constructor(private readonly database: DatabaseClient) {}
  async create(event: CalendarEventInput) { return this.toEvent(await this.database.calendarEvent.create({ data: event })); }
  async list(organizationId: string, from: Date, to: Date) { const rows = await this.database.calendarEvent.findMany({ where: { organizationId, startDate: { gte: from, lt: to } }, orderBy: { startDate: "asc" } }); return rows.map((row) => this.toEvent(row)); }
  async find(organizationId: string, id: string) { const row = await this.database.calendarEvent.findFirst({ where: { organizationId, id } }); return row ? this.toEvent(row) : undefined; }
  async delete(organizationId: string, id: string) { await this.database.calendarEvent.deleteMany({ where: { organizationId, id } }); }
  private toEvent(row: { id: string; organizationId: string; taskId: string | null; title: string; description: string | null; startDate: Date; endDate: Date; assigneeId: string | null; location: string | null; meetingLink: string | null }): CalendarEvent { return { id: row.id, organizationId: row.organizationId, title: row.title, startDate: row.startDate, endDate: row.endDate, ...(row.taskId ? { taskId: row.taskId } : {}), ...(row.description ? { description: row.description } : {}), ...(row.assigneeId ? { assigneeId: row.assigneeId } : {}), ...(row.location ? { location: row.location } : {}), ...(row.meetingLink ? { meetingLink: row.meetingLink } : {}) }; }
}
