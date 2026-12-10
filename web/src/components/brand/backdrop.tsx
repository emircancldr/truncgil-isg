import { cn } from "@/lib/utils";

/**
 * The moving brand colours behind the glass. Blobs are radial gradients, not blurred boxes:
 * the liquid-glass engine redraws gradients behind a pane, but not CSS filters.
 */
const BLOBS = [
  {
    className: "-top-[18vh] -left-[12vw] size-[62vmax]",
    color: "var(--brand-red)",
    animation: "blob-drift-a 26s ease-in-out infinite",
    opacity: "opacity-45 dark:opacity-40",
  },
  {
    className: "top-[28vh] -right-[18vw] size-[58vmax]",
    color: "var(--brand-orange)",
    animation: "blob-drift-b 32s ease-in-out infinite",
    opacity: "opacity-40 dark:opacity-35",
  },
  {
    className: "-bottom-[28vh] left-[18vw] size-[52vmax]",
    color: "var(--brand-glow)",
    animation: "blob-drift-c 38s ease-in-out infinite",
    opacity: "opacity-35 dark:opacity-25",
  },
  {
    className: "top-[8vh] left-[38vw] size-[30vmax]",
    color: "#fbbf24",
    animation: "blob-drift-b 22s ease-in-out -8s infinite",
    opacity: "opacity-20 dark:opacity-10",
  },
] as const;

export function Backdrop({ className, still = false }: { className?: string; still?: boolean }) {
  return (
    <div
      aria-hidden
      className={cn("pointer-events-none fixed inset-0 -z-10 overflow-hidden", className)}
      style={{
        backgroundImage:
          "linear-gradient(160deg, var(--background) 0%, color-mix(in srgb, var(--background) 92%, var(--brand-orange)) 100%)",
      }}
    >
      {BLOBS.map((blob) => (
        <div
          key={blob.animation + blob.className}
          className={cn(
            "absolute rounded-full will-change-transform",
            blob.className,
            blob.opacity,
          )}
          style={{
            backgroundImage: `radial-gradient(closest-side, ${blob.color} 0%, color-mix(in srgb, ${blob.color} 40%, transparent) 45%, transparent 100%)`,
            animation: still ? undefined : blob.animation,
          }}
        />
      ))}
      {/* Fine diagonal lines give the glass something to bend near its rim. */}
      <div
        className="absolute inset-0 opacity-[0.07] dark:opacity-[0.06]"
        style={{
          backgroundImage:
            "repeating-linear-gradient(135deg, var(--brand-ink) 0px, var(--brand-ink) 1px, transparent 1px, transparent 14px)",
        }}
      />
    </div>
  );
}
