"use client";

import { useSearchParams } from "next/navigation";

import { parseQrCode } from "../qr/parse";
import { ReportWizard } from "./report-wizard";

/** The form, prefilled from a scanned label when the page was opened through /r/<code>. */
export function NewReport() {
  const qr = parseQrCode(useSearchParams().get("qr") ?? "") ?? undefined;
  return <ReportWizard initialQr={qr} />;
}
