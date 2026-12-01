import type { Metadata } from "next";
import Link from "next/link";
import { logGym } from "../actions";
import { ActionForm } from "@/components/ActionForm";
import { DeleteButton } from "@/components/DeleteButton";
import { MuscleBody } from "@/components/MuscleBody";
import { TrendChart } from "@/components/TrendChart";
import { Card, CardTitle, Empty, Field, Stat } from "@/components/ui";
import { getGymSessions, getWorkouts } from "@/lib/data";
import { addDays, num, shortDate, today } from "@/lib/format";
import { isMuscle, MUSCLES, muscleLoad, type Muscle } from "@/lib/muscles";
import { strength, weekly } from "@/lib/stats";

export const metadata: Metadata = { title: "Gym" };

const EXAMPLE = "Bench press 4x8 60kg\nIncline dumbbell press 3x10 22kg\nCable fly 3x12\nTricep pushdown 3x12 25kg";

export default async function Gym({ searchParams }: { searchParams: Promise<{ lift?: string; session?: string }> }) {
  const day = today();
  const [{ lift: wanted, session: picked }, rows, sessions] = await Promise.all([
    searchParams, getWorkouts(addDays(day, -89)), getGymSessions(addDays(day, -60)),
  ]);
  const week = weekly(rows, day);
  const session = sessions.find((s) => s.id === picked);
  const shown = session ? rows.filter((r) => r.session_id === session.id) : week.rows;
  const load = muscleLoad(shown);
  const worked = (Object.entries(load) as [Muscle, number][]).filter(([m]) => isMuscle(m)).sort((a, b) => b[1] - a[1]);
  const lifts = strength(rows);
  const lift = lifts.find((l) => l.name === wanted) ?? lifts[0];
  const full = session ? 4 : 10;

  return (
    <div className="grid grid-cols-1 items-start gap-4 lg:grid-cols-2">
      <div className="grid grid-cols-1 gap-4">
        <Card>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <CardTitle>{session ? `Session on ${shortDate(session.performed_on)}` : "Muscles worked this week"}</CardTitle>
            {session && <Link href="/workout" scroll={false} className="chip">Show this week</Link>}
          </div>
          <div className="mt-3">
            <MuscleBody load={load} full={full}
              label={`Body diagram. Worked: ${worked.map(([m, s]) => `${MUSCLES[m].label} ${num(s, 1)} sets`).join(", ") || "nothing yet"}.`} />
          </div>
          {worked.length ? (
            <ul className="mt-3 flex flex-wrap gap-2">
              {worked.map(([m, s]) => (
                <li key={m} className="chip gap-2">
                  <span aria-hidden className="size-2 rounded-full bg-[#45efd6]" style={{ opacity: 0.35 + 0.65 * Math.min(1, s / full) }} />
                  {MUSCLES[m].label} <span className="text-muted">{num(s, 1)}</span>
                </li>
              ))}
            </ul>
          ) : <Empty>Log a workout and the muscles it trains light up here.</Empty>}
          <p className="mt-3 text-xs text-muted">Brighter means more sets. Helper muscles count as half a set.</p>
        </Card>

        <Card>
          <CardTitle>Strength progress</CardTitle>
          {lift ? (
            <>
              <ul className="-mx-1 my-4 flex gap-2 overflow-x-auto p-1">
                {lifts.map((l) => (
                  <li key={l.name}>
                    <Link href={`/workout?lift=${encodeURIComponent(l.name)}`} scroll={false}
                      aria-current={l.name === lift.name ? "true" : undefined}
                      className={`chip ${l.name === lift.name ? "!border-cyan/60 !bg-cyan/15" : "text-muted"}`}>{l.name}</Link>
                  </li>
                ))}
              </ul>
              <TrendChart key={lift.name} points={lift.points} unit="kg" title={`Estimated one-rep max for ${lift.name}, last 90 days`} />
              <dl className="mt-4 grid grid-cols-2 gap-3 border-t border-white/8 pt-4">
                <Stat label="Current e1RM" value={`${num(lift.latest.value, 1)} kg`} />
                <Stat label="Best in 90 days" value={`${num(lift.peak, 1)} kg`} />
              </dl>
            </>
          ) : <Empty>Log exercises with a weight to see your strength trend.</Empty>}
        </Card>
      </div>

      <div className="grid grid-cols-1 gap-4">
        <Card>
          <div id="add" className="scroll-mt-6"><CardTitle>Add workout</CardTitle></div>
          <p className="mt-1 text-sm text-muted">One exercise per line, with sets x reps and weight.</p>
          <ActionForm action={logGym} submit="Analyse and save" className="mt-4 grid grid-cols-1 gap-3">
            <Field label="Workout">
              <textarea name="raw_text" required rows={6} maxLength={4000} placeholder={EXAMPLE} className="field resize-y leading-relaxed" />
            </Field>
            <Field label="Date"><input type="date" name="performed_on" required defaultValue={day} max={day} className="field" /></Field>
          </ActionForm>
        </Card>

        <Card>
          <div className="flex items-center justify-between gap-2">
            <CardTitle>Sessions</CardTitle>
            <span className="chip">{week.sets} sets in 7 days</span>
          </div>
          {sessions.length === 0 && <Empty>No sessions yet. Your logged workouts appear here; tap one to see its muscles.</Empty>}
          <ul className="mt-2 divide-y divide-white/8">
            {sessions.map((s) => {
              const items = rows.filter((r) => r.session_id === s.id);
              return (
                <li key={s.id} className={`flex items-start gap-3 py-3 ${s.id === picked ? "-mx-2 rounded-2xl bg-cyan/8 px-2" : ""}`}>
                  <Link href={`/workout?session=${s.id}`} scroll={false} className="min-w-0 flex-1">
                    <p className="font-semibold">{shortDate(s.performed_on)}</p>
                    <ul className="mt-1 space-y-0.5 text-sm text-muted">
                      {items.map((r) => (
                        <li key={r.id} className="break-words">
                          {r.exercise}: {r.sets} × {r.reps}{Number(r.weight_kg) > 0 ? ` at ${num(Number(r.weight_kg), 2)} kg` : ""}
                        </li>
                      ))}
                    </ul>
                  </Link>
                  <DeleteButton table="gym_sessions" id={s.id} name={`session on ${shortDate(s.performed_on)}`} />
                </li>
              );
            })}
          </ul>
        </Card>
      </div>
    </div>
  );
}
