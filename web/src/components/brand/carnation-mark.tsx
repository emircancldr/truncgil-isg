import type { CSSProperties, SVGProps } from "react";

import { cn } from "@/lib/utils";

/**
 * The Trunçgil carnation: four petals (two red, two orange) on a dark calyx and stem, taken
 * from the company logo. With `animated` the stem grows, the petals bloom one after another and
 * then sway gently; `prefers-reduced-motion` turns the motion off (globals.css).
 */
const PETALS = [
  {
    d: "M267 343c-35,-74 -70,-147 -105,-221 -78,-111 -215,14 -141,108 68,54 125,101 193,154 35,-6 49,-23 53,-41z",
    fill: "var(--brand-red)",
    from: "-28deg",
    sway: "-2.5deg",
  },
  {
    d: "M324 325c-6,-62 -27,-183 -29,-229 -11,-155 -184,-106 -119,30 34,68 59,142 97,215 21,5 47,-4 51,-16z",
    fill: "var(--brand-red)",
    from: "-14deg",
    sway: "-1.5deg",
  },
  {
    d: "M373 331c14,-60 37,-145 50,-189 11,-104 -103,-149 -115,-85 -3,24 0,60 5,102 6,51 14,108 18,164 12,15 33,17 42,8z",
    fill: "var(--brand-orange)",
    from: "12deg",
    sway: "1.5deg",
  },
  {
    d: "M412 365l71 -101c31,-55 -18,-183 -45,-109 -2,4 -49,148 -58,177 0,29 24,38 32,33z",
    fill: "var(--brand-orange)",
    from: "26deg",
    sway: "2.5deg",
  },
] as const;

const STEM =
  "M272 346c23,3 47,-1 56,-19 14,18 38,18 47,7 0,23 11,36 32,39 -10,15 -27,33 -36,4 -10,49 -19,81 -29,130 -10,5 -18,6 -29,0 -5,-45 -11,-74 -16,-120 -18,33 -45,31 -78,2 9,-4 44,-6 53,-43z";

/** Where the petals meet the calyx: they open from here. */
const ORIGIN = "330px 350px";

export type CarnationMarkProps = SVGProps<SVGSVGElement> & {
  animated?: boolean;
  /** Seconds before the bloom starts, to line it up with other motion on the page. */
  delay?: number;
};

export function CarnationMark({
  animated = true,
  delay = 0,
  className,
  ...props
}: CarnationMarkProps) {
  return (
    <svg
      viewBox="0 0 490 512"
      role="img"
      aria-hidden={props["aria-label"] ? undefined : true}
      className={cn("shrink-0 overflow-visible", className)}
      {...props}
    >
      <path
        d={STEM}
        fill="var(--brand-ink)"
        style={
          animated
            ? {
                transformBox: "view-box",
                transformOrigin: "300px 330px",
                animation: `stem-grow 520ms cubic-bezier(0.22, 1, 0.36, 1) ${delay}s both`,
              }
            : undefined
        }
      />
      {PETALS.map((petal, i) => (
        <g
          key={petal.d}
          style={
            animated
              ? ({
                  transformBox: "view-box",
                  transformOrigin: ORIGIN,
                  "--petal-sway": petal.sway,
                  animation: `petal-sway 6s ease-in-out ${delay + 1.6 + i * 0.35}s infinite`,
                } as CSSProperties)
              : undefined
          }
        >
          <path
            d={petal.d}
            fill={petal.fill}
            style={
              animated
                ? ({
                    transformBox: "view-box",
                    transformOrigin: ORIGIN,
                    "--petal-from": petal.from,
                    animation: `petal-bloom 900ms cubic-bezier(0.34, 1.56, 0.64, 1) ${
                      delay + 0.25 + i * 0.12
                    }s both`,
                  } as CSSProperties)
                : undefined
            }
          />
        </g>
      ))}
    </svg>
  );
}
