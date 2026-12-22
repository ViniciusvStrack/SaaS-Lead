import { requireJobIdentity } from "../tenant-job-contract.js";

export interface SuggestionJob { organizationId: string; opportunityId: string }
export interface SuggestionGenerator { generate(input: SuggestionJob): Promise<{ content: string }> }
export class GenerateSuggestionProcessor {
  constructor(private readonly generator: SuggestionGenerator) {}
  async process(input: SuggestionJob) {
    requireJobIdentity(input);
    if (typeof input.opportunityId !== "string" || input.opportunityId.trim() !== input.opportunityId || input.opportunityId.length === 0) {
      throw new Error("Invalid opportunityId");
    }
    return this.generator.generate(input);
  }
}
