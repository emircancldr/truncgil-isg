"use client";

import { Field, FieldLabel } from "@ui-sdk/react/field";
import { Check, KeyRound, LockKeyhole } from "lucide-react";
import { useTranslations } from "next-intl";
import { useSearchParams } from "next/navigation";
import { useState, type FormEvent } from "react";

import { GlassButton } from "@/components/liquid-glass";
import { GlassInput } from "@/components/liquid-glass/glass-input";
import { cn } from "@/lib/utils";

import { passwordStrength } from "../password-strength";
import { FormAlert } from "./form-alert";
import { useAuthRequest } from "./use-auth-request";

const STRENGTH_KEYS = ["weak", "weak", "fair", "good", "strong"] as const;
const STRENGTH_COLORS = [
  "bg-muted",
  "bg-destructive",
  "bg-amber-500",
  "bg-brand-orange",
  "bg-emerald-500",
];

export function PasswordForm() {
  const t = useTranslations("auth.password");
  const next = useSearchParams().get("next") ?? undefined;
  const { submit, pending, error } = useAuthRequest("/api/auth/password");
  const [newPassword, setNewPassword] = useState("");
  const [localError, setLocalError] = useState<string | null>(null);
  const strength = passwordStrength(newPassword);

  function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const repeat = String(form.get("repeat") ?? "");
    if (newPassword.length < 10) {
      setLocalError(t("tooShort"));
      return;
    }
    if (repeat !== newPassword) {
      setLocalError(t("mismatch"));
      return;
    }
    setLocalError(null);
    void submit({ currentPassword: form.get("current"), newPassword, next });
  }

  return (
    <form onSubmit={onSubmit} className="flex flex-col gap-5">
      <Field name="current" className="flex flex-col gap-2">
        <FieldLabel className="text-sm font-medium">{t("current")}</FieldLabel>
        <GlassInput
          size="lg"
          className="w-full"
          name="current"
          type="password"
          required
          autoComplete="current-password"
          start={<LockKeyhole aria-hidden />}
          clearable={false}
        />
      </Field>
      <Field name="new" className="flex flex-col gap-2">
        <FieldLabel className="text-sm font-medium">{t("new")}</FieldLabel>
        <GlassInput
          size="lg"
          className="w-full"
          name="new"
          type="password"
          required
          minLength={10}
          maxLength={72}
          autoComplete="new-password"
          start={<KeyRound aria-hidden />}
          clearable={false}
          value={newPassword}
          onValueChange={(value: string) => setNewPassword(value)}
        />
        <div className="flex items-center gap-3" aria-live="polite">
          <div className="grid flex-1 grid-cols-4 gap-1.5" aria-hidden>
            {[1, 2, 3, 4].map((step) => (
              <span
                key={step}
                className={cn(
                  "h-1.5 rounded-full transition-colors duration-300",
                  strength >= step ? STRENGTH_COLORS[strength] : "bg-muted",
                )}
              />
            ))}
          </div>
          <span className="w-12 text-right text-xs text-muted-foreground">
            {newPassword ? t(`strength.${STRENGTH_KEYS[strength]}`) : ""}
          </span>
        </div>
        <p className="text-xs text-muted-foreground">{t("rules")}</p>
      </Field>
      <Field name="repeat" className="flex flex-col gap-2">
        <FieldLabel className="text-sm font-medium">{t("repeat")}</FieldLabel>
        <GlassInput
          size="lg"
          className="w-full"
          name="repeat"
          type="password"
          required
          autoComplete="new-password"
          start={<Check aria-hidden />}
          clearable={false}
        />
      </Field>
      <FormAlert message={localError ?? error} />
      <GlassButton
        type="submit"
        size="lg"
        material="tinted"
        disabled={pending}
        className="w-full bg-primary text-primary-foreground"
      >
        {pending ? t("submitting") : t("submit")}
      </GlassButton>
    </form>
  );
}
