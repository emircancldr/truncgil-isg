import type { ReportDetail } from "@isg/api-client";
import { useFormatter, useTranslations } from "next-intl";

import { WaitingTime } from "../queue/waiting-time";

/** Who reported what, where and when, as a definition list beside the description. */
export function ReportFacts({ report }: { report: ReportDetail }) {
  const t = useTranslations();
  const format = useFormatter();
  const context = report.context;
  const place = [context?.siteName, context?.locationName].filter(Boolean).join(" · ");
  const waiting = report.status === "SUBMITTED" || report.status === "UNDER_REVIEW";

  const rows: [string, React.ReactNode][] = [
    [t("isg.review.facts.type"), t(`report.types.${report.type}.label`)],
    [t("isg.review.facts.category"), context?.categoryName],
    [t("isg.review.facts.place"), place],
    [t("isg.review.facts.equipment"), context?.equipmentName],
    [t("isg.review.facts.reporter"), context?.reporterName],
    [t("isg.review.facts.source"), report.source ? t(`isg.review.source.${report.source}`) : null],
    [
      t("isg.review.facts.reportedAt"),
      report.createdAt ? (
        <span className="inline-flex flex-wrap items-center gap-2">
          {format.dateTime(new Date(report.createdAt), { dateStyle: "long", timeStyle: "short" })}
          {waiting ? <WaitingTime createdAt={report.createdAt} /> : null}
        </span>
      ) : null,
    ],
  ];

  return (
    <dl className="grid gap-x-6 gap-y-3 text-sm sm:grid-cols-2">
      {rows.map(([label, value]) => (
        <div key={label} className="flex flex-col gap-0.5">
          <dt className="text-xs font-medium text-muted-foreground">{label}</dt>
          <dd className="font-medium">
            {value || <span className="text-muted-foreground">{t("isg.review.facts.none")}</span>}
          </dd>
        </div>
      ))}
    </dl>
  );
}
