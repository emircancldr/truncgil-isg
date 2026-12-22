import { router, useLocalSearchParams } from "expo-router";

import { ReportReview } from "@/features/isg/report-review";

const back = () => (router.canGoBack() ? router.back() : router.replace("/"));

export default function ReviewReportScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  return <ReportReview id={id} onBack={back} />;
}
