import { cookies } from "next/headers";
import "./billing.css";
import { loadCurrentSubscription, loadUsage } from "../../../lib/billing";
import { BillingView } from "./view";

export const dynamic = "force-dynamic";

export default async function BillingPage() {
  const token = (await cookies()).get("saas_lead_session")?.value;
  const result = await loadCurrentSubscription(token, process.env.API_BASE_URL);
  const usage = result.status === "ready" && result.subscription ? await loadUsage(token, process.env.API_BASE_URL) : null;
  return <BillingView result={result} usage={usage} />;
}
