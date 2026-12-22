export type PolicyReason = "OPTED_OUT" | "CONSENT_REQUIRED" | "APPROVED_TEMPLATE_REQUIRED" | "COOLDOWN_ACTIVE" | "ACCOUNT_INACTIVE" | "INSUFFICIENT_PERMISSION" | "CONTENT_CHANGED" | "CONTEXT_UNKNOWN";
export type PriorityLevel = "LOW" | "MEDIUM" | "HIGH" | "CRITICAL";
export interface PolicyInput { consentStatus:"GRANTED"|"REVOKED"|"UNKNOWN"|undefined;optedOut:boolean|undefined;withinCustomerCareWindow:boolean|undefined;templateStatus:"APPROVED"|"PENDING"|"REJECTED"|undefined;cooldownSatisfied:boolean|undefined;accountActive:boolean|undefined;actorCanApprove:boolean|undefined;contentHash:string;approvedContentHash:string }
export interface PolicyDecision { decision:"APPROVED"|"BLOCKED";reasons:PolicyReason[];policyVersion:"outbound-policy.v1";score:number;level:PriorityLevel }
export class PolicyEngine {
  evaluate(input:PolicyInput):PolicyDecision {
    const reasons:PolicyReason[]=[];
    if ([input.optedOut,input.withinCustomerCareWindow,input.cooldownSatisfied,input.accountActive,input.actorCanApprove].some((value)=>value===undefined)||input.consentStatus===undefined) reasons.push("CONTEXT_UNKNOWN");
    if(input.optedOut) reasons.push("OPTED_OUT");
    if(input.consentStatus!=="GRANTED") reasons.push("CONSENT_REQUIRED");
    if(input.withinCustomerCareWindow===false&&input.templateStatus!=="APPROVED") reasons.push("APPROVED_TEMPLATE_REQUIRED");
    if(input.cooldownSatisfied===false) reasons.push("COOLDOWN_ACTIVE");
    if(input.accountActive===false) reasons.push("ACCOUNT_INACTIVE");
    if(input.actorCanApprove===false) reasons.push("INSUFFICIENT_PERMISSION");
    if(input.contentHash!==input.approvedContentHash) reasons.push("CONTENT_CHANGED");
    let score = 0;
    if (input.consentStatus === "GRANTED") score += 15; else score -= 15;
    if (input.templateStatus === "APPROVED") score += 15;
    if (input.cooldownSatisfied === true) score += 10; else if (input.cooldownSatisfied === false) score -= 20;
    if (input.accountActive === true) score += 10; else if (input.accountActive === false) score -= 25;
    if (input.actorCanApprove === true) score += 10; else if (input.actorCanApprove === false) score -= 30;
    if (input.contentHash === input.approvedContentHash) score += 10; else score -= 20;
    if (input.withinCustomerCareWindow === true) score += 10;
    if (input.optedOut === false) score += 5; else if (input.optedOut === true) score -= 30;
    score = Math.max(0, Math.min(100, score));
    const level: PriorityLevel = score >= 80 ? "CRITICAL" : score >= 60 ? "HIGH" : score >= 40 ? "MEDIUM" : "LOW";
    return {decision:reasons.length===0&&score>=50?"APPROVED":"BLOCKED",reasons,policyVersion:"outbound-policy.v1",score,level};
  }
}
