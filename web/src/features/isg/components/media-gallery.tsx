"use client";

import type { AttachmentInfo } from "@isg/api-client";
import { ChevronLeft, ChevronRight, ImageOff, Play, X } from "lucide-react";
import { useTranslations } from "next-intl";
import { useEffect, useRef, useState } from "react";

import { cn } from "@/lib/utils";

type Props = {
  items: readonly AttachmentInfo[];
  /** Names the gallery for screen readers, such as "Bildirim fotoğrafları". */
  label: string;
  /** Square tiles in a grid (default) or one row that scrolls sideways. */
  layout?: "grid" | "strip";
  className?: string;
};

/** Photos and videos of a report or a repair; a tile opens them full size, one after another. */
export function MediaGallery({ items, label, layout = "grid", className }: Props) {
  const t = useTranslations("isg.gallery");
  const [open, setOpen] = useState<number | null>(null);

  if (items.length === 0) {
    return (
      <p className={cn("flex items-center gap-2 text-sm text-muted-foreground", className)}>
        <ImageOff className="size-4" aria-hidden />
        {t("empty")}
      </p>
    );
  }

  return (
    <>
      <ul
        aria-label={label}
        className={cn(
          layout === "grid"
            ? "grid grid-cols-3 gap-2.5 sm:grid-cols-4"
            : "flex snap-x gap-2.5 overflow-x-auto pb-1",
          className,
        )}
      >
        {items.map((item, i) => (
          <li
            key={item.id}
            className={cn(
              "relative aspect-square overflow-hidden rounded-2xl bg-muted ring-1 ring-border/60",
              layout === "strip" && "w-28 shrink-0 snap-start",
            )}
          >
            <button
              type="button"
              onClick={() => setOpen(i)}
              aria-label={t("open", { index: i + 1, count: items.length })}
              className="group block size-full focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none"
            >
              <Thumbnail item={item} />
            </button>
          </li>
        ))}
      </ul>
      {open !== null ? (
        <Lightbox items={items} index={open} onIndex={setOpen} onClose={() => setOpen(null)} />
      ) : null}
    </>
  );
}

function Thumbnail({ item }: { item: AttachmentInfo }) {
  return (
    <>
      {item.thumbnailUrl ? (
        // eslint-disable-next-line @next/next/no-img-element -- signed storage URL
        <img
          src={item.thumbnailUrl}
          alt=""
          loading="lazy"
          className="size-full object-cover transition-transform duration-500 group-hover:scale-105"
        />
      ) : (
        <span className="block size-full bg-foreground/10" />
      )}
      {item.kind === "VIDEO" ? (
        <span className="absolute inset-0 grid place-items-center bg-black/15">
          <Play className="size-7 fill-white/90 text-white/90 drop-shadow" aria-hidden />
        </span>
      ) : null}
    </>
  );
}

function Lightbox({
  items,
  index,
  onIndex,
  onClose,
}: {
  items: readonly AttachmentInfo[];
  index: number;
  onIndex: (index: number) => void;
  onClose: () => void;
}) {
  const t = useTranslations("isg.gallery");
  const closeRef = useRef<HTMLButtonElement>(null);
  const item = items[index];
  const many = items.length > 1;
  const go = (step: number) => onIndex((index + step + items.length) % items.length);

  useEffect(() => {
    closeRef.current?.focus();
  }, []);

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={t("viewer", { index: index + 1, count: items.length })}
      className="fixed inset-0 z-50 flex animate-in flex-col bg-black/85 backdrop-blur-sm fade-in"
      onKeyDown={(e) => {
        if (e.key === "Escape") onClose();
        if (many && e.key === "ArrowRight") go(1);
        if (many && e.key === "ArrowLeft") go(-1);
      }}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="flex items-center justify-between p-4 text-sm text-white/80">
        <span>
          {index + 1} / {items.length}
        </span>
        <button
          ref={closeRef}
          type="button"
          onClick={onClose}
          aria-label={t("close")}
          className="grid size-10 place-items-center rounded-full bg-white/10 text-white hover:bg-white/20"
        >
          <X className="size-5" aria-hidden />
        </button>
      </div>
      <div
        className="relative flex min-h-0 flex-1 items-center justify-center px-4 pb-6"
        onClick={(e) => {
          if (e.target === e.currentTarget) onClose();
        }}
      >
        {item.kind === "VIDEO" ? (
          <video
            key={item.id}
            src={item.url}
            controls
            autoPlay
            className="max-h-full max-w-full rounded-2xl"
          />
        ) : (
          // eslint-disable-next-line @next/next/no-img-element -- signed storage URL
          <img
            key={item.id}
            src={item.url}
            alt=""
            className="max-h-full max-w-full animate-in rounded-2xl object-contain zoom-in-95"
          />
        )}
        {many ? (
          <>
            <button
              type="button"
              onClick={() => go(-1)}
              aria-label={t("previous")}
              className="absolute top-1/2 left-4 grid size-11 -translate-y-1/2 place-items-center rounded-full bg-white/10 text-white hover:bg-white/20"
            >
              <ChevronLeft className="size-6" aria-hidden />
            </button>
            <button
              type="button"
              onClick={() => go(1)}
              aria-label={t("next")}
              className="absolute top-1/2 right-4 grid size-11 -translate-y-1/2 place-items-center rounded-full bg-white/10 text-white hover:bg-white/20"
            >
              <ChevronRight className="size-6" aria-hidden />
            </button>
          </>
        ) : null}
      </div>
    </div>
  );
}
