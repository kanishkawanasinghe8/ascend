import type { Metadata } from "next";
import Link from "next/link";
import { addWorkout } from "../actions";
import { ActionForm } from "@/components/ActionForm";
import { DeleteButton } from "@/components/DeleteButton";
import { TrendChart } from "@/components/TrendChart";
import { Bar, Card, CardTitle, Empty, Field, PageHeader, Stat } from "@/components/ui";
import { getWorkouts } from "@/lib/data";
import { addDays, capitalize, num, shortDate, today } from "@/lib/format";
import { muscleFocus, strength, weekly } from "@/lib/stats";
import { MUSCLES } from "@/lib/types";

export const metadata: Metadata = { title: "Workout" };

export default async function WorkoutPage({ searchParams }: { searchParams: Promise<{ lift?: string | string[] }> }) {
  const day = today();
  const [{ lift: wanted }, rows] = await Promise.all([searchParams, getWorkouts(addDays(day, -89))]);
  const week = weekly(rows, day);
  const focus = muscleFocus(week.rows);
  const lifts = strength(rows);
  const lift = lifts.find((l) => l.name === wanted) ?? lifts[0];
  const recent = rows.filter((r) => r.performed_on >= addDays(day, -13));

  return (
    <>
      <PageHeader title="Workout"><span className="chip">{week.sets} sets in 7 days</span></PageHeader>
      <div className="grid grid-cols-1 items-start gap-4 lg:grid-cols-2">
        <div className="grid grid-cols-1 gap-4">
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
            ) : <Empty>Log a set with weight to start your strength trend.</Empty>}
          </Card>

          <Card>
            <CardTitle>Muscle focus this week</CardTitle>
            {focus.length === 0 && <Empty>No sets in the last 7 days.</Empty>}
            <ul className="mt-4 space-y-4">
              {focus.map((m) => (
                <li key={m.muscle}>
                  <div className="mb-1.5 flex justify-between text-sm">
                    <span>{capitalize(m.muscle)} ({m.share}%)</span><span className="text-muted">{m.sets} sets</span>
                  </div>
                  <Bar label={`${m.muscle} share of sets`} value={m.share} />
                </li>
              ))}
            </ul>
          </Card>
        </div>

        <div className="grid grid-cols-1 gap-4">
          <Card>
            <div id="add" className="scroll-mt-6"><CardTitle>Add exercise</CardTitle></div>
            <ActionForm action={addWorkout} submit="Add exercise" className="mt-4 grid grid-cols-6 gap-3" buttonClassName="btn btn-primary col-span-full">
              <Field label="Exercise" className="col-span-full">
                <input name="exercise" required maxLength={80} placeholder="Bench press" list="exercises" className="field" />
              </Field>
              <datalist id="exercises">{lifts.map((l) => <option key={l.name} value={l.name} />)}</datalist>
              <Field label="Muscle group" className="col-span-3">
                <select name="muscle_group" className="field" defaultValue="chest">
                  {MUSCLES.map((m) => <option key={m} value={m}>{capitalize(m)}</option>)}
                </select>
              </Field>
              <Field label="Date" className="col-span-3"><input type="date" name="performed_on" required defaultValue={day} max={day} className="field" /></Field>
              <Field label="Sets" className="col-span-2"><input type="number" inputMode="numeric" name="sets" required min={1} max={50} className="field" /></Field>
              <Field label="Reps" className="col-span-2"><input type="number" inputMode="numeric" name="reps" required min={1} max={200} className="field" /></Field>
              <Field label="Weight (kg)" className="col-span-2"><input type="number" inputMode="decimal" name="weight_kg" min={0} max={1000} step="any" className="field" /></Field>
            </ActionForm>
          </Card>

          <Card>
            <CardTitle>Last 14 days</CardTitle>
            {recent.length === 0 && <Empty>No exercises logged. Your sessions will appear here.</Empty>}
            <ul className="mt-2 divide-y divide-white/8">
              {recent.map((r) => (
                <li key={r.id} className="flex items-center gap-3 py-2.5">
                  <div className="min-w-0 flex-1">
                    <p className="break-words">{r.exercise}</p>
                    <p className="text-sm text-muted">{shortDate(r.performed_on)}, {r.sets} × {r.reps}{Number(r.weight_kg) > 0 ? ` at ${num(Number(r.weight_kg), 2)} kg` : ""}</p>
                  </div>
                  <DeleteButton table="workout_entries" id={r.id} name={r.exercise} />
                </li>
              ))}
            </ul>
          </Card>
        </div>
      </div>
    </>
  );
}
