import type { Metadata } from "next";
import { setStepGoal, setSteps } from "../../actions";
import { ActionForm } from "@/components/ActionForm";
import { StepCounter } from "@/components/StepCounter";
import { Bar, Card, CardTitle, Field, Stat } from "@/components/ui";
import { getProfile, getSteps } from "@/lib/data";
import { addDays, num, shortDate, today } from "@/lib/format";

export const metadata: Metadata = { title: "Steps" };

export default async function Steps() {
  const day = today();
  const [profile, rows] = await Promise.all([getProfile(), getSteps(addDays(day, -6))]);
  const goal = profile.step_goal;
  const todays = rows.find((r) => r.day === day)?.steps ?? 0;
  const week = Array.from({ length: 7 }, (_, i) => {
    const date = addDays(day, -i);
    return { date, steps: rows.find((r) => r.day === date)?.steps ?? 0 };
  });
  const average = Math.round(week.reduce((t, d) => t + d.steps, 0) / 7);
  const hit = week.filter((d) => d.steps >= goal).length;

  return (
    <div className="grid grid-cols-1 items-start gap-4 lg:grid-cols-2">
      <Card className="py-8">
        <StepCounter key={`${day}-${todays}`} initial={todays} goal={goal} />
      </Card>

      <div className="grid grid-cols-1 gap-4">
        <Card>
          <CardTitle>Last 7 days</CardTitle>
          <dl className="mt-4 grid grid-cols-2 gap-3">
            <Stat label="Daily average" value={num(average)} />
            <Stat label="Target reached" value={`${hit} of 7 days`} />
          </dl>
          <ul className="mt-5 space-y-3">
            {week.map((d) => (
              <li key={d.date} className="grid grid-cols-[3.75rem_1fr_4.5rem] items-center gap-3 text-sm">
                <span className="text-muted">{d.date === day ? "Today" : shortDate(d.date)}</span>
                <Bar label={`Steps on ${shortDate(d.date)}`} value={(d.steps / goal) * 100} tone={d.steps >= goal ? "mint" : "cyan"} />
                <span className="text-right tabular-nums">{num(d.steps)}</span>
              </li>
            ))}
          </ul>
        </Card>

        <Card>
          <CardTitle>Daily target</CardTitle>
          <ActionForm action={setStepGoal} submit="Save target" resetOnSave={false} className="mt-4 grid grid-cols-[1fr_auto] items-end gap-2" buttonClassName="btn btn-quiet">
            <Field label="Steps a day"><input type="number" name="step_goal" required min={500} max={100000} step={500} defaultValue={goal} inputMode="numeric" className="field" /></Field>
          </ActionForm>
        </Card>

        <Card>
          <CardTitle>Enter steps by hand</CardTitle>
          <p className="mt-1 text-sm text-muted">Use your phone&apos;s health app or watch total. This replaces the count for that day.</p>
          <ActionForm action={setSteps} submit="Save steps" className="mt-4 grid grid-cols-2 gap-3" buttonClassName="btn btn-quiet col-span-full">
            <Field label="Steps"><input type="number" name="steps" required min={0} max={200000} inputMode="numeric" className="field" /></Field>
            <Field label="Date"><input type="date" name="day" required defaultValue={day} max={day} className="field" /></Field>
          </ActionForm>
        </Card>
      </div>
    </div>
  );
}
