import { useId, type ReactNode } from "react";

import { GlassCard } from "@/components/liquid-glass";

/** One subject of the settings screen: a card with its heading and an explanation. */
export function SettingsSection({
  title,
  description,
  children,
}: {
  title: string;
  description: string;
  children: ReactNode;
}) {
  const id = useId();
  return (
    <GlassCard className="animate-rise-in rounded-[28px] p-5 sm:p-6">
      <section aria-labelledby={id} className="flex flex-col gap-1">
        <h2 id={id} className="text-lg font-semibold">
          {title}
        </h2>
        <p className="max-w-prose text-sm text-muted-foreground">{description}</p>
        {children}
      </section>
    </GlassCard>
  );
}
