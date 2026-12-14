import type { Metadata } from "next";
import { Suspense } from "react";

import { Organization } from "@/features/admin/organization/organization";

export const metadata: Metadata = { title: "Birim ve kategoriler" };

export default function OrganizationPage() {
  return (
    <Suspense>
      <Organization />
    </Suspense>
  );
}
