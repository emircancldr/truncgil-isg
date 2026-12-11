"use client";

import { Camera, CircleCheck, CloudOff, Images, RotateCw, Video, X } from "lucide-react";
import { useTranslations } from "next-intl";
import { useRef, type ChangeEvent } from "react";

import { cn } from "@/lib/utils";

import type { MediaItem } from "../media/use-media";

const PHOTO_TYPES = "image/jpeg,image/png,image/heic,image/heif,image/webp";
const GALLERY_TYPES = `${PHOTO_TYPES},video/mp4,video/quicktime`;

type Props = {
  items: MediaItem[];
  onAdd: (files: FileList) => void;
  onRemove: (localId: string) => void;
  onRetry: (localId: string) => void;
  /** Camera and gallery photos only, for the "after" photos of a repair. */
  photosOnly?: boolean;
};

export function MediaPicker({ items, onAdd, onRemove, onRetry, photosOnly = false }: Props) {
  const t = useTranslations("report.media");
  const photoInput = useRef<HTMLInputElement>(null);
  const videoInput = useRef<HTMLInputElement>(null);
  const galleryInput = useRef<HTMLInputElement>(null);

  const onChange = (event: ChangeEvent<HTMLInputElement>) => {
    if (event.target.files?.length) {
      onAdd(event.target.files);
    }
    event.target.value = "";
  };

  const sources = [
    { key: "camera", icon: Camera, input: photoInput },
    { key: "video", icon: Video, input: videoInput },
    { key: "gallery", icon: Images, input: galleryInput },
  ] as const;

  return (
    <div className="flex flex-col gap-4">
      <div className={cn("grid gap-2.5", photosOnly ? "grid-cols-2" : "grid-cols-3")}>
        {sources.map(({ key, icon: Icon, input }) =>
          photosOnly && key === "video" ? null : (
            <button
              key={key}
              type="button"
              onClick={() => input.current?.click()}
              className="group flex flex-col items-center gap-2 rounded-2xl border border-border/70 bg-card/60 px-2 py-4 text-sm font-medium backdrop-blur transition-all hover:-translate-y-0.5 hover:border-primary/40 hover:shadow-md focus-visible:ring-3 focus-visible:ring-ring/40 focus-visible:outline-none"
            >
              <span className="grid size-11 place-items-center rounded-2xl bg-accent text-accent-foreground transition-colors group-hover:bg-primary group-hover:text-primary-foreground">
                <Icon className="size-5" aria-hidden />
              </span>
              {t(key)}
            </button>
          ),
        )}
      </div>
      <input
        ref={photoInput}
        type="file"
        accept="image/*"
        capture="environment"
        className="hidden"
        onChange={onChange}
      />
      <input
        ref={videoInput}
        type="file"
        accept="video/*"
        capture="environment"
        className="hidden"
        onChange={onChange}
      />
      <input
        ref={galleryInput}
        type="file"
        accept={photosOnly ? PHOTO_TYPES : GALLERY_TYPES}
        multiple
        className="hidden"
        onChange={onChange}
      />

      {items.length > 0 ? (
        <ul className="grid grid-cols-3 gap-2.5 sm:grid-cols-4">
          {items.map((item) => (
            <li
              key={item.localId}
              className="relative aspect-square animate-in overflow-hidden rounded-2xl bg-muted ring-1 ring-border/60 zoom-in-90 fade-in"
            >
              {item.previewUrl ? (
                item.kind === "VIDEO" ? (
                  <video
                    src={item.previewUrl}
                    muted
                    playsInline
                    preload="metadata"
                    className="size-full object-cover"
                  />
                ) : (
                  // eslint-disable-next-line @next/next/no-img-element -- a local blob URL
                  <img src={item.previewUrl} alt="" className="size-full object-cover" />
                )
              ) : (
                <div className="size-full animate-pulse bg-foreground/10" />
              )}
              <Status item={item} onRetry={() => onRetry(item.localId)} />
              <button
                type="button"
                onClick={() => onRemove(item.localId)}
                aria-label={t("remove")}
                className="absolute top-1.5 right-1.5 grid size-7 place-items-center rounded-full bg-black/55 text-white backdrop-blur transition-colors hover:bg-black/75"
              >
                <X className="size-4" aria-hidden />
              </button>
              {item.kind === "VIDEO" ? (
                <Video
                  className="absolute bottom-1.5 left-1.5 size-4 text-white drop-shadow"
                  aria-hidden
                />
              ) : null}
            </li>
          ))}
        </ul>
      ) : null}
    </div>
  );
}

function Status({ item, onRetry }: { item: MediaItem; onRetry: () => void }) {
  const t = useTranslations("report.media");
  if (item.status === "uploaded") {
    return (
      <span
        className="absolute right-1.5 bottom-1.5 grid size-6 animate-in place-items-center rounded-full bg-emerald-500 text-white shadow zoom-in"
        title={t("uploaded")}
      >
        <CircleCheck className="size-4" aria-label={t("uploaded")} />
      </span>
    );
  }
  if (item.status === "waiting") {
    return (
      <span className="absolute inset-x-1.5 bottom-1.5 flex items-center gap-1 rounded-full bg-black/60 px-2 py-1 text-[0.62rem] font-medium text-white backdrop-blur">
        <CloudOff className="size-3 shrink-0" aria-hidden />
        <span className="truncate">{t("offline")}</span>
      </span>
    );
  }
  if (item.status === "failed") {
    return (
      <button
        type="button"
        onClick={onRetry}
        className="absolute inset-0 flex flex-col items-center justify-center gap-1 bg-black/55 text-xs font-medium text-white"
      >
        <RotateCw className="size-5" aria-hidden />
        {t("retry")}
      </button>
    );
  }
  const percent = Math.round(item.progress * 100);
  return (
    <div className={cn("absolute inset-0 grid place-items-center bg-black/35")} role="status">
      <svg viewBox="0 0 36 36" className="size-12 -rotate-90" aria-hidden>
        <circle
          cx="18"
          cy="18"
          r="15"
          fill="none"
          stroke="white"
          strokeOpacity="0.3"
          strokeWidth="3"
        />
        <circle
          cx="18"
          cy="18"
          r="15"
          fill="none"
          stroke="white"
          strokeWidth="3"
          strokeLinecap="round"
          strokeDasharray={`${(item.status === "processing" ? 0.15 : item.progress) * 94.25} 94.25`}
          className={cn(
            "transition-all duration-200",
            item.status === "processing" && "origin-center animate-spin",
          )}
        />
      </svg>
      <span className="sr-only">
        {item.status === "processing" ? t("processing") : t("uploading", { percent })}
      </span>
    </div>
  );
}
