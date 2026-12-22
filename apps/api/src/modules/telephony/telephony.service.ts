import { NotFoundException } from "@nestjs/common";

export interface SendMessageInput { phoneNumberId: string; to: string; content: string; idempotencyKey: string; }
export interface SendMessageResult { messageId: string; status: "SENT" | "FAILED"; error?: string; }
export interface CallRecord { id: string; organizationId: string; phoneNumber: string; direction: "INBOUND" | "OUTBOUND"; status: "RINGING" | "ANSWERED" | "COMPLETED" | "FAILED" | "BUSY" | "ON_HOLD" | "TRANSFERRING"; duration?: number; transcription?: string; externalCallId?: string; occurredAt: Date; }
export type CallRecordInput = Omit<CallRecord, "id">;
export interface TelephonyProvider { sendMessage(input: SendMessageInput): Promise<SendMessageResult>; }
export interface CallRepository { create(input: CallRecordInput): Promise<CallRecord>; list(organizationId: string): Promise<CallRecord[]>; find(organizationId: string, id: string): Promise<CallRecord | undefined>; updateStatus(organizationId: string, id: string, status: CallRecord["status"]): Promise<CallRecord>; }

export class TelephonyService {
  constructor(private readonly provider: TelephonyProvider, private readonly calls: CallRepository) {}
  sendMessage(input: SendMessageInput) { return this.provider.sendMessage(input); }
  async createCallRecord(input: CallRecordInput) { if (!input.phoneNumber.trim()) throw new Error("phoneNumber is required"); if (!input.organizationId.trim()) throw new Error("organizationId is required"); if (!["INBOUND", "OUTBOUND"].includes(input.direction)) throw new Error("direction must be INBOUND or OUTBOUND"); return this.calls.create(input); }
  getCallRecords(organizationId: string) { return this.calls.list(organizationId); }
  async command(organizationId: string, id: string, command: CallCommandInput): Promise<CallCommandResult> {
    const current = await this.calls.find(organizationId, id); if (!current) throw new NotFoundException("Call not found");
    const next = commandStatus(command, current.status); const updated = next === current.status ? current : await this.calls.updateStatus(organizationId, id, next);
    return { callId: id, command: command.command, success: true, previousStatus: current.status, newStatus: updated.status };
  }
}
export type CallCommand = "HOLD" | "UNHOLD" | "MUTE" | "UNMUTE" | "TRANSFER" | "HANGUP" | "NOTES";
export interface CallCommandInput { callId: string; command: CallCommand; notes?: string; transferTo?: string; }
export interface CallCommandResult { callId: string; command: string; success: boolean; newStatus: string; previousStatus: string; }
function commandStatus(command: CallCommandInput, current: CallRecord["status"]): CallRecord["status"] { if (command.command === "HOLD") return "ON_HOLD"; if (command.command === "UNHOLD") return "ANSWERED"; if (command.command === "TRANSFER") { if (!command.transferTo) throw new Error("transferTo is required"); return "TRANSFERRING"; } if (command.command === "HANGUP") return "COMPLETED"; if (["MUTE", "UNMUTE", "NOTES"].includes(command.command)) return current; throw new Error("Unsupported call command"); }

export class InMemoryCallRepository implements CallRepository {
  private readonly records = new Map<string, CallRecord>();
  async create(input: CallRecordInput) { const record = { ...input, id: `call-${this.records.size + 1}` }; this.records.set(record.id, record); return record; }
  async list(organizationId: string) { return [...this.records.values()].filter((record) => record.organizationId === organizationId).sort((a, b) => b.occurredAt.getTime() - a.occurredAt.getTime()); }
  async find(organizationId: string, id: string) { const record = this.records.get(id); return record?.organizationId === organizationId ? record : undefined; }
  async updateStatus(organizationId: string, id: string, status: CallRecord["status"]) { const record = await this.find(organizationId, id); if (!record) throw new NotFoundException("Call not found"); const updated = { ...record, status }; this.records.set(id, updated); return updated; }
}
