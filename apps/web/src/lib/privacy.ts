export type PrivacyAction = "export" | "delete";

export async function requestPrivacyAction(action: PrivacyAction, fetcher: typeof fetch = fetch): Promise<{ protocol?: string }> {
  const response = await fetcher(`/api/privacy/${action}`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ confirmed: true }) });
  if (!response.ok) throw new Error("privacy_action_failed");
  const body = await response.json().catch(() => ({})) as { protocol?: string };
  return body;
}
