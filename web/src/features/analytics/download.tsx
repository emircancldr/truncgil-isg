"use client";

import { ApiError, type Problem, resolveUrl } from "@isg/api-client";
import { FileSpreadsheet, FileText, LoaderCircle } from "lucide-react";
import { useTranslations } from "next-intl";
import { useState } from "react";

import { cn } from "@/lib/utils";

export const XLSX = "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet";
export const PDF = "application/pdf";

/** The file name the API suggests in Content-Disposition, else the fallback. */
export function fileNameFrom(disposition: string | null, fallback: string): string {
  const encoded = disposition?.match(/filename\*\s*=\s*(?:UTF-8|utf-8)''([^;]+)/)?.[1];
  if (encoded) {
    try {
      return decodeURIComponent(encoded.trim());
    } catch {
      // fall through to the plain name
    }
  }
  const plain = disposition?.match(/filename\s*=\s*"?([^";]+)"?/)?.[1]?.trim();
  return plain || fallback;
}

/** Fetches a file through the BFF; a refused request becomes an ApiError like the hooks'. */
export async function fetchFile(
  path: string,
  accept: string,
): Promise<{ blob: Blob; name: string | null }> {
  const response = await fetch(resolveUrl(path), {
    credentials: "same-origin",
    headers: { Accept: `${accept}, application/problem+json` },
  });
  if (!response.ok) {
    const problem = (await response.json().catch(() => ({}))) as Problem;
    throw new ApiError(response.status, problem);
  }
  return { blob: await response.blob(), name: response.headers.get("content-disposition") };
}

function save(blob: Blob, name: string) {
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = name;
  document.body.append(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 30_000);
}

/** Key under `analytics.download.errors` for a failed download. */
export function downloadErrorKey(error: unknown): string {
  if (!(error instanceof ApiError)) {
    return "network";
  }
  if (error.code === "EXPORT_TOO_LARGE") {
    return "tooLarge";
  }
  return error.status === 403 || error.status === 404 ? "denied" : "failed";
}

const ICONS = { xlsx: FileSpreadsheet, pdf: FileText };

/**
 * A button that downloads a file the API prepares (FR-RPR-03, FR-RPR-04). It shows that the file
 * is being prepared and says why when it cannot be had.
 */
export function DownloadButton({
  kind,
  label,
  path,
  fallbackName,
  disabled,
  className,
}: {
  kind: keyof typeof ICONS;
  label: string;
  /** API path, from the generated `get…Url` helpers. */
  path: string;
  fallbackName: string;
  disabled?: boolean;
  className?: string;
}) {
  const t = useTranslations("analytics.download");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const Icon = busy ? LoaderCircle : ICONS[kind];

  const download = async () => {
    setBusy(true);
    setError(null);
    try {
      const file = await fetchFile(path, kind === "xlsx" ? XLSX : PDF);
      save(file.blob, fileNameFrom(file.name, fallbackName));
    } catch (e) {
      setError(downloadErrorKey(e));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className={cn("flex flex-col gap-1", className)}>
      <button
        type="button"
        onClick={download}
        disabled={disabled || busy}
        aria-busy={busy}
        className="inline-flex h-11 items-center justify-center gap-2 rounded-2xl border border-border/70 bg-card/70 px-3.5 text-sm font-medium backdrop-blur transition-colors hover:border-primary/40 disabled:opacity-60"
      >
        <Icon className={cn("size-4", busy && "animate-spin")} aria-hidden />
        {busy ? t("preparing") : label}
      </button>
      {error ? (
        <p role="alert" className="max-w-64 text-xs text-destructive">
          {t(`errors.${error}`)}
        </p>
      ) : null}
    </div>
  );
}
