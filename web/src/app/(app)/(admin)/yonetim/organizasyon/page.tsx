import type { Metadata } from "next";

import { ComingSoon } from "@/components/coming-soon";

export const metadata: Metadata = { title: "Birim ve kategoriler" };

export default function Page() {
  return <ComingSoon href="/yonetim/organizasyon" />;
}
