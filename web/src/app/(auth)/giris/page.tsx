import type { Metadata } from "next";
import { useTranslations } from "next-intl";
import { Suspense } from "react";

import { AuthCard } from "@/components/auth-card";
import { LoginForm } from "@/features/auth/components/login-form";

export const metadata: Metadata = { title: "Giriş" };

export default function LoginPage() {
  const t = useTranslations("auth.login");
  return (
    <AuthCard title={t("title")} subtitle={t("subtitle")}>
      <Suspense>
        <LoginForm />
      </Suspense>
    </AuthCard>
  );
}
