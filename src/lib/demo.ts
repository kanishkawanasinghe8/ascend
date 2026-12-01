import { addDays } from "./format";
import type { BodyStat, Food, Profile, StepDay, Target, Transaction, Workout } from "./types";

/** Invented sample data, shown only while Supabase is not connected. */
export function demo(day: string) {
  const profile: Profile = { display_name: "Alex", calorie_goal: 2400, monthly_budget: 150000, sex: "male", height_cm: 176, step_goal: 8000 };

  const food: Food[] = [
    { id: "f1", eaten_on: day, meal: "breakfast", name: "Oats, banana and milk", calories: 430, protein_g: 18, carbs_g: 68, fat_g: 10 },
    { id: "f2", eaten_on: day, meal: "lunch", name: "Rice, chicken curry and greens", calories: 720, protein_g: 42, carbs_g: 84, fat_g: 22 },
    { id: "f3", eaten_on: day, meal: "snack", name: "Yoghurt and peanuts", calories: 260, protein_g: 14, carbs_g: 16, fat_g: 15 },
  ];

  const plan = [
    ["Bench press", "chest", 4, 8, 60], ["Lat pulldown", "back", 4, 10, 50],
    ["Squat", "legs", 4, 6, 80], ["Shoulder press", "shoulders", 3, 8, 30],
    ["Barbell curl", "arms", 3, 10, 25],
  ] as const;
  const workouts: Workout[] = [];
  for (let week = 11; week >= 0; week--) {
    plan.forEach(([exercise, muscle_group, sets, reps, weight], i) => {
      const performed_on = addDays(day, -(week * 7 + (i % 5)));
      workouts.push({
        id: `w${week}-${i}`, performed_on, session_id: `s-${performed_on}`,
        exercise, muscle_group, sets: week === 0 && i < 2 ? sets + 1 : sets, reps,
        weight_kg: weight + (11 - week) * (i === 2 ? 2 : 1) - (week % 4 === 1 ? 1.5 : 0),
      });
    });
  }

  // Dates stay inside the current month so the monthly view is never empty.
  const inMonth = (back: number) => {
    const d = addDays(day, -back);
    return d.slice(0, 7) === day.slice(0, 7) ? d : day;
  };
  const transactions: Transaction[] = [
    { id: "t1", occurred_on: inMonth(0), kind: "income", category: "Salary", amount: 220000, note: "" },
    { id: "t2", occurred_on: inMonth(0), kind: "expense", category: "Rent", amount: 55000, note: "" },
    { id: "t3", occurred_on: inMonth(1), kind: "expense", category: "Food", amount: 18400, note: "Groceries" },
    { id: "t4", occurred_on: inMonth(2), kind: "expense", category: "Transport", amount: 7200, note: "Fuel" },
    { id: "t5", occurred_on: inMonth(3), kind: "expense", category: "Gym", amount: 6000, note: "" },
  ];

  const targets: Target[] = [
    { id: "g1", title: "Build an emergency fund", area: "money", start_value: 0, current_value: 185000, target_value: 500000, unit: "LKR", due_on: addDays(day, 180) },
    { id: "g2", title: "Bench press 80 kg", area: "fitness", start_value: 60, current_value: 71, target_value: 80, unit: "kg", due_on: addDays(day, 90) },
    { id: "g3", title: "Read 12 books", area: "personal", start_value: 0, current_value: 9, target_value: 12, unit: "books", due_on: addDays(day, 30) },
  ];

  const steps: StepDay[] = Array.from({ length: 7 }, (_, i) => ({ day: addDays(day, -i), steps: [5320, 9150, 7400, 10230, 6880, 8410, 4120][i] }));
  const body: BodyStat[] = Array.from({ length: 8 }, (_, i) => ({
    id: `b${i}`, measured_on: addDays(day, -i * 7), weight_kg: Math.round((78.4 + i * 0.35) * 10) / 10,
    arm_cm: Math.round((35.5 - i * 0.15) * 10) / 10, waist_cm: Math.round((84 + i * 0.4) * 10) / 10,
  }));
  const water = 1500;

  return { profile, food, workouts, transactions, targets, steps, body, water };
}
