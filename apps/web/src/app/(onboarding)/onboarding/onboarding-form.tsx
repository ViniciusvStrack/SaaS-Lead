"use client";
import { ProfileForm } from "../../profile-fields";

export default function OnboardingForm({ planCode }: { planCode: string | undefined }) {
  return <ProfileForm onboarding planCode={planCode} />;
}
