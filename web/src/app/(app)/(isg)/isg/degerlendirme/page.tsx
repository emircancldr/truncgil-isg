import type { Metadata } from "next";

import { ComingSoon } from "@/components/coming-soon";

export const metadata: Metadata = { title: "Değerlendirme" };

export default function Page() {
  return <ComingSoon href="/isg/degerlendirme" />;
}
