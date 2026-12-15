"use client";

import { useTranslations } from "next-intl";
import { useTheme } from "next-themes";
import type { ReactNode } from "react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  LabelList,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  type TooltipContentProps,
  XAxis,
  YAxis,
} from "recharts";

import type { BarRow, TrendRow } from "./dashboard-data";

/**
 * Chart inks for each theme. The three trend hues are the first three slots of the validated
 * categorical palette (stepped for the dark surface, not flipped); ranked bars are one series,
 * so they all take slot 1.
 */
const INK = {
  light: {
    series: { reported: "#257de0", opened: "#f47230", resolved: "#00b894" },
    text: "#191919",
    muted: "#666666",
    grid: "#e7e7e7",
    axis: "#c2c2c2",
    surface: "#ffffff",
  },
  dark: {
    series: { reported: "#338ced", opened: "#e76624", resolved: "#00a888" },
    text: "#efefef",
    muted: "#9c9c9c",
    grid: "#303030",
    axis: "#474747",
    surface: "#191919",
  },
};
type Ink = (typeof INK)["light"];
export const TREND_SERIES = ["reported", "opened", "resolved"] as const;
export type TrendSeries = (typeof TREND_SERIES)[number];

function useInk(): Ink {
  const { resolvedTheme } = useTheme();
  return resolvedTheme === "dark" ? INK.dark : INK.light;
}

const tick = (ink: Ink) => ({ fill: ink.muted, fontSize: 12 });

/** A short stroke of the series colour: tooltip rows and the legend key lines with it. */
function LineKey({ color }: { color: string }) {
  return (
    <span className="inline-block h-0.5 w-3 shrink-0 rounded-full" style={{ background: color }} />
  );
}

/** Values lead and the series follow, one row per series at the hovered date. */
function TrendTooltip({
  active,
  payload,
  label,
  formatLabel,
  names,
}: Partial<TooltipContentProps> & {
  formatLabel: (start: string) => string;
  names: Record<TrendSeries, string>;
}) {
  if (!active || !payload?.length) {
    return null;
  }
  return (
    <div className="rounded-xl bg-popover px-3 py-2 text-xs text-popover-foreground shadow-lg ring-1 ring-border/60">
      <p className="mb-1 text-muted-foreground">{formatLabel(String(label))}</p>
      {payload.map((item) => (
        <p key={String(item.dataKey)} className="flex items-center gap-2">
          <LineKey color={String(item.color)} />
          <strong className="tabular-nums">{item.value}</strong>
          <span className="text-muted-foreground">{names[item.dataKey as TrendSeries]}</span>
        </p>
      ))}
    </div>
  );
}

/** Reports, opened and resolved work per day, week or month, on one count axis. */
export function TrendChart({
  rows,
  formatLabel,
  names,
}: {
  rows: readonly TrendRow[];
  formatLabel: (start: string) => string;
  names: Record<TrendSeries, string>;
}) {
  const ink = useInk();
  return (
    <div className="flex flex-col gap-3">
      <ul className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted-foreground">
        {TREND_SERIES.map((s) => (
          <li key={s} className="flex items-center gap-1.5">
            <LineKey color={ink.series[s]} />
            {names[s]}
          </li>
        ))}
      </ul>
      <div className="h-64" aria-hidden>
        <ResponsiveContainer width="100%" height="100%">
          <LineChart
            data={[...rows]}
            margin={{ top: 8, right: 12, bottom: 0, left: -12 }}
            // Hidden from screen readers, who get the table: it must not take keyboard focus.
            accessibilityLayer={false}
          >
            <CartesianGrid vertical={false} stroke={ink.grid} />
            <XAxis
              dataKey="start"
              tickFormatter={formatLabel}
              tick={tick(ink)}
              stroke={ink.axis}
              tickLine={false}
              minTickGap={24}
            />
            <YAxis
              allowDecimals={false}
              tick={tick(ink)}
              axisLine={false}
              tickLine={false}
              width={44}
            />
            <Tooltip
              cursor={{ stroke: ink.axis, strokeWidth: 1 }}
              content={(props) => (
                <TrendTooltip {...props} formatLabel={formatLabel} names={names} />
              )}
            />
            {TREND_SERIES.map((s) => (
              <Line
                key={s}
                type="monotone"
                dataKey={s}
                stroke={ink.series[s]}
                strokeWidth={2}
                strokeLinecap="round"
                strokeLinejoin="round"
                dot={false}
                activeDot={{ r: 4, stroke: ink.surface, strokeWidth: 2 }}
                isAnimationActive={false}
              />
            ))}
          </LineChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}

function BarTooltip({ active, payload }: Partial<TooltipContentProps>) {
  const row = payload?.[0]?.payload as BarRow | undefined;
  if (!active || !row) {
    return null;
  }
  return (
    <div className="rounded-xl bg-popover px-3 py-2 text-xs text-popover-foreground shadow-lg ring-1 ring-border/60">
      <strong className="tabular-nums">{row.count}</strong>{" "}
      <span className="text-muted-foreground">{row.label}</span>
    </div>
  );
}

const ROW_HEIGHT = 34;

/** Largest first on one baseline, one hue, the count at each bar's tip. */
export function RankedBars({ rows }: { rows: readonly BarRow[] }) {
  const ink = useInk();
  return (
    <div style={{ height: rows.length * ROW_HEIGHT + 8 }} aria-hidden>
      <ResponsiveContainer width="100%" height="100%">
        <BarChart
          data={[...rows]}
          layout="vertical"
          margin={{ top: 0, right: 36, bottom: 0, left: 0 }}
          accessibilityLayer={false}
          barCategoryGap={8}
        >
          <XAxis type="number" hide allowDecimals={false} />
          <YAxis
            type="category"
            dataKey="label"
            width={150}
            tick={tick(ink)}
            axisLine={{ stroke: ink.axis }}
            tickLine={false}
            interval={0}
            tickFormatter={(label: string) =>
              label.length > 22 ? `${label.slice(0, 21)}…` : label
            }
          />
          <Tooltip
            cursor={{ fill: ink.grid, opacity: 0.5 }}
            content={(props) => <BarTooltip {...props} />}
          />
          <Bar
            dataKey="count"
            fill={ink.series.reported}
            maxBarSize={24}
            radius={[0, 4, 4, 0]}
            isAnimationActive={false}
          >
            <LabelList dataKey="count" position="right" fill={ink.text} fontSize={12} />
          </Bar>
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}

/** Every value of a chart as a table, so nothing depends on colour or hovering. */
export function TableView({
  caption,
  head,
  rows,
}: {
  caption: string;
  head: readonly string[];
  rows: readonly (readonly ReactNode[])[];
}) {
  const t = useTranslations("analytics.dashboard");
  return (
    <details className="group text-sm">
      <summary className="cursor-pointer text-xs font-medium text-muted-foreground hover:text-foreground">
        {t("showTable")}
      </summary>
      <div className="mt-2 max-h-64 overflow-auto rounded-xl ring-1 ring-border/60">
        <table className="w-full text-left text-xs">
          <caption className="sr-only">{caption}</caption>
          <thead className="sticky top-0 bg-card">
            <tr>
              {head.map((h, i) => (
                <th key={h} scope="col" className={i === 0 ? "px-3 py-2" : "px-3 py-2 text-right"}>
                  {h}
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="tabular-nums">
            {rows.map((cells, r) => (
              <tr key={r} className="border-t border-border/50">
                {cells.map((cell, i) => (
                  <td key={i} className={i === 0 ? "px-3 py-1.5" : "px-3 py-1.5 text-right"}>
                    {cell}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </details>
  );
}
