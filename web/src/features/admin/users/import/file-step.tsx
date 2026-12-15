import {
  getGetImportTemplateUrl,
  previewEmployeeImport,
  resolveUrl,
  type ImportPreview,
} from "@isg/api-client";
import { Download, FileSpreadsheet } from "lucide-react";
import { useTranslations } from "next-intl";
import { useState } from "react";

import { GlassButton, GlassCard } from "@/components/liquid-glass";
import { CommandAlert } from "@/features/isg/components/command-alert";
import { useCommand } from "@/features/isg/use-command";
import { cn } from "@/lib/utils";

/** The API's upload limit. */
const MAX_BYTES = 5 * 1024 * 1024;

export function FileStep({ onRead }: { onRead: (file: File, preview: ImportPreview) => void }) {
  const t = useTranslations("admin.import");
  const [over, setOver] = useState(false);
  const [refused, setRefused] = useState<"type" | "size" | null>(null);
  const read = useCommand({
    send: async (file: File) => ({ file, preview: (await previewEmployeeImport({ file })).data }),
    refresh: [],
    onDone: ({ file, preview }) => onRead(file, preview),
  });

  const choose = (file: File | undefined) => {
    if (!file || read.pending) return;
    read.clearError();
    const problem = !/\.(xlsx|xls|csv)$/i.test(file.name)
      ? "type"
      : file.size > MAX_BYTES
        ? "size"
        : null;
    setRefused(problem);
    if (!problem) void read.run(file);
  };

  return (
    <GlassCard className="flex animate-rise-in flex-col gap-5 rounded-[28px] p-5 sm:p-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="max-w-prose text-sm text-muted-foreground">{t("file.description")}</p>
        <GlassButton asChild size="md">
          <a href={resolveUrl(getGetImportTemplateUrl())} download>
            <Download aria-hidden />
            {t("file.template")}
          </a>
        </GlassButton>
      </div>

      <label
        onDragOver={(e) => {
          e.preventDefault();
          setOver(true);
        }}
        onDragLeave={() => setOver(false)}
        onDrop={(e) => {
          e.preventDefault();
          setOver(false);
          choose(e.dataTransfer.files[0]);
        }}
        className={cn(
          "flex cursor-pointer flex-col items-center gap-2 rounded-3xl border-2 border-dashed border-border bg-card/50 px-6 py-12 text-center transition-colors focus-within:border-primary/60 focus-within:ring-3 focus-within:ring-ring/30 hover:border-primary/50",
          over && "border-primary bg-primary/5",
          read.pending && "cursor-wait opacity-60",
        )}
      >
        <FileSpreadsheet className="size-8 text-primary-text" aria-hidden />
        <span className="font-medium">{t(read.pending ? "file.reading" : "file.choose")}</span>
        <span className="text-xs text-muted-foreground">{t("file.limits")}</span>
        <input
          type="file"
          accept=".xlsx,.xls,.csv"
          className="sr-only"
          disabled={read.pending}
          onChange={(e) => {
            choose(e.target.files?.[0]);
            e.target.value = ""; // so choosing the corrected file again is a change
          }}
        />
      </label>

      {refused ? (
        <p role="alert" className="text-sm font-medium text-destructive">
          {t(`file.refused.${refused}`)}
        </p>
      ) : null}
      <CommandAlert error={read.error} />
    </GlassCard>
  );
}
