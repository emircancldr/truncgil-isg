"use client";

import { parseQrCode } from "@isg/api-client/report";
import { BrowserQRCodeReader, type IScannerControls } from "@zxing/browser";
import { ScanLine, X } from "lucide-react";
import { useTranslations } from "next-intl";
import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";

type Props = {
  onCode: (code: string) => void;
  onClose: () => void;
};

/**
 * Reads a location or equipment label with the back camera (ZXing). Only codes of this system
 * are accepted; anything else shows a hint and keeps scanning.
 */
export function QrScanner({ onCode, onClose }: Props) {
  const t = useTranslations("report.qr");
  const video = useRef<HTMLVideoElement>(null);
  const [problem, setProblem] = useState<"denied" | "unknown" | null>(null);
  const callbacks = useRef({ onCode, onClose });

  useEffect(() => {
    callbacks.current = { onCode, onClose };
  });

  useEffect(() => {
    let controls: IScannerControls | undefined;
    let stopped = false;
    const reader = new BrowserQRCodeReader(undefined, { delayBetweenScanAttempts: 150 });
    reader
      .decodeFromConstraints(
        { video: { facingMode: { ideal: "environment" } }, audio: false },
        video.current!,
        (result) => {
          if (!result || stopped) {
            return;
          }
          const code = parseQrCode(result.getText());
          if (!code) {
            setProblem("unknown");
            return;
          }
          stopped = true;
          controls?.stop();
          navigator.vibrate?.(60);
          callbacks.current.onCode(code);
        },
      )
      .then((c) => {
        controls = c;
        if (stopped) {
          c.stop();
        }
      })
      .catch(() => setProblem("denied"));
    const onKey = (event: KeyboardEvent) => event.key === "Escape" && callbacks.current.onClose();
    document.addEventListener("keydown", onKey);
    return () => {
      stopped = true;
      controls?.stop();
      document.removeEventListener("keydown", onKey);
    };
  }, []);

  return createPortal(
    <div
      role="dialog"
      aria-modal="true"
      aria-label={t("title")}
      className="fixed inset-0 z-[60] flex animate-in flex-col bg-black fade-in"
    >
      <video ref={video} muted playsInline className="absolute inset-0 size-full object-cover" />
      <div className="relative flex items-center justify-between p-4 text-white">
        <p className="text-base font-semibold drop-shadow">{t("title")}</p>
        <button
          type="button"
          onClick={onClose}
          aria-label={t("close")}
          className="grid size-10 place-items-center rounded-full bg-white/15 backdrop-blur transition-colors hover:bg-white/25"
        >
          <X className="size-5" aria-hidden />
        </button>
      </div>
      <div className="relative flex flex-1 items-center justify-center">
        <div className="relative size-64 rounded-[28px] shadow-[0_0_0_9999px_rgb(0_0_0/55%)] sm:size-72">
          {[
            "top-0 left-0 border-t-4 border-l-4 rounded-tl-[28px]",
            "top-0 right-0 border-t-4 border-r-4 rounded-tr-[28px]",
            "bottom-0 left-0 border-b-4 border-l-4 rounded-bl-[28px]",
            "bottom-0 right-0 border-b-4 border-r-4 rounded-br-[28px]",
          ].map((c) => (
            <span key={c} className={`absolute size-12 border-brand-orange ${c}`} />
          ))}
          <ScanLine
            className="absolute inset-x-0 top-1/2 mx-auto size-10 -translate-y-1/2 animate-pulse text-brand-orange/80"
            aria-hidden
          />
        </div>
      </div>
      <p
        className="relative mx-auto mb-10 max-w-xs rounded-2xl bg-black/50 px-4 py-3 text-center text-sm text-white backdrop-blur"
        role="status"
      >
        {problem === "denied" ? t("denied") : problem === "unknown" ? t("unknown") : t("hint")}
      </p>
    </div>,
    document.body,
  );
}
