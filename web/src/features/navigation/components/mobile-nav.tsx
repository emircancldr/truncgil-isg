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
  const trigger = useRef<HTMLButtonElement>(null);
  // The drawer goes to <body>: the header's backdrop blur would otherwise trap a fixed element.
  const mounted = useHydrated();

  useEffect(() => {
    if (!open) {
      return;
    }
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setOpen(false);
      } else if (event.key === "Tab") {
        keepFocusInside(panel.current, event);
      }
    };
    document.addEventListener("keydown", onKey);
    document.body.style.overflow = "hidden";
    panel.current?.querySelector<HTMLElement>("a")?.focus();
    const opener = trigger.current;
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = "";
      // Keyboard users carry on from the button that opened the menu.
      opener?.focus();
    };
  }, [open]);

  const drawer = (
    <div
      className={cn(
        "fixed inset-0 z-50 lg:hidden",
        open ? "pointer-events-auto" : "pointer-events-none",
      )}
      aria-hidden={!open}
      // Closed, its links must not take keyboard focus either.
      inert={!open}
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
        ref={trigger}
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

/** Tab and Shift+Tab go round the open drawer instead of leaving it for the page behind. */
function keepFocusInside(container: HTMLElement | null, event: KeyboardEvent) {
  const items = container?.querySelectorAll<HTMLElement>(
    'a[href], button:not([disabled]), [tabindex]:not([tabindex="-1"])',
  );
  if (!items?.length) {
    return;
  }
  const first = items[0];
  const last = items[items.length - 1];
  const active = document.activeElement;
  if (event.shiftKey && (active === first || !container?.contains(active))) {
    event.preventDefault();
    last.focus();
  } else if (!event.shiftKey && (active === last || !container?.contains(active))) {
    event.preventDefault();
    first.focus();
  }
}
