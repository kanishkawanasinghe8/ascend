import { addDays } from "./format";
import { MUSCLES, type Food, type Target, type Transaction, type Workout } from "./types";

const sum = <T,>(rows: T[], pick: (row: T) => number) => rows.reduce((t, r) => t + pick(r), 0);

export function nutrition(rows: Food[]) {
  return {
    calories: sum(rows, (r) => r.calories),
    protein: sum(rows, (r) => Number(r.protein_g)),
    carbs: sum(rows, (r) => Number(r.carbs_g)),
    fat: sum(rows, (r) => Number(r.fat_g)),
  };
}

/** Estimated one-rep max (Epley formula). */
export function e1rm(weight: number, reps: number) {
  return reps <= 1 ? weight : weight * (1 + reps / 30);
}

export const volume = (rows: Workout[]) => sum(rows, (r) => r.sets * r.reps * Number(r.weight_kg));

/** This week (last 7 days) against the 7 days before it. */
export function weekly(rows: Workout[], day: string) {
  const start = addDays(day, -6);
  const prevStart = addDays(day, -13);
  const current = rows.filter((r) => r.performed_on >= start && r.performed_on <= day);
  const previous = rows.filter((r) => r.performed_on >= prevStart && r.performed_on < start);
  const now = volume(current);
  const before = volume(previous);
  return {
    rows: current,
    volume: now,
    sets: sum(current, (r) => r.sets),
    change: before > 0 ? ((now - before) / before) * 100 : null,
  };
}

export function muscleFocus(rows: Workout[]) {
  const total = sum(rows, (r) => r.sets);
  return MUSCLES.map((muscle) => {
    const sets = sum(rows.filter((r) => r.muscle_group === muscle), (r) => r.sets);
    return { muscle, sets, share: total ? Math.round((sets / total) * 100) : 0 };
  })
    .filter((m) => m.sets > 0)
    .sort((a, b) => b.sets - a.sets);
}

/** Best estimated 1RM per day for each weighted exercise, oldest first. */
export function strength(rows: Workout[]) {
  const byExercise = new Map<string, { name: string; days: Map<string, number> }>();
  for (const r of rows) {
    if (Number(r.weight_kg) <= 0) continue;
    const key = r.exercise.trim().toLowerCase();
    const item = byExercise.get(key) ?? { name: r.exercise.trim(), days: new Map() };
    const value = e1rm(Number(r.weight_kg), r.reps);
    item.days.set(r.performed_on, Math.max(item.days.get(r.performed_on) ?? 0, value));
    byExercise.set(key, item);
  }
  return [...byExercise.values()]
    .map(({ name, days }) => {
      const points = [...days].sort(([a], [b]) => a.localeCompare(b))
        .map(([date, value]) => ({ date, value: Math.round(value * 10) / 10 }));
      return {
        name, points,
        latest: points[points.length - 1],
        peak: Math.max(...points.map((p) => p.value)),
      };
    })
    .sort((a, b) => b.latest.date.localeCompare(a.latest.date) || b.points.length - a.points.length);
}

export function cashflow(rows: Transaction[]) {
  const income = sum(rows.filter((r) => r.kind === "income"), (r) => Number(r.amount));
  const expenses = rows.filter((r) => r.kind === "expense");
  const spent = sum(expenses, (r) => Number(r.amount));
  const categories = new Map<string, number>();
  for (const r of expenses) categories.set(r.category, (categories.get(r.category) ?? 0) + Number(r.amount));
  return {
    income, spent, balance: income - spent,
    categories: [...categories].map(([name, amount]) => ({ name, amount }))
      .sort((a, b) => b.amount - a.amount),
  };
}

/** 0 to 100. Works for targets that go up (savings) and down (body weight). */
export function progress(t: Target) {
  const span = Number(t.target_value) - Number(t.start_value);
  if (!span) return 0;
  const done = (Number(t.current_value) - Number(t.start_value)) / span;
  return Math.round(Math.min(1, Math.max(0, done)) * 100);
}

/** Plain rules over the person's own numbers; the most pressing one wins. */
export function insight(input: {
  day: string; calories: number; calorieGoal: number; spent: number; budget: number;
  volumeChange: number | null; weekSets: number; targets: Target[];
}) {
  const { day, calories, calorieGoal, spent, budget, volumeChange, weekSets, targets } = input;
  const overdue = targets.find((t) => t.due_on && t.due_on < day && progress(t) < 100);
  const [year, month, date] = day.split("-").map(Number);
  const monthShare = date / new Date(Date.UTC(year, month, 0)).getUTCDate();

  if (budget > 0 && spent > budget) return "You have passed this month's budget. Review your biggest spending category.";
  if (overdue) return `"${overdue.title}" is past its due date. Update its progress or set a new date.`;
  // The first week is skipped: rent and other fixed bills usually land early.
  if (date > 7 && budget > 0 && spent / budget > monthShare + 0.15) return "Spending is running ahead of the month. Slow down to stay inside your budget.";
  if (calories > calorieGoal) return "You are above today's calorie goal.";
  if (volumeChange !== null && volumeChange > 0) return `Training volume is up ${Math.round(volumeChange)}% on the week before. Keep the momentum.`;
  if (weekSets === 0) return "No training logged in the last 7 days. One short session restarts the streak.";
  if (calories === 0) return "Nothing logged for food today. Add your first meal to see where you stand.";
  return "You are on track. Keep logging so your trends stay accurate.";
}
