import type { Metadata } from "next";
import { addFood } from "../actions";
import { ActionForm } from "@/components/ActionForm";
import { DeleteButton } from "@/components/DeleteButton";
import { MealBuilder } from "@/components/MealBuilder";
import { Bar, Card, CardTitle, Empty, Field, PageHeader, Stat } from "@/components/ui";
import { getFood, getProfile } from "@/lib/data";
import { addDays, capitalize, num, shortDate, today } from "@/lib/format";
import { nutrition } from "@/lib/stats";
import { MEALS } from "@/lib/types";

export const metadata: Metadata = { title: "Calories" };

export default async function Calories() {
  const day = today();
  const [profile, rows] = await Promise.all([getProfile(), getFood(addDays(day, -6), day)]);
  const todays = rows.filter((r) => r.eaten_on === day);
  const total = nutrition(todays);
  const left = profile.calorie_goal - total.calories;
  const history = Array.from({ length: 7 }, (_, i) => {
    const date = addDays(day, -i);
    return { date, calories: nutrition(rows.filter((r) => r.eaten_on === date)).calories };
  });

  return (
    <>
      <PageHeader title="Calories"><span className="chip">Goal {num(profile.calorie_goal)} kcal</span></PageHeader>
      <div className="grid grid-cols-1 items-start gap-4 lg:grid-cols-2">
        <div className="grid grid-cols-1 gap-4">
          <Card>
            <p className="text-5xl font-bold tracking-tight">{num(Math.abs(left))}</p>
            <p className="mb-4 text-muted">{left >= 0 ? "kcal left today" : "kcal over today's goal"}</p>
            <Bar label="Share of calorie goal eaten" value={(total.calories / profile.calorie_goal) * 100} tone={left >= 0 ? "cyan" : "alert"} />
            <dl className="mt-5 grid grid-cols-3 gap-3">
              <Stat label="Protein" value={`${num(total.protein)} g`} />
              <Stat label="Carbs" value={`${num(total.carbs)} g`} />
              <Stat label="Fat" value={`${num(total.fat)} g`} />
            </dl>
          </Card>

          <Card>
            <CardTitle>Today&apos;s food</CardTitle>
            {todays.length === 0 && <Empty>Nothing logged yet. Add what you ate to start today&apos;s count.</Empty>}
            {MEALS.map((meal) => {
              const items = todays.filter((r) => r.meal === meal);
              if (!items.length) return null;
              return (
                <div key={meal} className="mt-4">
                  <h3 className="text-sm font-semibold text-muted">{capitalize(meal)}</h3>
                  <ul className="divide-y divide-white/8">
                    {items.map((r) => (
                      <li key={r.id} className="flex items-center gap-3 py-2">
                        <span className="min-w-0 flex-1 break-words">{r.name}</span>
                        <span className="text-sm text-muted tabular-nums">{num(r.calories)} kcal</span>
                        <DeleteButton table="food_entries" id={r.id} name={r.name} />
                      </li>
                    ))}
                  </ul>
                </div>
              );
            })}
          </Card>
        </div>

        <div className="grid grid-cols-1 gap-4">
          <Card>
            <div id="add" className="scroll-mt-6"><CardTitle>Add a meal</CardTitle></div>
            <p className="mt-1 text-sm text-muted">Type each food and its weight. The app works out calories, protein, carbs and fat.</p>
            <MealBuilder day={day} />
            <details className="mt-5 border-t border-white/8 pt-4">
              <summary className="text-sm font-semibold text-muted hover:text-snow">Enter the numbers yourself</summary>
              <ActionForm action={addFood} submit="Add food" className="mt-4 grid grid-cols-6 gap-3" buttonClassName="btn btn-quiet col-span-full">
                <Field label="Food" className="col-span-full"><input name="name" required maxLength={120} placeholder="Protein bar" className="field" /></Field>
                <Field label="Meal" className="col-span-3">
                  <select name="meal" className="field" defaultValue="snack">
                    {MEALS.map((m) => <option key={m} value={m}>{capitalize(m)}</option>)}
                  </select>
                </Field>
                <Field label="Date" className="col-span-3"><input type="date" name="eaten_on" required defaultValue={day} max={day} className="field" /></Field>
                <Field label="Calories (kcal)" className="col-span-full"><input type="number" inputMode="numeric" name="calories" required min={0} max={10000} step={1} className="field" /></Field>
                <Field label="Protein (g)" className="col-span-2"><input type="number" inputMode="decimal" name="protein_g" min={0} step="any" className="field" /></Field>
                <Field label="Carbs (g)" className="col-span-2"><input type="number" inputMode="decimal" name="carbs_g" min={0} step="any" className="field" /></Field>
                <Field label="Fat (g)" className="col-span-2"><input type="number" inputMode="decimal" name="fat_g" min={0} step="any" className="field" /></Field>
              </ActionForm>
            </details>
          </Card>

          <Card>
            <CardTitle>Last 7 days</CardTitle>
            <ul className="mt-4 space-y-3">
              {history.map((h) => (
                <li key={h.date} className="grid grid-cols-[3.75rem_1fr_5rem] items-center gap-3 text-sm">
                  <span className="text-muted">{shortDate(h.date)}</span>
                  <Bar label={`Calories on ${shortDate(h.date)}`} value={(h.calories / profile.calorie_goal) * 100} tone={h.calories > profile.calorie_goal ? "alert" : "cyan"} />
                  <span className="text-right tabular-nums">{h.calories ? num(h.calories) : "None"}</span>
                </li>
              ))}
            </ul>
          </Card>
        </div>
      </div>
    </>
  );
}
