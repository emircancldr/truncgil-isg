import type { Metadata } from "next";
import { Suspense } from "react";

import { ReportDetail } from "@/features/my-reports/report-detail";

export const metadata: Metadata = { title: "Bildirim" };

export default function ReportPage({ params }: PageProps<"/bildirimlerim/[id]">) {
  return (
    <Suspense>
      <ReportDetail params={params} />
    </Suspense>
  );
}
