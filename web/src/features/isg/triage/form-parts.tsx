import type { ReactNode } from "react";

import { GlassButton } from "@/components/liquid-glass";
import { cn } from "@/lib/utils";

export const input =
  "w-full rounded-2xl border border-border/70 bg-card/70 px-3.5 text-base backdrop-blur outline-none transition-shadow placeholder:text-muted-foreground/70 focus:border-primary/50 focus:ring-3 focus:ring-ring/30 aria-invalid:border-destructive/60 sm:text-sm";

/** A labelled field with an optional hint or error under it. */
export function Field({
  label,
  hint,
  error,
  htmlFor,
  children,
}: {
  label: ReactNode;
  hint?: ReactNode;
  error?: string | null;
  htmlFor?: string;
  children: ReactNode;
}) {
  return (
    <div className="flex flex-col gap-1.5">
      <label htmlFor={htmlFor} className="text-sm font-medium">
        {label}
      </label>
      {children}
      {error ? (
        <p className="text-xs font-medium text-destructive">{error}</p>
      ) : hint ? (
        <p className="text-xs text-muted-foreground">{hint}</p>
      ) : null}
    </div>
  );
}

/** The form's main button, coloured by what it does. */
export function SubmitButton({
  pending,
  tone = "primary",
  children,
}: {
  pending: boolean;
  tone?: "primary" | "destructive";
  children: ReactNode;
}) {
  return (
    <GlassButton
      type="submit"
      size="md"
      material="tinted"
      disabled={pending}
      className={cn(
        "w-full",
        tone === "destructive" ? "bg-destructive text-white" : "bg-primary text-primary-foreground",
      )}
    >
      {children}
    </GlassButton>
  );
}
