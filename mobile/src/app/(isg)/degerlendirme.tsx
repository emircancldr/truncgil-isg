import { router } from "expo-router";

import { ReviewQueue } from "@/features/isg/review-queue";

const open = (id: string) => router.navigate({ pathname: "/inceleme/[id]", params: { id } });

export default function ReviewScreen() {
  return <ReviewQueue onOpen={open} />;
}
