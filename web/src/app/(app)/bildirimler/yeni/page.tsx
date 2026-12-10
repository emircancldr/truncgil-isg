import type { Metadata } from "next";
import { Suspense } from "react";

import { NewReport } from "@/features/report/components/new-report";

export const metadata: Metadata = { title: "Yeni bildirim" };

export default function NewReportPage() {
  return (
    <Suspense>
      <NewReport />
    </Suspense>
  );
}
