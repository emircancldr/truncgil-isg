"use client";

import { reviewReport, type ReportDetail } from "@isg/api-client";
import { BadgeCheck, ClipboardCheck, Link2, Wrench, XCircle } from "lucide-react";
import { useFormatter, useTranslations } from "next-intl";
import Link from "next/link";
import type { ReactNode } from "react";

import { GlassButton, GlassCard } from "@/components/liquid-glass";

import { ifMatch } from "../command-error";
import { CommandAlert } from "../components/command-alert";
import { WorkOrderStatusChip } from "../components/chips";
import { TriageActions } from "../triage/triage-actions";
import { useCommand } from "../use-command";

import { reportKeys } from "./keys";

type Props = { report: ReportDetail & { id: string } };

/** The side panel: what can be done with the report now, or what was decided. */
export function ReviewPanel({ report }: Props) {
  const t = useTranslations("isg.review");
  const tv = useTranslations("isg.verify");
  const format = useFormatter();
  const review = useCommand({
    send: () => reviewReport(report.id, { headers: ifMatch(report.version) }),
    refresh: reportKeys(report.id),
  });
  const linked = report.context?.workOrder;
  const when = (iso?: string) =>
    iso ? format.dateTime(new Date(iso), { dateStyle: "medium", timeStyle: "short" }) : "";

  let body: ReactNode;
  switch (report.status) {
    case "SUBMITTED":
      body = (
        <Section icon={<ClipboardCheck aria-hidden />} title={t("panel.newTitle")}>
          <p className="text-sm text-muted-foreground">{t("panel.newBody")}</p>
          <CommandAlert error={review.error} />
          <GlassButton
            type="button"
            size="md"
            material="tinted"
            disabled={review.pending}
            onClick={() => review.run(undefined)}
            className="bg-primary text-primary-foreground"
          >
            {review.pending ? t("panel.starting") : t("panel.start")}
          </GlassButton>
        </Section>
      );
      break;
    case "UNDER_REVIEW":
      body = (
        <Section icon={<ClipboardCheck aria-hidden />} title={t("panel.reviewTitle")}>
          <p className="text-sm text-muted-foreground">
            {t("panel.reviewBody", { at: when(report.reviewedAt) })}
          </p>
          <TriageActions report={report} />
        </Section>
      );
      break;
    case "CONVERTED":
    case "DUPLICATE":
      body = (
        <Section
          icon={report.status === "CONVERTED" ? <Wrench aria-hidden /> : <Link2 aria-hidden />}
          title={t(report.status === "CONVERTED" ? "panel.convertedTitle" : "panel.linkedTitle")}
        >
          {linked ? (
            <div className="flex flex-wrap items-center gap-2">
              <span className="font-mono text-sm font-semibold">{linked.woNo}</span>
              <WorkOrderStatusChip status={linked.status} />
            </div>
          ) : null}
          {linked?.status === "RESOLVED" ? (
            <Link
              href={`/isg/dogrulama/${linked.id}`}
              className="text-sm font-semibold text-primary-text hover:underline"
            >
              {tv("open")}
            </Link>
          ) : null}
          <p className="text-sm text-muted-foreground">
            {t(report.status === "CONVERTED" ? "panel.convertedBody" : "panel.linkedBody")}
          </p>
        </Section>
      );
      break;
    case "REJECTED":
      body = (
        <Section icon={<XCircle aria-hidden />} title={t("panel.rejectedTitle")}>
          <p className="rounded-2xl bg-foreground/5 px-3.5 py-3 text-sm">
            {report.rejectionReason}
          </p>
        </Section>
      );
      break;
    case "CLOSED":
      body = (
        <Section icon={<BadgeCheck aria-hidden />} title={t("panel.closedTitle")}>
          {report.closure ? (
            <>
              <p className="text-sm text-muted-foreground">
                <span className="font-mono font-semibold text-foreground">
                  {report.closure.woNo}
                </span>{" "}
                · {when(report.closure.closedAt)}
              </p>
              {report.closure.resolutionNote ? (
                <p className="text-sm">{report.closure.resolutionNote}</p>
              ) : null}
            </>
          ) : null}
        </Section>
      );
      break;
    default:
      body = null;
  }

  return (
    <GlassCard className="flex animate-rise-in flex-col gap-4 rounded-[28px] p-5 [animation-delay:120ms] sm:p-6">
      {body}
    </GlassCard>
  );
}

function Section({
  icon,
  title,
  children,
}: {
  icon: ReactNode;
  title: string;
  children: ReactNode;
}) {
  return (
    <section className="flex flex-col gap-3.5">
      <h2 className="flex items-center gap-2.5 font-semibold">
        <span className="grid size-9 place-items-center rounded-xl bg-accent text-accent-foreground [&_svg]:size-[18px]">
          {icon}
        </span>
        {title}
      </h2>
      {children}
    </section>
  );
}
