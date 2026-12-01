"use client";

import { Footprints, Pause, Play } from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";
import { syncSteps } from "@/app/(app)/actions";
import { today } from "@/lib/format";

type Status = "idle" | "counting" | "unsupported" | "denied";
type Motion = typeof DeviceMotionEvent & { requestPermission?: () => Promise<"granted" | "denied"> };

const RISE = 1.15;      // m/s² above the moving average that counts as a footfall
const REARM = 0.25;     // must drop back below this before the next one
const MIN_GAP = 260;    // ms; faster than this is shaking, not walking
const MAX_GAP = 2000;   // ms; slower than this ends a walking streak
const STREAK = 4;       // steps in a row before any are counted, to ignore single bumps

/** Counts steps from the phone's motion sensor while this screen is open. */
export function StepCounter({ initial, goal }: { initial: number; goal: number }) {
  const [saved, setSaved] = useState(initial);
  const [pending, setPending] = useState(0);
  const [status, setStatus] = useState<Status>("idle");
  const [cadence, setCadence] = useState(0);

  const s = useRef({ lp: 9.8, avg: 9.8, armed: true, last: 0, streak: 0, held: 0, unsynced: 0, day: today(), times: [] as number[] });
  const wake = useRef<WakeLockSentinel | null>(null);
  const savedRef = useRef(initial);

  const flush = useCallback(async () => {
    const st = s.current;
    const n = st.unsynced, day = st.day;
    if (!n) return;
    st.unsynced = 0;
    const total = await syncSteps(day, n).catch(() => null);
    if (total === null) { st.unsynced += n; return; }
    setPending((p) => Math.max(0, p - n));
    if (day === today()) { savedRef.current = total; setSaved(total); }
  }, []);

  const onMotion = useCallback((e: DeviceMotionEvent) => {
    const a = e.accelerationIncludingGravity;
    if (!a || a.x === null || a.y === null || a.z === null) return;
    const st = s.current;
    const mag = Math.hypot(a.x, a.y, a.z);
    st.lp += 0.3 * (mag - st.lp);
    st.avg += 0.02 * (mag - st.avg);
    const lift = st.lp - st.avg;
    const now = performance.now();

    if (st.armed && lift > RISE && now - st.last > MIN_GAP) {
      st.armed = false;
      st.streak = now - st.last > MAX_GAP ? 1 : st.streak + 1;
      st.last = now;
      const add = st.streak === STREAK ? STREAK : st.streak > STREAK ? 1 : 0;
      if (!add) return;
      const day = today();
      if (day !== st.day) { void flush(); st.day = day; savedRef.current = 0; setSaved(0); }
      st.unsynced += add;
      st.times.push(now);
      st.times = st.times.filter((t) => now - t < 10000);
      setPending((p) => p + add);
      setCadence(st.times.length >= 4 ? Math.round((st.times.length - 1) / ((now - st.times[0]) / 60000)) : 0);
    } else if (!st.armed && lift < REARM) {
      st.armed = true;
    }
    if (now - st.last > MAX_GAP && st.times.length) { st.times = []; setCadence(0); }
  }, [flush]);

  const lockScreen = async () => {
    try { wake.current = await navigator.wakeLock?.request("screen"); } catch { /* not supported or refused */ }
  };

  const start = async () => {
    if (typeof DeviceMotionEvent === "undefined" || !("ontouchstart" in window)) { setStatus("unsupported"); return; }
    const motion = DeviceMotionEvent as Motion;
    if (motion.requestPermission) {
      const answer = await motion.requestPermission().catch(() => "denied" as const);
      if (answer !== "granted") { setStatus("denied"); return; }
    }
    s.current.day = today();
    window.addEventListener("devicemotion", onMotion);
    await lockScreen();
    setStatus("counting");
  };

  const stop = useCallback(() => {
    window.removeEventListener("devicemotion", onMotion);
    wake.current?.release().catch(() => {});
    wake.current = null;
    setStatus("idle");
    setCadence(0);
    void flush();
  }, [onMotion, flush]);

  useEffect(() => {
    if (status !== "counting") return;
    const timer = setInterval(() => void flush(), 10000);
    const onVisible = () => (document.visibilityState === "visible" ? void lockScreen() : void flush());
    document.addEventListener("visibilitychange", onVisible);
    return () => { clearInterval(timer); document.removeEventListener("visibilitychange", onVisible); };
  }, [status, flush]);

  useEffect(() => () => {
    window.removeEventListener("devicemotion", onMotion);
    void flush();
  }, [onMotion, flush]);

  const total = saved + pending;
  const pct = Math.min(1, total / goal);
  const R = 88, C = 2 * Math.PI * R;
  const mode = cadence >= 140 ? "Running" : cadence > 0 ? "Walking" : status === "counting" ? "Waiting for movement" : null;

  return (
    <div className="flex flex-col items-center gap-5">
      <div className="relative size-56">
        <svg viewBox="0 0 200 200" className="size-full -rotate-90" aria-hidden>
          <circle cx="100" cy="100" r={R} fill="none" stroke="rgb(255 255 255 / 0.1)" strokeWidth="12" />
          <circle cx="100" cy="100" r={R} fill="none" stroke="#00d0f8" strokeWidth="12" strokeLinecap="round"
            strokeDasharray={C} strokeDashoffset={C * (1 - pct)} style={{ transition: "stroke-dashoffset .4s ease" }} />
        </svg>
        <div className="absolute inset-0 flex flex-col items-center justify-center" aria-live="polite">
          <Footprints aria-hidden className="mb-1 size-6 text-muted" strokeWidth={1.75} />
          <p className="text-5xl font-bold tracking-tight tabular-nums">{total.toLocaleString("en-US")}</p>
          <p className="text-sm text-muted">of {goal.toLocaleString("en-US")} steps</p>
        </div>
      </div>
      {mode && <p className="chip">{mode}{cadence ? `, ${cadence} steps a minute` : ""}</p>}
      {status === "counting" ? (
        <button type="button" onClick={stop} className="btn btn-quiet w-full max-w-xs"><Pause aria-hidden className="size-4" />Stop counting</button>
      ) : (
        <button type="button" onClick={start} className="btn btn-primary w-full max-w-xs"><Play aria-hidden className="size-4" />Start counting</button>
      )}
      <p className={`max-w-sm text-center text-sm ${status === "unsupported" || status === "denied" ? "text-alert" : "text-muted"}`}>
        {status === "unsupported" && "This device has no motion sensor. Open the app on your phone, or add steps by hand below."}
        {status === "denied" && "Motion access was refused. Allow Motion & Orientation for this site in your phone's settings, then try again."}
        {(status === "idle" || status === "counting") && "Counts while this screen stays open; the screen is kept awake. Keep your phone in a pocket or hand."}
      </p>
    </div>
  );
}
