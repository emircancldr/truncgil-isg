import type { Metadata } from "next";
import { useTranslations } from "next-intl";
import { Suspense } from "react";

import { AuthCard } from "@/components/auth-card";
import { KvkkForm } from "@/features/auth/components/kvkk-form";

export const metadata: Metadata = { title: "Aydınlatma metni" };

export default function KvkkPage() {
  const t = useTranslations("auth.kvkk");
  return (
    <AuthCard title={t("title")} subtitle={t("subtitle")}>
      <Suspense>
        <KvkkForm />
      </Suspense>
    </AuthCard>
  );
}
