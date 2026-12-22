import { NotFoundException } from "@nestjs/common";

export interface CalendarEvent { id: string; organizationId: string; taskId?: string; title: string; description?: string; startDate: Date; endDate: Date; assigneeId?: string; location?: string; meetingLink?: string; }
export type CalendarEventInput = Omit<CalendarEvent, "id">;
export interface CalendarRepository { create(event: CalendarEventInput): Promise<CalendarEvent>; list(organizationId: string, from: Date, to: Date): Promise<CalendarEvent[]>; find(organizationId: string, id: string): Promise<CalendarEvent | undefined>; delete(organizationId: string, id: string): Promise<void>; }

export class CalendarService {
  constructor(private readonly repository: CalendarRepository) {}
  async create(input: CalendarEventInput): Promise<CalendarEvent> {
    if (Number.isNaN(input.startDate.getTime()) || Number.isNaN(input.endDate.getTime())) throw new Error("Calendar event dates must be valid");
    if (input.endDate <= input.startDate) throw new Error("Calendar event end must be after start");
    return this.repository.create(input);
  }
  async list(organizationId: string, from: Date, to: Date) { if (Number.isNaN(from.getTime()) || Number.isNaN(to.getTime()) || to <= from) throw new Error("Calendar range must be valid"); return this.repository.list(organizationId, from, to); }
  async delete(organizationId: string, id: string): Promise<void> {
    if (!(await this.repository.find(organizationId, id))) throw new NotFoundException("Calendar event not found");
    await this.repository.delete(organizationId, id);
  }
}

export class InMemoryCalendarRepository implements CalendarRepository {
  private readonly events = new Map<string, CalendarEvent>();
  async create(input: CalendarEventInput) { const event = { ...input, id: `calendar-${this.events.size + 1}` }; this.events.set(event.id, event); return event; }
  async list(organizationId: string, from: Date, to: Date) { return [...this.events.values()].filter((event) => event.organizationId === organizationId && event.startDate >= from && event.startDate < to).sort((a, b) => a.startDate.getTime() - b.startDate.getTime()); }
  async find(organizationId: string, id: string) { const event = this.events.get(id); return event?.organizationId === organizationId ? event : undefined; }
  async delete(organizationId: string, id: string) { const event = await this.find(organizationId, id); if (event) this.events.delete(id); }
}
