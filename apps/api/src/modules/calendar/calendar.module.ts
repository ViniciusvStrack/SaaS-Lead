import { Module, type OnModuleDestroy } from "@nestjs/common";
import { createDatabaseClient, type DatabaseClient } from "@saas-lead/database";
import { AuthModule } from "../auth/auth.module.js";
import { CalendarService } from "./calendar.service.js";
import { CalendarController } from "./calendar.controller.js";

@Module({
  imports: [AuthModule],
  controllers: [CalendarController],
  providers: [
    { provide: "CALENDAR_DATABASE", useFactory: () => createDatabaseClient(process.env.DATABASE_URL ?? "") },
    { provide: CalendarService, useFactory: (database: DatabaseClient) => new CalendarService(database), inject: ["CALENDAR_DATABASE"] },
  ],
  exports: [CalendarService],
})
export class CalendarModule implements OnModuleDestroy {
  constructor(@Inject("CALENDAR_DATABASE") private readonly database: DatabaseClient) {}
  async onModuleDestroy(): Promise<void> { await this.database.$disconnect(); }
}

import { Inject } from "@nestjs/common";
