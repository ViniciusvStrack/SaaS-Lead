import { loadReturns } from "../../../lib/returns";
import { cookies } from "next/headers";
import { loadOpportunities } from "../../../lib/opportunities";
import { OpportunitiesView } from "./view";

export const dynamic = "force-dynamic";

export default async function OpportunitiesPage({searchParams}:{searchParams:Promise<{after?:string}>}) {
  const {after}=await searchParams;
  const token = (await cookies()).get("saas_lead_session")?.value;
  const [result,agenda] = await Promise.all([loadOpportunities(token, process.env.API_BASE_URL,fetch,after),loadReturns(token)]);
  return <OpportunitiesView result={result} agenda={agenda} />;
}
