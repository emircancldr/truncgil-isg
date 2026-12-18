import { router, useLocalSearchParams } from "expo-router";
import { useState } from "react";

import { ReportWizard } from "@/features/report/components/report-wizard";

const close = () => (router.canGoBack() ? router.back() : router.replace("/"));

export default function NewReportScreen() {
  // "QR ile bildir" opens the form on the camera: /yeni-bildirim?tara=1
  const { tara } = useLocalSearchParams<{ tara?: string }>();
  // Another number is another form: fields, files and the Idempotency-Key start over.
  const [round, setRound] = useState(0);
  return (
    <ReportWizard
      key={round}
      startScanning={round === 0 && tara === "1"}
      onClose={close}
      onAnother={() => setRound(round + 1)}
    />
  );
}
