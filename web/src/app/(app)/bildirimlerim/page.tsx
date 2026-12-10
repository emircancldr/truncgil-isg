import type { Metadata } from "next";

import { MyReports } from "@/features/my-reports/my-reports";

export const metadata: Metadata = { title: "Bildirimlerim" };

export default function MyReportsPage() {
  return <MyReports />;
}
