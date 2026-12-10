import { Inject, Module, type OnModuleDestroy } from "@nestjs/common";
import { createDatabaseClient, type DatabaseClient } from "@saas-lead/database";
import { AuthModule } from "../auth/auth.module.js";
import { TasksController } from "./tasks.controller.js";
import { TasksService } from "./tasks.service.js";
import { PrismaTaskStore } from "./prisma-task.store.js";

@Module({
  imports: [AuthModule],
  controllers: [TasksController],
  providers: [
    { provide: "TASKS_DATABASE", useFactory: () => createDatabaseClient(process.env.DATABASE_URL ?? "") },
    { provide: PrismaTaskStore, useFactory: (database: DatabaseClient) => new PrismaTaskStore(database), inject: ["TASKS_DATABASE"] },
    TasksService,
  ],
  exports: [TasksService],
})
export class TasksModule implements OnModuleDestroy {
  constructor(@Inject("TASKS_DATABASE") private readonly database: DatabaseClient) {}
  async onModuleDestroy(): Promise<void> { await this.database.$disconnect(); }
}
