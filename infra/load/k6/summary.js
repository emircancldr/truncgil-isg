// The result as a table on the screen and as files to keep.
import { GOAL, LIMITS } from "./limits.js";

const ms = (value) => (value === undefined ? "-" : String(Math.round(value)));

function verdict(p95, limit) {
  if (limit === null) return "";
  if (p95 > limit) return `over ${limit}`;
  return limit === 300 && p95 <= GOAL ? "goal" : "ok";
}

export function report(data, users, duration) {
  const { metrics } = data;
  const rows = Object.entries(LIMITS).flatMap(([name, limit]) => {
    const times = metrics[`http_req_duration{name:${name}}`]?.values;
    const count = metrics[`http_reqs{name:${name}}`]?.values.count ?? 0;
    if (!times || count === 0) return [];
    const failed = metrics[`http_req_failed{name:${name}}`]?.values.rate ?? 0;
    return [
      [
        name,
        String(count),
        ms(times.med),
        ms(times["p(95)"]),
        ms(times["p(99)"]),
        `${(failed * 100).toFixed(2)}%`,
        verdict(times["p(95)"], limit),
      ],
    ];
  });
  const table = [
    ["endpoint", "requests", "p50 ms", "p95 ms", "p99 ms", "failed", "p95 limit"],
    ...rows,
  ];
  const widths = table[0].map((_, i) => Math.max(...table.map((row) => row[i].length)));
  const line = (row) =>
    `| ${row.map((cell, i) => (i === 0 ? cell.padEnd(widths[i]) : cell.padStart(widths[i]))).join(" | ")} |`;
  const rule = `| ${widths.map((w, i) => (i === 0 ? "-".repeat(w) : `${"-".repeat(w - 1)}:`)).join(" | ")} |`;
  const total = metrics.http_reqs.values;
  const markdown = [
    `${users} users, ${duration} at full load: ${total.count} requests, ` +
      `${total.rate.toFixed(1)} per second, ${(metrics.http_req_failed.values.rate * 100).toFixed(2)}% failed`,
    "",
    line(table[0]),
    rule,
    ...table.slice(1).map(line),
    "",
  ].join("\n");
  return {
    stdout: `\n${markdown}\n`,
    "/results/summary.md": markdown,
    "/results/summary.json": JSON.stringify(data, null, 2),
  };
}
