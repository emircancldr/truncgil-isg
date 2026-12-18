import { router, useLocalSearchParams } from "expo-router";

import { ReportDetail } from "@/features/my-reports/report-detail";

const back = () => (router.canGoBack() ? router.back() : router.replace("/"));

export default function ReportScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  return <ReportDetail id={id} onBack={back} />;
}
