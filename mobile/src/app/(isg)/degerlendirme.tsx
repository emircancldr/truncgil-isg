import { router } from "expo-router";

import { WorkQueue } from "@/features/isg/work-queue";

const review = (id: string) => router.navigate({ pathname: "/inceleme/[id]", params: { id } });
const verify = (id: string) => router.navigate({ pathname: "/dogrulama/[id]", params: { id } });

export default function ReviewScreen() {
  return <WorkQueue onReview={review} onVerify={verify} />;
}
