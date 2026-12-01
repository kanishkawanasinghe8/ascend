"use client";

import dynamic from "next/dynamic";
import type { BodyProps } from "./Body3D";

// The 3D engine is large, so it loads after the rest of the screen.
const Body3D = dynamic(() => import("./Body3D"), {
  ssr: false,
  loading: () => <div className="grid h-[380px] place-items-center text-sm text-muted sm:h-[440px]">Loading 3D body</div>,
});

export function MuscleBody(props: BodyProps) {
  return <Body3D {...props} />;
}
