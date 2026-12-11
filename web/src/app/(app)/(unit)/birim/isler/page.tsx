import type { Metadata } from "next";

import { UnitWork } from "@/features/unit/unit-work";

export const metadata: Metadata = { title: "Birim işleri" };

export default function UnitWorkPage() {
  return <UnitWork />;
}
