import { Injectable } from "@nestjs/common";
import type { DatabaseClient } from "@saas-lead/database";
import type { TenantContext } from "@saas-lead/database";

export interface CalendarEvent {
  id: string;
  organizationId: string;
  taskId?: string;
  title: string;
  description?: string;
  startDate: Date;
  endDate: Date;
  assigneeId?: string;
  location?: string;
  meetingLink?: string;
}

export interface CalendarEventInput {
  organizationId: string;
  taskId?: string;
  title: string;
  description?: string;
  startDate: Date;
  endDate: Date;
  assigneeId?: string;
  location?: string;
}

export class CalendarService {
  constructor(private readonly database: DatabaseClient) {}

  async createEvent(input: CalendarEventInput): Promise<CalendarEvent> {
    const event = await this.database.calendarEvent.create({
      data: {
        organizationId: input.organizationId,
        ...(input.taskId ? { taskId: input.taskId } : {}),
        title: input.title,
        ...(input.description ? { description: input.description } : {}),
        startDate: input.startDate,
        endDate: input.endDate,
        ...(input.assigneeId ? { assigneeId: input.assigneeId } : {}),
        ...(input.location ? { location: input.location } : {}),
      },
    });

    return {
      id: event.id,
      organizationId: event.organizationId,
      ...(event.taskId ? { taskId: event.taskId } : {}),
      title: event.title,
      ...(event.description ? { description: event.description } : {}),
      startDate: event.startDate,
      endDate: event.endDate,
      ...(event.assigneeId ? { assigneeId: event.assigneeId } : {}),
      ...(event.location ? { location: event.location } : {}),
    };
  }

  async listByOrganization(organizationId: string, startDate?: Date, endDate?: Date): Promise<CalendarEvent[]> {
    const events = await this.database.calendarEvent.findMany({
      where: {
        organizationId,
        ...(startDate ? { startDate: { gte: startDate } } : {}),
        ...(endDate ? { endDate: { lte: endDate } } : {}),
      },
      orderBy: { startDate: "asc" },
    });

    return events.map((event) => ({
      id: event.id,
      organizationId: event.organizationId,
      ...(event.taskId ? { taskId: event.taskId } : {}),
      title: event.title,
      ...(event.description ? { description: event.description } : {}),
      startDate: event.startDate,
      endDate: event.endDate,
      ...(event.assigneeId ? { assigneeId: event.assigneeId } : {}),
      ...(event.location ? { location: event.location } : {}),
    }));
  }

  async deleteEvent(id: string, organizationId: string): Promise<void> {
    await this.database.calendarEvent.delete({
      where: { id, organizationId },
    });
  }
}
