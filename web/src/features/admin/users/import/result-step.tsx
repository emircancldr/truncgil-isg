import { getGetImportErrorsUrl, resolveUrl, type ImportResult } from "@isg/api-client";
import { Download } from "lucide-react";
import { useTranslations } from "next-intl";
import Link from "next/link";

import { GlassButton } from "@/components/liquid-glass";

import { Counts, RowErrors } from "./import-report";

export function ResultStep({ result, onRestart }: { result: ImportResult; onRestart: () => void }) {
  const t = useTranslations("admin.import");
  const { jobId, createdRows = 0, updatedRows = 0, errorRows = 0, errors = [] } = result;
  return (
    <div className="flex flex-col gap-5">
      <p role="status" className="font-medium">
        {t("result.done", { count: createdRows + updatedRows })}
      </p>
      <Counts
        items={[
          { label: t("counts.created"), value: createdRows, tone: "good" },
          { label: t("counts.updated"), value: updatedRows },
          { label: t("counts.skipped"), value: errorRows, tone: errorRows > 0 ? "bad" : undefined },
        ]}
      />
      <RowErrors errors={errors} title={t("errors.skipped", { count: errorRows })} />
      {errorRows > 0 ? <p className="text-sm text-muted-foreground">{t("result.fix")}</p> : null}
      <div className="flex flex-wrap gap-2.5">
        {errorRows > 0 && jobId ? (
          <GlassButton asChild size="md">
            <a href={resolveUrl(getGetImportErrorsUrl(jobId))} download>
              <Download aria-hidden />
              {t("result.report")}
            </a>
          </GlassButton>
        ) : null}
        <GlassButton type="button" size="md" onClick={onRestart}>
          {t("result.again")}
        </GlassButton>
        <GlassButton asChild size="md" material="tinted">
          <Link href="/yonetim/kullanicilar" className="bg-primary text-primary-foreground">
            {t("back")}
          </Link>
        </GlassButton>
      </div>
    </div>
  );
}
