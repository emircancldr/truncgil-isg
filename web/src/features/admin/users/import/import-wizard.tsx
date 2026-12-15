"use client";

import type { ImportPreview, ImportResult } from "@isg/api-client";
import { ArrowLeft } from "lucide-react";
import { useTranslations } from "next-intl";
import Link from "next/link";
import { useState } from "react";

import { cn } from "@/lib/utils";

import { FileStep } from "./file-step";
import { PreviewStep } from "./preview-step";
import { ResultStep } from "./result-step";

const STEPS = ["file", "preview", "result"] as const;

type State =
  | { step: "file" }
  | { step: "preview"; file: File; preview: ImportPreview }
  | { step: "result"; result: ImportResult };

/** Bulk import of employees: choose a file, look at what it would change, then save it. */
export function ImportWizard() {
  const t = useTranslations("admin.import");
  const [state, setState] = useState<State>({ step: "file" });
  const restart = () => setState({ step: "file" });

  return (
    <div className="mx-auto flex w-full max-w-4xl flex-col gap-5">
      <header className="flex animate-rise-in flex-col gap-2">
        <Link
          href="/yonetim/kullanicilar"
          className="inline-flex w-fit items-center gap-1.5 text-sm font-medium text-primary-text hover:underline"
        >
          <ArrowLeft className="size-4" aria-hidden />
          {t("back")}
        </Link>
        <h1 className="text-2xl font-semibold tracking-tight sm:text-3xl">{t("title")}</h1>
        <ol className="flex flex-wrap gap-x-5 gap-y-1 text-sm">
          {STEPS.map((step, i) => (
            <li
              key={step}
              aria-current={step === state.step ? "step" : undefined}
              className={cn(
                "flex items-center gap-2",
                step === state.step ? "font-semibold" : "text-muted-foreground",
              )}
            >
              <span
                aria-hidden
                className={cn(
                  "grid size-5 place-items-center rounded-full text-xs",
                  step === state.step ? "bg-primary text-primary-foreground" : "bg-foreground/10",
                )}
              >
                {i + 1}
              </span>
              {t(`steps.${step}`)}
            </li>
          ))}
        </ol>
      </header>

      {state.step === "file" ? (
        <FileStep onRead={(file, preview) => setState({ step: "preview", file, preview })} />
      ) : state.step === "preview" ? (
        <PreviewStep
          file={state.file}
          preview={state.preview}
          onBack={restart}
          onDone={(result) => setState({ step: "result", result })}
        />
      ) : (
        <ResultStep result={state.result} onRestart={restart} />
      )}
    </div>
  );
}
