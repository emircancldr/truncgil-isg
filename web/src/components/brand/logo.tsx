import { cn } from "@/lib/utils";

import { CarnationMark } from "./carnation-mark";

const SIZES = {
  sm: { mark: "size-8", name: "text-lg", tag: "text-[0.6rem]", gap: "gap-2" },
  md: { mark: "size-11", name: "text-2xl", tag: "text-[0.68rem]", gap: "gap-2.5" },
  lg: { mark: "size-20", name: "text-4xl sm:text-5xl", tag: "text-xs sm:text-sm", gap: "gap-4" },
} as const;

export type LogoProps = {
  size?: keyof typeof SIZES;
  /** Bloom the carnation and reveal the name once, on mount. */
  animated?: boolean;
  /** Show only the carnation (collapsed sidebar, favicon-sized spots). */
  markOnly?: boolean;
  /** Show the "İş Sağlığı ve Güvenliği" line under the name. */
  tagline?: boolean;
  className?: string;
};

/** Product logo: the Trunçgil carnation with "Trunçgil İSG". */
export function Logo({
  size = "md",
  animated = true,
  markOnly = false,
  tagline = false,
  className,
}: LogoProps) {
  const s = SIZES[size];
  return (
    <span
      className={cn("inline-flex items-center select-none", s.gap, className)}
      aria-label="Trunçgil İSG"
      role="img"
    >
      <CarnationMark animated={animated} className={s.mark} />
      {markOnly ? null : (
        <span
          className="flex flex-col leading-none"
          style={
            animated
              ? { animation: "wordmark-reveal 700ms cubic-bezier(0.22, 1, 0.36, 1) 0.55s both" }
              : undefined
          }
          aria-hidden
        >
          <span className={cn("font-heading font-extrabold tracking-tight", s.name)}>
            <span className="text-brand-ink">Trunçgil</span>{" "}
            <span
              className="bg-clip-text text-transparent"
              style={{
                backgroundImage:
                  "linear-gradient(100deg, var(--brand-red) 0%, var(--brand-orange) 45%, var(--brand-glow) 50%, var(--brand-orange) 55%, var(--brand-red) 100%)",
                backgroundSize: "250% 100%",
                backgroundPosition: "0% 50%",
                animation: animated ? "brand-shine 7s ease-in-out 1.6s infinite" : undefined,
              }}
            >
              İSG
            </span>
          </span>
          {tagline ? (
            <span
              className={cn(
                "mt-1.5 font-medium tracking-[0.18em] text-muted-foreground uppercase",
                s.tag,
              )}
            >
              İş Sağlığı ve Güvenliği
            </span>
          ) : null}
        </span>
      )}
    </span>
  );
}
