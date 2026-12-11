import type { Metadata } from "next";
import { Suspense } from "react";

import { ReviewQueue } from "@/features/isg/queue/review-queue";

export const metadata: Metadata = { title: "Değerlendirme" };

export default function ReviewQueuePage() {
  return (
    <Suspense>
      <ReviewQueue />
    </Suspense>
  );
}
