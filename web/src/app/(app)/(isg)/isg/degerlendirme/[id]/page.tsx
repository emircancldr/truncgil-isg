import type { Metadata } from "next";
import { Suspense } from "react";

import { ReportReview } from "@/features/isg/review/report-review";

export const metadata: Metadata = { title: "Bildirim inceleme" };

export default function ReportReviewPage({ params }: PageProps<"/isg/degerlendirme/[id]">) {
  return (
    <Suspense>
      <ReportReview params={params} />
    </Suspense>
  );
}
