import type { Metadata } from "next";

import { ComingSoon } from "@/components/coming-soon";

export const metadata: Metadata = { title: "QR etiketleri" };

export default function Page() {
  return <ComingSoon href="/yonetim/qr-etiketleri" />;
}
