import type { Metadata } from "next";

import { ComingSoon } from "@/components/coming-soon";

export const metadata: Metadata = { title: "Birim işleri" };

export default function Page() {
  return <ComingSoon href="/birim/isler" />;
}
