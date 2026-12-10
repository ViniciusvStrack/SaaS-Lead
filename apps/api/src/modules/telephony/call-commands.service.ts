import { Injectable, NotFoundException } from "@nestjs/common";
import type { DatabaseClient } from "@saas-lead/database";

export interface CallCommandInput {
  callId: string;
  command: "HOLD" | "UNHOLD" | "MUTE" | "UNMUTE" | "TRANSFER" | "HANGUP" | "NOTES";
  notes?: string;
  transferTo?: string;
}

export interface CallCommandResult {
  callId: string;
  command: string;
  success: boolean;
  newStatus: string;
  previousStatus: string;
}

export class CallCommandsService {
  constructor(private readonly database: DatabaseClient) {}

  async executeCommand(input: CallCommandInput): Promise<CallCommandResult> {
    const call = await this.database.callRecord.findFirst({
      where: { id: input.callId },
    });

    if (!call) {
      throw new NotFoundException("Call not found");
    }

    const previousStatus = call.status;
    let newStatus: string;

    switch (input.command) {
      case "HOLD":
        newStatus = "ON_HOLD";
        break;
      case "UNHOLD":
        newStatus = "ANSWERED";
        break;
      case "MUTE":
        newStatus = call.status; // Mute doesn't change status
        break;
      case "UNMUTE":
        newStatus = call.status; // Unmute doesn't change status
        break;
      case "TRANSFER":
        newStatus = "TRANSFERRING";
        break;
      case "HANGUP":
        newStatus = "COMPLETED";
        break;
      default:
        throw new Error(`Unknown command: ${input.command}`);
    }

    const updatedCall = await this.database.callRecord.update({
      where: { id: input.callId },
      data: {
        status: newStatus,
        ...(input.notes ? { transcription: input.notes } : {}),
      },
    });

    return {
      callId: updatedCall.id,
      command: input.command,
      success: true,
      newStatus: updatedCall.status,
      previousStatus,
    };
  }

  async getCallStatus(callId: string): Promise<{ callId: string; status: string }> {
    const call = await this.database.callRecord.findFirst({
      where: { id: callId },
    });

    if (!call) {
      throw new NotFoundException("Call not found");
    }

    return { callId: call.id, status: call.status };
  }
}
