import type { Metadata } from "next";

import { ComingSoon } from "@/components/coming-soon";

export const metadata: Metadata = { title: "Yeni bildirim" };

export default function Page() {
  return <ComingSoon href="/bildirimler/yeni" />;
}
