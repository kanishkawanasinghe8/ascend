"use client";

import dynamic from "next/dynamic";
import { useState } from "react";
import type { BodyProps } from "./Body3D";
import { MuscleMap } from "./MuscleMap";

// The 3D engine is large, so it only loads when someone opens the 3D view.
const Body3D = dynamic(() => import("./Body3D"), {
  ssr: false,
  loading: () => <div className="grid h-[380px] place-items-center text-sm text-muted sm:h-[440px]">Loading 3D body</div>,
});

/** Front and back muscle map, with an optional rotating 3D view. */
export function MuscleBody(props: BodyProps) {
  const [view, setView] = useState<"map" | "3d">("map");
  return (
    <div>
      <div role="group" aria-label="Body view" className="mb-2 flex justify-end gap-1.5">
        {(["map", "3d"] as const).map((v) => (
          <button key={v} type="button" onClick={() => setView(v)} aria-pressed={view === v}
            className={`chip ${view === v ? "!border-cyan/60 !bg-cyan/15" : "text-muted"}`}>
            {v === "map" ? "Front and back" : "3D"}
          </button>
        ))}
      </div>
      {view === "map" ? <MuscleMap load={props.load} full={props.full} label={props.label} /> : <Body3D {...props} />}
    </div>
  );
}
