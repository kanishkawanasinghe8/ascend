"use client";

import { useEffect, useRef, useState } from "react";

type Point = { date: string; value: number };

const H = 190, LEFT = 40, RIGHT = 10, TOP = 12, BOTTOM = 26;

const label = (date: string) =>
  new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short", timeZone: "UTC" })
    .format(new Date(`${date}T00:00:00Z`));

/** Single-series area chart with a hover, touch and arrow-key readout. */
export function TrendChart({ points, unit, title }: { points: Point[]; unit: string; title: string }) {
  const box = useRef<HTMLDivElement>(null);
  const [width, setWidth] = useState(320);
  const [active, setActive] = useState<number | null>(null);

  useEffect(() => {
    if (!box.current) return;
    const observer = new ResizeObserver(([entry]) => setWidth(entry.contentRect.width));
    observer.observe(box.current);
    return () => observer.disconnect();
  }, []);

  const values = points.map((p) => p.value);
  const low = Math.min(...values), high = Math.max(...values);
  // A "nice" gap between grid lines (0.5, 1, 2, 5, 10, ...) giving about three lines.
  const raw = Math.max((high - low) / 3, 0.1);
  const mag = 10 ** Math.floor(Math.log10(raw));
  const step = [1, 2, 5, 10].map((m) => m * mag).find((n) => n >= raw) ?? 10 * mag;
  const min = Math.max(0, Math.floor(low / step) * step - (low === high ? step : 0));
  const max = Math.max(min + step, Math.ceil(high / step) * step);
  const ticks = Array.from({ length: Math.round((max - min) / step) + 1 }, (_, i) => Math.round((min + i * step) * 100) / 100);

  const times = points.map((p) => Date.parse(`${p.date}T00:00:00Z`));
  const first = times[0], span = times[times.length - 1] - first;
  const x = (i: number) => LEFT + (span ? (times[i] - first) / span : 0.5) * (width - LEFT - RIGHT);
  const y = (v: number) => TOP + (1 - (v - min) / (max - min)) * (H - TOP - BOTTOM);

  const line = points.map((p, i) => `${i ? "L" : "M"}${x(i)},${y(p.value)}`).join("");
  const area = `${line}L${x(points.length - 1)},${H - BOTTOM}L${x(0)},${H - BOTTOM}Z`;
  const shown = Math.min(active ?? points.length - 1, points.length - 1);

  const pick = (clientX: number) => {
    const px = clientX - box.current!.getBoundingClientRect().left;
    let best = 0;
    points.forEach((_, i) => { if (Math.abs(x(i) - px) < Math.abs(x(best) - px)) best = i; });
    setActive(best);
  };

  return (
    <figure>
      <figcaption aria-live="polite" className="mb-2 text-sm text-muted">
        <span className="font-semibold text-snow">{points[shown].value} {unit}</span> on {label(points[shown].date)}
      </figcaption>
      <div ref={box} className="touch-pan-y">
        <svg width="100%" height={H} role="img" tabIndex={0} className="block overflow-visible rounded-lg"
          aria-label={`${title}. ${points.length} sessions, from ${points[0].value} to ${points[points.length - 1].value} ${unit}. Use arrow keys to read each one.`}
          onPointerMove={(e) => pick(e.clientX)} onPointerDown={(e) => pick(e.clientX)}
          onPointerLeave={() => setActive(null)}
          onKeyDown={(e) => {
            if (e.key !== "ArrowLeft" && e.key !== "ArrowRight") return;
            e.preventDefault();
            setActive(Math.max(0, Math.min(points.length - 1, shown + (e.key === "ArrowLeft" ? -1 : 1))));
          }}>
          <defs>
            <linearGradient id="trend-fill" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0" stopColor="#00d0f8" stopOpacity="0.45" />
              <stop offset="1" stopColor="#00d0f8" stopOpacity="0.02" />
            </linearGradient>
          </defs>
          {ticks.map((t) => (
            <g key={t}>
              <line x1={LEFT} x2={width - RIGHT} y1={y(t)} y2={y(t)} stroke="rgb(255 255 255 / 0.08)" />
              <text x={0} y={y(t) + 4} fontSize="11" fill="#8fa3ab">{t}</text>
            </g>
          ))}
          <path d={area} fill="url(#trend-fill)" />
          <path d={line} fill="none" stroke="#00d0f8" strokeWidth="2" strokeLinejoin="round" />
          {active !== null && <line x1={x(shown)} x2={x(shown)} y1={TOP} y2={H - BOTTOM} stroke="rgb(255 255 255 / 0.3)" />}
          <circle cx={x(shown)} cy={y(points[shown].value)} r="5" fill="#00d0f8" stroke="#0e171d" strokeWidth="2" />
          <text x={LEFT} y={H - 6} fontSize="11" fill="#8fa3ab">{label(points[0].date)}</text>
          {points.length > 1 && (
            <text x={width - RIGHT} y={H - 6} fontSize="11" fill="#8fa3ab" textAnchor="end">
              {label(points[points.length - 1].date)}
            </text>
          )}
        </svg>
      </div>
    </figure>
  );
}
