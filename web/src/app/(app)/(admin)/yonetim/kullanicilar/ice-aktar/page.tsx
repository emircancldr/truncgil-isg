import type { Metadata } from "next";

import { ImportWizard } from "@/features/admin/users/import/import-wizard";

export const metadata: Metadata = { title: "Çalışanları içe aktar" };

export default function ImportEmployeesPage() {
  return <ImportWizard />;
}
