import { router } from "expo-router";
import { useState } from "react";

import { ReportWizard } from "@/features/report/components/report-wizard";

const close = () => (router.canGoBack() ? router.back() : router.replace("/"));

export default function NewReportScreen() {
  // Another number is another form: fields, files and the Idempotency-Key start over.
  const [round, setRound] = useState(0);
  return <ReportWizard key={round} onClose={close} onAnother={() => setRound(round + 1)} />;
}
