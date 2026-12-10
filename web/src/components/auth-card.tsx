import type { ReactNode } from "react";

import { GlassCard } from "@/components/liquid-glass";

/** The frosted card the sign-in screens sit on; the brand colours move behind it. */
export function AuthCard({
  title,
  subtitle,
  children,
}: {
  title: string;
  subtitle?: string;
  children: ReactNode;
}) {
  return (
    <GlassCard
      live
      className="w-full max-w-md animate-rise-in self-center rounded-[32px] p-6 sm:p-8 lg:max-w-[440px]"
    >
      <header className="mb-6 flex flex-col gap-1.5">
        <h1 className="text-2xl font-semibold tracking-tight">{title}</h1>
        {subtitle ? <p className="text-sm text-muted-foreground">{subtitle}</p> : null}
      </header>
      {children}
    </GlassCard>
  );
}
