"use client";

import { Menu, X } from "lucide-react";
import { useTranslations } from "next-intl";
import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";

import { Logo } from "@/components/brand/logo";
import { CompanyBadge } from "@/features/company/company-badge";
import { useHydrated } from "@/lib/use-hydrated";
import { cn } from "@/lib/utils";

import type { MenuSection } from "../menu";
import { SidebarNav } from "./sidebar-nav";

/** The menu as a drawer on phones and tablets; the desktop sidebar is hidden there. */
export function MobileNav({ sections }: { sections: MenuSection[] }) {
  const t = useTranslations("nav");
  const [open, setOpen] = useState(false);
  const panel = useRef<HTMLDivElement>(null);
  // The drawer goes to <body>: the header's backdrop blur would otherwise trap a fixed element.
  const mounted = useHydrated();

  useEffect(() => {
    if (!open) {
      return;
    }
    const onKey = (event: KeyboardEvent) => event.key === "Escape" && setOpen(false);
    document.addEventListener("keydown", onKey);
    document.body.style.overflow = "hidden";
    panel.current?.querySelector<HTMLElement>("a")?.focus();
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = "";
    };
  }, [open]);

  const drawer = (
    <div
      className={cn(
        "fixed inset-0 z-50 lg:hidden",
        open ? "pointer-events-auto" : "pointer-events-none",
      )}
      aria-hidden={!open}
    >
      <div
        onClick={() => setOpen(false)}
        className={cn(
          "absolute inset-0 bg-black/30 backdrop-blur-sm transition-opacity duration-300",
          open ? "opacity-100" : "opacity-0",
        )}
      />
      <div
        ref={panel}
        role="dialog"
        aria-modal="true"
        aria-label={t("label")}
        className={cn(
          "absolute inset-y-0 left-0 flex w-[min(20rem,85vw)] flex-col gap-6 overflow-y-auto border-r border-border/60 bg-background/95 p-4 shadow-2xl backdrop-blur-xl transition-transform duration-300 ease-out",
          open ? "translate-x-0" : "-translate-x-full",
        )}
      >
        <div className="flex items-center justify-between">
          <Logo size="sm" animated={open} />
          <button
            type="button"
            onClick={() => setOpen(false)}
            aria-label={t("close")}
            className="grid size-9 place-items-center rounded-xl hover:bg-foreground/5"
          >
            <X className="size-5" aria-hidden />
          </button>
        </div>
        {open ? (
          <>
            <CompanyBadge />
            <SidebarNav sections={sections} onNavigate={() => setOpen(false)} />
          </>
        ) : null}
      </div>
    </div>
  );

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        aria-label={t("open")}
        aria-expanded={open}
        className="grid size-10 place-items-center rounded-xl text-foreground/80 transition-colors hover:bg-foreground/5 lg:hidden"
      >
        <Menu className="size-5" aria-hidden />
      </button>
      {mounted ? createPortal(drawer, document.body) : null}
    </>
  );
}
