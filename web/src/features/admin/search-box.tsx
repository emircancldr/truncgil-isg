"use client";

import { Search, X } from "lucide-react";
import { useTranslations } from "next-intl";
import { useEffect, useState } from "react";

import { field } from "@/features/isg/queue/queue-toolbar";
import { cn } from "@/lib/utils";

/** A search field that reports what was typed once the user pauses. */
export function SearchBox({
  label,
  placeholder,
  value,
  onChange,
}: {
  label: string;
  placeholder: string;
  value?: string;
  onChange: (value: string | undefined) => void;
}) {
  const t = useTranslations("admin.table");
  const [text, setText] = useState(value ?? "");

  useEffect(() => {
    const next = text.trim() || undefined;
    if (next === value) return;
    const timer = setTimeout(() => onChange(next), 350);
    return () => clearTimeout(timer);
  }, [text, value, onChange]);

  return (
    <label className="relative">
      <span className="sr-only">{label}</span>
      <Search
        className="pointer-events-none absolute top-1/2 left-3.5 z-10 size-4 -translate-y-1/2 text-muted-foreground"
        aria-hidden
      />
      <input
        type="search"
        value={text}
        onChange={(e) => setText(e.target.value)}
        placeholder={placeholder}
        className={cn(field, "w-full pr-10 pl-10")}
      />
      {text ? (
        <button
          type="button"
          onClick={() => setText("")}
          aria-label={t("clearSearch")}
          className="absolute top-1/2 right-2.5 grid size-7 -translate-y-1/2 place-items-center rounded-full text-muted-foreground hover:bg-foreground/5"
        >
          <X className="size-4" aria-hidden />
        </button>
      ) : null}
    </label>
  );
}
