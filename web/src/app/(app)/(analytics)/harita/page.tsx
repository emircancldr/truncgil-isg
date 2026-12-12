import type { Metadata } from "next";

import { WorkOrderMap } from "@/features/analytics/map/work-order-map";

export const metadata: Metadata = { title: "Harita" };

export default function MapPage() {
  return <WorkOrderMap />;
}
