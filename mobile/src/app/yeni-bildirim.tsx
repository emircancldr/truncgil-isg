import { router, useLocalSearchParams } from "expo-router";
import { useState } from "react";

import { ReportWizard } from "@/features/report/components/report-wizard";

const close = () => (router.canGoBack() ? router.back() : router.replace("/"));

export default function NewReportScreen() {
  // "QR ile bildir" opens the form on the camera: /yeni-bildirim?tara=1
  // A link with a label code fills the place without it: /yeni-bildirim?etiket=E-DMEP223456
  const { tara, etiket } = useLocalSearchParams<{ tara?: string; etiket?: string }>();
  // Another number is another form: fields, files and the Idempotency-Key start over.
  const [round, setRound] = useState(0);
  return (
    <ReportWizard
      key={round}
      startScanning={round === 0 && tara === "1"}
      labelCode={round === 0 ? etiket : undefined}
      onClose={close}
      onAnother={() => setRound(round + 1)}
    />
  );
}
