import { ServiceUnavailableException } from "@nestjs/common";
import type { DatabaseClient } from "@saas-lead/database";
export interface PrivacyRequestView { id: string; organizationId: string; requestKey: string; subjectType: string; subjectId: string; action: string; status: string; legalHoldReason: string | null; requestedAt: Date; completedAt: Date | null; }
export interface PrivacyRequestInput { organizationId: string; requestKey: string; subjectType: string; subjectId: string; action: string; status: string; legalHoldReason?: string; }
export interface PrivacyStore { findRequest(org: string, key: string): Promise<PrivacyRequestView | null>; createRequest(input: PrivacyRequestInput): Promise<PrivacyRequestView>; findRequestForTenant(org: string, id: string): Promise<PrivacyRequestView | null>; completeDeletion(org: string, request: PrivacyRequestView): Promise<PrivacyRequestView>; exportRecords(org: string, subject: string): Promise<unknown[]>; }
export class PrismaPrivacyStore implements PrivacyStore {
  constructor(private readonly database: DatabaseClient) {}
  findRequest(org: string, key: string) { return this.database.privacyRequest.findUnique({ where: { organizationId_requestKey: { organizationId: org, requestKey: key } } }); }
  createRequest(input: PrivacyRequestInput) { return this.database.privacyRequest.create({ data: input }); }
  findRequestForTenant(org: string, id: string) { return this.database.privacyRequest.findFirst({ where: { organizationId: org, id } }); }

  async completeDeletion(_org: string, _request: PrivacyRequestView): Promise<PrivacyRequestView> {
    // Only a validated executor covering all subject data can attest completion.
    throw new ServiceUnavailableException("Privacy deletion executor is not configured; request remains queued");
  }

  async exportRecords(org: string, subject: string) {
    const contact = await this.database.contact.findFirst({
      where: { organizationId: org, id: subject },
      select: { id: true, displayName: true, externalContactId: true },
    });
    return contact ? [{ kind: "contact", data: contact }] : [];
  }
}
