"use client";

import { Field, FieldLabel } from "@ui-sdk/react/field";
import { ArrowRight, Eye, EyeOff, IdCard, LockKeyhole } from "lucide-react";
import { useTranslations } from "next-intl";
import { useSearchParams } from "next/navigation";
import { useState, type FormEvent } from "react";

import { GlassButton } from "@/components/liquid-glass";
import { GlassInput } from "@/components/liquid-glass/glass-input";

import { FormAlert } from "./form-alert";
import { useAuthRequest } from "./use-auth-request";

export function LoginForm() {
  const t = useTranslations("auth.login");
  const next = useSearchParams().get("next") ?? undefined;
  const { submit, pending, error } = useAuthRequest("/api/auth/login");
  const [showPassword, setShowPassword] = useState(false);

  function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    void submit({ login: form.get("login"), password: form.get("password"), next });
  }

  return (
    <form onSubmit={onSubmit} className="flex flex-col gap-5" noValidate={false}>
      <Field name="login" className="flex flex-col gap-2">
        <FieldLabel className="text-sm font-medium">{t("login")}</FieldLabel>
        <GlassInput
          size="lg"
          className="w-full"
          name="login"
          required
          autoComplete="username"
          autoCapitalize="none"
          spellCheck={false}
          placeholder={t("loginPlaceholder")}
          start={<IdCard aria-hidden />}
          clearable={false}
        />
      </Field>
      <Field name="password" className="flex flex-col gap-2">
        <FieldLabel className="text-sm font-medium">{t("password")}</FieldLabel>
        <GlassInput
          size="lg"
          className="w-full"
          name="password"
          type={showPassword ? "text" : "password"}
          required
          autoComplete="current-password"
          start={<LockKeyhole aria-hidden />}
          clearable={false}
          end={
            <button
              type="button"
              onClick={() => setShowPassword((v) => !v)}
              aria-label={showPassword ? t("hidePassword") : t("showPassword")}
              aria-pressed={showPassword}
              className="rounded-full p-1 text-muted-foreground transition-colors hover:text-foreground"
            >
              {showPassword ? <EyeOff aria-hidden /> : <Eye aria-hidden />}
            </button>
          }
        />
      </Field>
      <FormAlert message={error} />
      <GlassButton
        type="submit"
        size="lg"
        material="tinted"
        disabled={pending}
        icon={<ArrowRight aria-hidden />}
        className="w-full bg-primary text-primary-foreground"
      >
        {pending ? t("submitting") : t("submit")}
      </GlassButton>
      <p className="text-center text-xs text-muted-foreground">{t("help")}</p>
    </form>
  );
}
