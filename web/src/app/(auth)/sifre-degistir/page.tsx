import type { Metadata } from "next";
import { useTranslations } from "next-intl";
import { Suspense } from "react";

import { AuthCard } from "@/components/auth-card";
import { PasswordForm } from "@/features/auth/components/password-form";
import { PasswordSubtitle } from "@/features/auth/components/password-subtitle";

export const metadata: Metadata = { title: "Şifre değiştir" };

export default function PasswordPage() {
  const t = useTranslations("auth.password");
  return (
    <AuthCard title={t("title")}>
      <Suspense>
        <PasswordSubtitle />
        <PasswordForm />
      </Suspense>
    </AuthCard>
  );
}
