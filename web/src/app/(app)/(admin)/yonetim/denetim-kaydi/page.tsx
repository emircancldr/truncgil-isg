import type { Metadata } from "next";
import { Suspense } from "react";

import { AuditLog } from "@/features/admin/audit/audit-log";

export const metadata: Metadata = { title: "Denetim kaydı" };

export default function AuditLogPage() {
  return (
    <Suspense>
      <AuditLog />
    </Suspense>
  );
}
