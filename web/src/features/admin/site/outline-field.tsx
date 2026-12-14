import { useTranslations } from "next-intl";

import { GlassButton } from "@/components/liquid-glass";

import { hasHole, type Outline } from "./outline";

/** The form's side of the drawing: what is on the map now, and how to change it. */
export function OutlineField({
  label,
  outline: { polygons, drawing, draw, cancel, remove },
  parts = false,
}: {
  label: string;
  outline: Outline;
  /** Whether the shape may have several separate parts. */
  parts?: boolean;
}) {
  const t = useTranslations("admin.site.outline");
  const state = drawing
    ? "drawing"
    : polygons.length === 0
      ? "none"
      : polygons.every(hasHole)
        ? "hole"
        : "edit";
  const button = (text: "draw" | "redraw" | "addPart" | "remove" | "cancel", run: () => void) => (
    <GlassButton type="button" size="sm" onClick={run}>
      {t(text)}
    </GlassButton>
  );
  return (
    <fieldset className="flex flex-col gap-2 rounded-2xl border border-border/60 px-3.5 pt-1.5 pb-3.5">
      <legend className="px-1 text-sm font-medium">{label}</legend>
      <p role="status" className="text-xs text-muted-foreground">
        {t(state)}
      </p>
      <div className="flex flex-wrap gap-2">
        {state === "drawing" ? (
          button("cancel", cancel)
        ) : state === "none" ? (
          button("draw", () => draw("replace"))
        ) : (
          <>
            {button("redraw", () => draw("replace"))}
            {parts ? button("addPart", () => draw("add")) : null}
            {button("remove", remove)}
          </>
        )}
      </div>
    </fieldset>
  );
}
