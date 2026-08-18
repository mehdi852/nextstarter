"use client";

import { useMemo } from "react";

import { cn, formatNumber } from "@/lib/utils";
import type { SignupPoint } from "@/lib/admin";

const MONTHS = [
  "Jan", "Feb", "Mar", "Apr", "May", "Jun",
  "Jul", "Aug", "Sep", "Oct", "Nov", "Dec",
];

/**
 * Format a local `YYYY-MM-DD` key deterministically (no `Date`/`Intl`, so no
 * timezone or locale skew between server render and client hydration — the bars
 * carry date-only calendar keys, and re-parsing them through `new Date(str)`
 * would assume UTC and shift a day on the client).
 */
function formatDayKey(key: string, withYear: boolean): string {
  const [y, m, d] = key.split("-").map(Number);
  const label = `${MONTHS[(m ?? 1) - 1]} ${d}`;
  return withYear ? `${label}, ${y}` : label;
}

/**
 * Lightweight, dependency-free sign-ups bar chart (SVG). Renders one bar per day
 * over the supplied window, scaled to the peak day. Native `<title>` tooltips
 * keep it accessible and hydration-safe (no client state). Colors come from the
 * design tokens (brand ramp) so it tracks light/dark automatically.
 */
export function SignupsChart({
  data,
  className,
}: {
  data: SignupPoint[];
  className?: string;
}) {
  const { bars, max, total, baselineY, width, height, ticks } = useMemo(() => {
    const W = 720;
    const H = 200;
    const padX = 8;
    const padTop = 12;
    const padBottom = 24;
    const innerW = W - padX * 2;
    const innerH = H - padTop - padBottom;
    const n = Math.max(1, data.length);
    const slot = innerW / n;
    const barW = Math.max(2, slot * 0.62);
    const maxCount = Math.max(1, ...data.map((d) => d.count));
    const total = data.reduce((sum, d) => sum + d.count, 0);

    const bars = data.map((d, i) => {
      const h = (d.count / maxCount) * innerH;
      const x = padX + i * slot + (slot - barW) / 2;
      const y = padTop + (innerH - h);
      return { ...d, x, y, w: barW, h, index: i };
    });

    // ~5 evenly spaced x-axis date ticks.
    const tickCount = Math.min(5, data.length);
    const ticks = Array.from({ length: tickCount }, (_, k) => {
      const idx = Math.round((k / Math.max(1, tickCount - 1)) * (data.length - 1));
      const bar = bars[idx];
      return bar
        ? { x: bar.x + bar.w / 2, label: formatDayKey(bar.date, false) }
        : null;
    }).filter(Boolean) as Array<{ x: number; label: string }>;

    return {
      bars,
      max: maxCount,
      total,
      baselineY: padTop + innerH,
      width: W,
      height: H,
      ticks,
    };
  }, [data]);

  if (total === 0) {
    return (
      <div
        className={cn(
          "flex h-[200px] items-center justify-center rounded-lg border border-dashed text-sm text-muted-foreground",
          className,
        )}
      >
        No sign-ups in this period.
      </div>
    );
  }

  return (
    <div className={cn("w-full", className)}>
      <svg
        viewBox={`0 0 ${width} ${height}`}
        role="img"
        aria-label={`Sign-ups over the last ${data.length} days: ${total} total, peak ${max} in a day.`}
        className="w-full"
        preserveAspectRatio="none"
      >
        {/* baseline */}
        <line
          x1={0}
          y1={baselineY}
          x2={width}
          y2={baselineY}
          className="stroke-border"
          strokeWidth={1}
        />
        {bars.map((bar) => (
          <g key={bar.date}>
            <rect
              x={bar.x}
              y={bar.y}
              width={bar.w}
              height={Math.max(0, bar.h)}
              rx={2}
              className="fill-brand-500/85 transition-[fill] hover:fill-brand-600"
            >
              <title>
                {`${formatDayKey(bar.date, true)}: ${bar.count} sign-up${
                  bar.count === 1 ? "" : "s"
                }`}
              </title>
            </rect>
          </g>
        ))}
        {ticks.map((tick, i) => (
          <text
            key={i}
            x={tick.x}
            y={height - 6}
            textAnchor="middle"
            className="fill-muted-foreground text-[10px]"
          >
            {tick.label}
          </text>
        ))}
      </svg>
      <div className="mt-2 flex items-center justify-between text-xs text-muted-foreground">
        <span>{formatNumber(total)} total</span>
        <span>Peak {formatNumber(max)}/day</span>
      </div>
    </div>
  );
}
