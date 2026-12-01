"use client";

import { OrbitControls } from "@react-three/drei";
import { Canvas } from "@react-three/fiber";
import { useMemo, useRef, useState } from "react";
import { Color, type Group as ThreeGroup } from "three";
import type { OrbitControls as OrbitImpl } from "three-stdlib";
import { MUSCLES, type Load, type Muscle } from "@/lib/muscles";

type V3 = [number, number, number];
type Blob = { muscle: Muscle; pos: V3; scale: V3; rot?: V3 };

const SKIN = "#34474f";
const REST = new Color("#4f656e");
const HOT = new Color("#00d0f8");

/** Both sides of the body from the left-side numbers. */
const pair = (muscle: Muscle, [x, y, z]: V3, scale: V3, rot?: V3): Blob[] => [
  { muscle, pos: [x, y, z], scale, rot },
  { muscle, pos: [-x, y, z], scale, rot: rot && [rot[0], rot[1], -rot[2]] },
];

function blobs(arm: number): Blob[] {
  const a = arm;
  return [
    ...pair("chest", [0.085, 1.4, 0.095], [0.088, 0.062, 0.042]),
    ...pair("front_delts", [0.198, 1.455, 0.04], [0.052, 0.058, 0.044]),
    ...pair("side_delts", [0.228, 1.45, 0], [0.044, 0.062, 0.05]),
    ...pair("rear_delts", [0.198, 1.455, -0.042], [0.05, 0.056, 0.04]),
    ...pair("biceps", [0.252, 1.29, 0.034 * a], [0.038 * a, 0.09, 0.034 * a]),
    ...pair("triceps", [0.254, 1.31, -0.034 * a], [0.04 * a, 0.1, 0.034 * a]),
    ...pair("forearms", [0.27, 1.045, 0.004], [0.043 * a, 0.1, 0.043 * a]),
    ...[1.25, 1.18, 1.11].flatMap((y) => pair("abs", [0.034, y, 0.1], [0.03, 0.03, 0.02])),
    ...pair("obliques", [0.118, 1.16, 0.058], [0.036, 0.08, 0.04], [0, 0, 0.12]),
    { muscle: "traps", pos: [0, 1.49, -0.055], scale: [0.13, 0.062, 0.045] },
    ...pair("upper_back", [0.07, 1.37, -0.1], [0.07, 0.07, 0.03]),
    ...pair("lats", [0.122, 1.25, -0.074], [0.058, 0.13, 0.04], [0, 0, -0.18]),
    ...pair("lower_back", [0.034, 1.1, -0.088], [0.034, 0.07, 0.024]),
    ...pair("glutes", [0.074, 0.94, -0.083], [0.076, 0.076, 0.055]),
    ...pair("quads", [0.095, 0.72, 0.058], [0.064, 0.15, 0.048]),
    ...pair("adductors", [0.042, 0.76, 0.018], [0.032, 0.11, 0.04]),
    ...pair("hamstrings", [0.095, 0.68, -0.055], [0.06, 0.14, 0.045]),
    ...pair("calves", [0.09, 0.33, -0.038], [0.046, 0.1, 0.042]),
  ];
}

function Skin({ arm, waist }: { arm: number; waist: number }) {
  const m = <meshStandardMaterial color={SKIN} roughness={0.6} metalness={0.15} />;
  const limb = (x: number, y: number, r: number, len: number) => (
    <mesh position={[x, y, 0]}><capsuleGeometry args={[r, len, 8, 16]} />{m}</mesh>
  );
  return (
    <group>
      <mesh position={[0, 1.665, 0]}><sphereGeometry args={[0.105, 32, 32]} />{m}</mesh>
      <mesh position={[0, 1.54, 0]}><cylinderGeometry args={[0.05, 0.058, 0.1, 16]} />{m}</mesh>
      <mesh position={[0, 1.36, 0]} scale={[0.19, 0.2, 0.115]}><sphereGeometry args={[1, 32, 32]} />{m}</mesh>
      <mesh position={[0, 1.13, 0]} scale={[0.152 * waist, 0.17, 0.1 * waist]}><sphereGeometry args={[1, 32, 32]} />{m}</mesh>
      <mesh position={[0, 0.97, 0]} scale={[0.168 * Math.sqrt(waist), 0.1, 0.108 * Math.sqrt(waist)]}><sphereGeometry args={[1, 32, 32]} />{m}</mesh>
      {[1, -1].map((s) => (
        <group key={s}>
          {limb(0.25 * s, 1.3, 0.048 * arm, 0.22)}
          {limb(0.27 * s, 1.04, 0.04 * arm, 0.2)}
          <mesh position={[0.28 * s, 0.875, 0]}><sphereGeometry args={[0.042, 16, 16]} />{m}</mesh>
          {limb(0.092 * s, 0.7, 0.074, 0.3)}
          {limb(0.09 * s, 0.31, 0.052, 0.32)}
          <mesh position={[0.09 * s, 0.035, 0.04]}><boxGeometry args={[0.08, 0.06, 0.2]} />{m}</mesh>
        </group>
      ))}
    </group>
  );
}

export type BodyProps = {
  load: Load;
  /** Sets that count as fully worked. */
  full?: number;
  arm?: number;
  waist?: number;
  label: string;
};

export default function Body3D({ load, full = 10, arm = 1, waist = 1, label }: BodyProps) {
  const controls = useRef<OrbitImpl>(null);
  const figure = useRef<ThreeGroup>(null);
  const [hover, setHover] = useState<Muscle | null>(null);
  const shapes = useMemo(() => blobs(arm), [arm]);

  const turn = (angle: number) => {
    const c = controls.current;
    if (!c) return;
    c.setAzimuthalAngle(angle);
    c.update();
  };

  const color = (m: Muscle) => {
    const t = Math.min(1, (load[m] ?? 0) / full);
    return { color: REST.clone().lerp(HOT, t), glow: HOT.clone().multiplyScalar(t * 0.45) };
  };

  return (
    <div className="relative">
      <div role="img" aria-label={label} className="h-[380px] w-full cursor-grab touch-none active:cursor-grabbing sm:h-[440px]">
        <Canvas camera={{ position: [0, 0.95, 2.75], fov: 33 }} dpr={[1, 2]} gl={{ antialias: true, alpha: true }}>
          <hemisphereLight args={["#d8f6ff", "#0a1418", 1.1]} />
          <directionalLight position={[2, 3, 3]} intensity={1.8} />
          <directionalLight position={[-2.5, 2, -2]} intensity={1.6} color="#7fe9ff" />
          <directionalLight position={[2.5, 1, -2.5]} intensity={0.9} color="#2fe6b4" />
          <group ref={figure} position={[0, -0.12, 0]}>
            <Skin arm={arm} waist={waist} />
            {shapes.map((b, i) => {
              const c = color(b.muscle);
              return (
                <mesh key={i} position={b.pos} scale={b.scale} rotation={b.rot}
                  onPointerOver={(e) => { e.stopPropagation(); setHover(b.muscle); }}
                  onPointerOut={() => setHover(null)}>
                  <sphereGeometry args={[1, 24, 24]} />
                  <meshStandardMaterial color={c.color} emissive={c.glow} roughness={0.45} metalness={0.1} />
                </mesh>
              );
            })}
          </group>
          <OrbitControls ref={controls} target={[0, 0.82, 0]} enablePan={false} enableZoom={false} enableDamping={false}
            minPolarAngle={Math.PI / 2.4} maxPolarAngle={Math.PI / 1.75} rotateSpeed={0.8} />
        </Canvas>
      </div>
      <p aria-live="polite" className="pointer-events-none absolute top-0 left-0 text-sm">
        {hover ? <><span className="font-semibold">{MUSCLES[hover].label}</span> <span className="text-muted">{Math.round((load[hover] ?? 0) * 10) / 10} sets</span></> : <span className="text-muted">Drag to rotate</span>}
      </p>
      <div className="absolute top-0 right-0 flex gap-1.5">
        <button type="button" className="chip" onClick={() => turn(0)}>Front</button>
        <button type="button" className="chip" onClick={() => turn(Math.PI)}>Back</button>
      </div>
    </div>
  );
}
