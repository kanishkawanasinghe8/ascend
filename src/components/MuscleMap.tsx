import { BACK, FRONT, musclesOf, SILHOUETTE } from "@/lib/anatomy";
import { MUSCLES, type Load, type Muscle } from "@/lib/muscles";

const ON = [0x45, 0xef, 0xd6];
const OFF = [0x24, 0x34, 0x3b];
// Solid colours (not transparency), so the outline underneath never shows through.
const mix = (t: number) => `rgb(${OFF.map((o, i) => Math.round(o + (ON[i] - o) * t)).join(" ")})`;

function Figure({ shapes, x, label, load, full }: { shapes: typeof FRONT; x: number; label: string; load: Load; full: number }) {
  const sets = (ms: Muscle[]) => Math.max(...ms.map((m) => load[m] ?? 0));
  const fill = (ms: Muscle[]) => {
    const t = Math.min(1, sets(ms) / full);
    return mix(t ? 0.45 + 0.55 * t : 0);
  };
  const half = (mirror: boolean) => (
    <g transform={mirror ? "translate(200 0) scale(-1 1)" : undefined}>
      {shapes.map((s, i) => {
        const ms = musclesOf(s);
        const f = fill(ms);
        return (
          <path key={i} d={s.d} fill={f} stroke="#0b1418" strokeWidth={1.2} strokeLinejoin="round">
            <title>{ms.map((m) => `${MUSCLES[m].label}: ${Math.round((load[m] ?? 0) * 10) / 10} sets`).join(", ")}</title>
          </path>
        );
      })}
    </g>
  );
  return (
    <g transform={`translate(${x} 0)`}>
      {/* Outline: the silhouette drawn thicker in a light tone, then filled on top. */}
      <g filter="url(#outline)">
        {[false, true].map((m) => (
          <g key={String(m)} transform={m ? "translate(200 0) scale(-1 1)" : undefined}>
            {SILHOUETTE.map((d, i) => <path key={i} d={d} fill="#121c21" />)}
          </g>
        ))}
      </g>
      {half(false)}
      {half(true)}
      <text x={100} y={458} textAnchor="middle" fontSize={13} fill="#8fa3ab">{label}</text>
    </g>
  );
}

/** Front and back muscle diagram; brighter muscles had more sets. */
export function MuscleMap({ load, full = 10, label }: { load: Load; full?: number; label: string }) {
  return (
    <svg viewBox="0 0 440 468" role="img" aria-label={label} className="mx-auto block h-auto w-full max-w-md">
      <defs>
        <filter id="outline" x="-10%" y="-5%" width="120%" height="110%">
          <feMorphology in="SourceAlpha" operator="dilate" radius="1.3" result="grown" />
          <feFlood floodColor="#b9c8cd" floodOpacity="0.75" />
          <feComposite in2="grown" operator="in" result="edge" />
          <feMerge><feMergeNode in="edge" /><feMergeNode in="SourceGraphic" /></feMerge>
        </filter>
        <radialGradient id="map-bg" cx="50%" cy="45%" r="60%">
          <stop offset="0" stopColor="#1b2b31" />
          <stop offset="1" stopColor="#1b2b31" stopOpacity="0" />
        </radialGradient>
      </defs>
      <rect x="0" y="0" width="440" height="468" fill="url(#map-bg)" />
      <Figure shapes={FRONT} x={10} label="Front" load={load} full={full} />
      <Figure shapes={BACK} x={230} label="Back" load={load} full={full} />
    </svg>
  );
}
