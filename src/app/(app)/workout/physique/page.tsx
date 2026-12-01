import type { Metadata } from "next";
import Link from "next/link";
import { addWater, saveBodyStat } from "../../actions";
import { ActionForm } from "@/components/ActionForm";
import { DeleteButton } from "@/components/DeleteButton";
import { MuscleBody } from "@/components/MuscleBody";
import { TrendChart } from "@/components/TrendChart";
import { Bar, Card, CardTitle, Empty, Field, Stat } from "@/components/ui";
import { bodyFat, fatLabel, proteinTarget, shape, waterTarget } from "@/lib/body";
import { getBodyStats, getFood, getProfile, getWater, getWorkouts } from "@/lib/data";
import { addDays, num, shortDate, today } from "@/lib/format";
import { muscleLoad } from "@/lib/muscles";
import { nutrition, weekly } from "@/lib/stats";

export const metadata: Metadata = { title: "Physique" };

export default async function Physique({ searchParams }: { searchParams: Promise<{ chart?: string }> }) {
  const day = today();
  const [{ chart = "weight" }, profile, stats, food, water, workouts] = await Promise.all([
    searchParams, getProfile(), getBodyStats(), getFood(day, day), getWater(day), getWorkouts(addDays(day, -6)),
  ]);
  const latest = stats[0];
  const previous = stats[1];
  const fat = latest ? bodyFat(profile.sex, Number(latest.weight_kg), latest.waist_cm && Number(latest.waist_cm)) : null;
  const protein = nutrition(food).protein;
  const trained = workouts.some((w) => w.performed_on === day);
  const proteinGoal = latest ? proteinTarget(Number(latest.weight_kg)) : null;
  const waterGoal = latest ? waterTarget(Number(latest.weight_kg), trained) : 2500;
  const body = latest ? shape(latest.arm_cm && Number(latest.arm_cm), latest.waist_cm && Number(latest.waist_cm)) : { arm: 1, waist: 1 };
  const due = !latest || latest.measured_on <= addDays(day, -7);

  const series = {
    weight: { label: "Weight", unit: "kg", pick: (s: (typeof stats)[number]) => Number(s.weight_kg) },
    waist: { label: "Waist", unit: "cm", pick: (s: (typeof stats)[number]) => (s.waist_cm === null ? null : Number(s.waist_cm)) },
    arm: { label: "Arm", unit: "cm", pick: (s: (typeof stats)[number]) => (s.arm_cm === null ? null : Number(s.arm_cm)) },
    fat: { label: "Body fat", unit: "%", pick: (s: (typeof stats)[number]) => bodyFat(profile.sex, Number(s.weight_kg), s.waist_cm && Number(s.waist_cm)) },
  } as const;
  const key = (chart in series ? chart : "weight") as keyof typeof series;
  const points = [...stats].reverse()
    .map((s) => ({ date: s.measured_on, value: series[key].pick(s) }))
    .filter((p): p is { date: string; value: number } => p.value !== null);

  const change = (a: number | null | undefined, b: number | null | undefined, unit: string) =>
    a == null || b == null ? null : `${a - b > 0 ? "+" : ""}${num(a - b, 1)} ${unit} since ${shortDate(previous!.measured_on)}`;

  return (
    <div className="grid grid-cols-1 items-start gap-4 lg:grid-cols-2">
      <div className="grid grid-cols-1 gap-4">
        <Card>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <CardTitle>Your body</CardTitle>
            {latest && <span className="chip">Measured {shortDate(latest.measured_on)}</span>}
          </div>
          <div className="mt-3">
            <MuscleBody load={muscleLoad(weekly(workouts, day).rows)} arm={body.arm} waist={body.waist}
              label="3D body shaped by your latest arm and waist measurements, with this week's trained muscles highlighted." />
          </div>
          <p className="mt-2 text-xs text-muted">Highlighted muscles are this week&apos;s training. In 3D, arm and waist thickness follow your measurements.</p>
          {latest ? (
            <dl className="mt-4 grid grid-cols-2 gap-x-3 gap-y-4 border-t border-white/8 pt-4">
              <div><Stat label="Weight" value={`${num(Number(latest.weight_kg), 1)} kg`} /><p className="text-xs text-muted">{change(Number(latest.weight_kg), previous && Number(previous.weight_kg), "kg")}</p></div>
              <div>
                <Stat label="Body fat (estimate)" value={fat !== null ? `${num(fat, 1)}%` : "Not enough data"} />
                <p className="text-xs text-muted">
                  {fat !== null && profile.sex ? fatLabel(profile.sex, fat) : profile.sex ? "Add your waist size" : <Link href="/profile" className="underline">Set your sex in profile</Link>}
                </p>
              </div>
              <div><Stat label="Arm" value={latest.arm_cm ? `${num(Number(latest.arm_cm), 1)} cm` : "None"} /><p className="text-xs text-muted">{change(latest.arm_cm && Number(latest.arm_cm), previous?.arm_cm && Number(previous.arm_cm), "cm")}</p></div>
              <div><Stat label="Waist" value={latest.waist_cm ? `${num(Number(latest.waist_cm), 1)} cm` : "None"} /><p className="text-xs text-muted">{change(latest.waist_cm && Number(latest.waist_cm), previous?.waist_cm && Number(previous.waist_cm), "cm")}</p></div>
            </dl>
          ) : <Empty>Add your first weekly check-in to see your stats and targets.</Empty>}
        </Card>

        {points.length > 1 && (
          <Card>
            <CardTitle>Trend</CardTitle>
            <ul className="my-4 flex flex-wrap gap-2">
              {(Object.keys(series) as (keyof typeof series)[]).map((k) => (
                <li key={k}>
                  <Link href={`/workout/physique?chart=${k}`} scroll={false} aria-current={k === key ? "true" : undefined}
                    className={`chip ${k === key ? "!border-cyan/60 !bg-cyan/15" : "text-muted"}`}>{series[k].label}</Link>
                </li>
              ))}
            </ul>
            <TrendChart key={key} points={points} unit={series[key].unit} title={`${series[key].label} by week`} />
          </Card>
        )}
      </div>

      <div className="grid grid-cols-1 gap-4">
        <Card>
          <CardTitle>Today&apos;s intake</CardTitle>
          <div className="mt-4 space-y-5">
            <div>
              <div className="mb-1.5 flex justify-between gap-3 text-sm">
                <span>Protein</span>
                <span className="text-muted tabular-nums">{num(protein)} {proteinGoal ? `of ${proteinGoal} g` : "g"}</span>
              </div>
              <Bar label="Protein eaten against target" value={proteinGoal ? (protein / proteinGoal) * 100 : 0} tone="mint" />
              <p className="mt-1.5 text-xs text-muted">
                {proteinGoal ? "Target is 1.8 g per kg of body weight. " : "Add your weight to get a target. "}
                <Link href="/calories#add" className="underline">Log food</Link> to count protein.
              </p>
            </div>
            <div>
              <div className="mb-1.5 flex justify-between gap-3 text-sm">
                <span>Water</span>
                <span className="text-muted tabular-nums">{num(water / 1000, 2)} of {num(waterGoal / 1000, 2)} L</span>
              </div>
              <Bar label="Water drunk against target" value={(water / waterGoal) * 100} />
              <div className="mt-3 grid grid-cols-3 gap-2">
                {[250, 500, -250].map((ml) => (
                  <ActionForm key={ml} action={addWater} submit={ml > 0 ? `+${ml} ml` : "Undo 250"} resetOnSave={false}
                    buttonClassName={`btn w-full !px-2 ${ml > 0 ? "btn-quiet" : "btn-quiet text-muted"}`}>
                    <input type="hidden" name="ml" value={ml} />
                    <input type="hidden" name="day" value={day} />
                  </ActionForm>
                ))}
              </div>
              <p className="mt-1.5 text-xs text-muted">About 35 ml per kg{trained ? ", plus 500 ml because you trained today" : ""}. Resets each day.</p>
            </div>
          </div>
        </Card>

        <Card>
          <div id="add" className="scroll-mt-6 flex flex-wrap items-center justify-between gap-2">
            <CardTitle>Weekly check-in</CardTitle>
            <span className={`chip ${due ? "!border-cyan/50 text-cyan" : "text-muted"}`}>{due ? "Due now" : `Next on ${shortDate(addDays(latest!.measured_on, 7))}`}</span>
          </div>
          <p className="mt-1 text-sm text-muted">Measure in the morning before eating. Same day again replaces that entry.</p>
          <ActionForm action={saveBodyStat} submit="Save check-in" className="mt-4 grid grid-cols-2 gap-3" buttonClassName="btn btn-primary col-span-full">
            <Field label="Weight (kg)"><input type="number" name="weight_kg" required min={20} max={400} step="0.1" inputMode="decimal" defaultValue={latest ? Number(latest.weight_kg) : undefined} className="field" /></Field>
            <Field label="Date"><input type="date" name="measured_on" required defaultValue={day} max={day} className="field" /></Field>
            <Field label="Arm (cm)"><input type="number" name="arm_cm" min={10} max={80} step="0.1" inputMode="decimal" className="field" /></Field>
            <Field label="Waist (cm)"><input type="number" name="waist_cm" min={40} max={250} step="0.1" inputMode="decimal" className="field" /></Field>
          </ActionForm>
        </Card>

        {stats.length > 0 && (
          <Card>
            <CardTitle>History</CardTitle>
            <ul className="mt-2 divide-y divide-white/8">
              {stats.slice(0, 12).map((s) => (
                <li key={s.id} className="flex items-center gap-3 py-2.5 text-sm">
                  <span className="w-16 text-muted">{shortDate(s.measured_on)}</span>
                  <span className="min-w-0 flex-1">
                    {num(Number(s.weight_kg), 1)} kg{s.arm_cm ? `, arm ${num(Number(s.arm_cm), 1)}` : ""}{s.waist_cm ? `, waist ${num(Number(s.waist_cm), 1)}` : ""}
                  </span>
                  <DeleteButton table="body_stats" id={s.id} name={`check-in on ${shortDate(s.measured_on)}`} />
                </li>
              ))}
            </ul>
          </Card>
        )}
      </div>
    </div>
  );
}
