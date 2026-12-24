"use client";
import type { BusinessSettings } from "../../../lib/settings";
import { ProfileForm } from "../../profile-fields";

export default function SettingsForm({ initial }: { initial: BusinessSettings | null }) {
  return <ProfileForm initial={initial} />;
}
