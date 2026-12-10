"use client";

import { useGiveKvkkConsent } from "@isg/api-client";
import { ShieldCheck } from "lucide-react";
import { useTranslations } from "next-intl";
import { useSearchParams } from "next/navigation";
import { useEffect, useRef, useState, type UIEvent } from "react";

import { GlassButton } from "@/components/liquid-glass";

import { safeNext } from "../redirect";
import { KVKK_NOTICE } from "../kvkk-notice";
import { FormAlert } from "./form-alert";

export function KvkkForm() {
  const t = useTranslations("auth.kvkk");
  const errors = useTranslations("auth.errors");
  const next = safeNext(useSearchParams().get("next"));
  const [readToEnd, setReadToEnd] = useState(false);
  const scroller = useRef<HTMLDivElement>(null);
  const consent = useGiveKvkkConsent({
    mutation: { onSuccess: () => window.location.assign(next) },
  });

  // On a tall screen the whole notice fits and there is nothing to scroll.
  useEffect(() => {
    const el = scroller.current;
    if (el && el.scrollHeight <= el.clientHeight + 24) {
      setReadToEnd(true);
    }
  }, []);

  function onScroll(event: UIEvent<HTMLDivElement>) {
    const el = event.currentTarget;
    if (el.scrollTop + el.clientHeight >= el.scrollHeight - 24) {
      setReadToEnd(true);
    }
  }

  return (
    <div className="flex flex-col gap-5">
      <div
        ref={scroller}
        onScroll={onScroll}
        tabIndex={0}
        aria-label={KVKK_NOTICE.title}
        className="max-h-[46vh] overflow-y-auto rounded-2xl border border-border/60 bg-background/55 p-4 text-sm leading-relaxed outline-none focus-visible:ring-3 focus-visible:ring-ring/40 sm:p-5"
      >
        <h2 className="mb-3 font-semibold">{KVKK_NOTICE.title}</h2>
        {KVKK_NOTICE.sections.map((section) => (
          <section key={section.heading} className="mb-4 last:mb-0">
            <h3 className="mb-1 font-medium text-foreground">{section.heading}</h3>
            <p className="text-muted-foreground">{section.body}</p>
          </section>
        ))}
      </div>
      {!readToEnd ? (
        <p className="text-center text-xs text-muted-foreground">{t("scrollHint")}</p>
      ) : null}
      <FormAlert message={consent.isError ? errors("generic") : null} />
      <GlassButton
        type="button"
        size="lg"
        material="tinted"
        disabled={!readToEnd || consent.isPending}
        onClick={() => consent.mutate()}
        icon={<ShieldCheck aria-hidden />}
        iconPosition="start"
        className="w-full bg-primary text-primary-foreground"
      >
        {consent.isPending ? t("accepting") : t("accept")}
      </GlassButton>
    </div>
  );
}
