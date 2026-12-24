import type { BusinessSettings } from "../../../../lib/settings";
import { readProfile } from "../../../../lib/service-profile";
import { loadReturns } from "../../../../lib/returns";
import { cookies } from "next/headers";
import { loadOpportunity } from "../../../../lib/opportunities";
import "./detail.css";
import { OpportunityDetailView } from "./view";

export const dynamic = "force-dynamic";

export default async function OpportunityDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const token = (await cookies()).get("saas_lead_session")?.value;
  const [result,agenda,profile] = await Promise.all([loadOpportunity(id, token, process.env.API_BASE_URL), loadReturns(token,id),readProfile<BusinessSettings>(token,"settings")]);
  return <OpportunityDetailView result={result} agenda={agenda} profile={profile} />;
}
