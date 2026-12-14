import type { Metadata } from "next";

import { QrLabels } from "@/features/admin/qr/qr-labels";

export const metadata: Metadata = { title: "QR etiketleri" };

export default function QrLabelsPage() {
  return <QrLabels />;
}
