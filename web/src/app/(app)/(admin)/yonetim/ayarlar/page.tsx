import type { Metadata } from "next";

import { Settings } from "@/features/admin/settings/settings";

export const metadata: Metadata = { title: "Sistem ayarları" };

export default function SettingsPage() {
  return <Settings />;
}
