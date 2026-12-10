import { Injectable } from "@nestjs/common";
import type { DatabaseClient } from "@saas-lead/database";
import type { TenantContext } from "@saas-lead/database";
import { MetaCloudProvider } from "../whatsapp/meta-cloud-provider.js";

export interface SendMessageInput {
  phoneNumberId: string;
  to: string;
  content: string;
  idempotencyKey: string;
}

export interface SendMessageResult {
  messageId: string;
  status: "SENT" | "FAILED";
  error?: string;
}

export interface CallRecord {
  id: string;
  organizationId: string;
  phoneNumber: string;
  direction: "INBOUND" | "OUTBOUND";
  status: "RINGING" | "ANSWERED" | "COMPLETED" | "FAILED" | "BUSY";
  duration?: number;
  transcription?: string;
  createdAt: Date;
}

@Injectable()
export class TelephonyService {
  constructor(
    private readonly database: DatabaseClient,
    private readonly provider: MetaCloudProvider,
  ) {}

  async sendMessage(input: SendMessageInput): Promise<SendMessageResult> {
    try {
      const result = await this.provider.send(input);
      return { messageId: result.messageId, status: "SENT" };
    } catch (error) {
      return { messageId: "", status: "FAILED", error: error.message };
    }
  }

  async createCallRecord(input: {
    organizationId: string;
    phoneNumber: string;
    direction: "INBOUND" | "OUTBOUND";
    status: "RINGING" | "ANSWERED" | "COMPLETED" | "FAILED" | "BUSY";
    duration?: number;
    transcription?: string;
  }) {
    return this.database.callRecord.create({
      data: {
        organizationId: input.organizationId,
        phoneNumber: input.phoneNumber,
        direction: input.direction,
        status: input.status,
        ...(input.duration ? { duration: input.duration } : {}),
        ...(input.transcription ? { transcription: input.transcription } : {}),
      },
    });
  }

  async getCallRecords(organizationId: string, limit: number = 50) {
    return this.database.callRecord.findMany({
      where: { organizationId },
      orderBy: { createdAt: "desc" },
      take: limit,
    });
  }
}
