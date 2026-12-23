export function destination(value: unknown) {
  return value === "/onboarding" ? value : "/opportunities";
}
export const nextCookie = "vitracy_login_destination";
