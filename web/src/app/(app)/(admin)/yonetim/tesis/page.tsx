import type { Metadata } from "next";

import { SiteScreen } from "@/features/admin/site/site-screen";

export const metadata: Metadata = { title: "Tesis haritası" };

export default function SitePage() {
  return <SiteScreen />;
}
