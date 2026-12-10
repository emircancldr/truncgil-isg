import type { Metadata } from "next";

import { ComingSoon } from "@/components/coming-soon";

export const metadata: Metadata = { title: "Tesis haritası" };

export default function Page() {
  return <ComingSoon href="/yonetim/tesis" />;
}
