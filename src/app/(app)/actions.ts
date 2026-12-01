"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { DEMO_MODE } from "@/lib/config";
import { getSession } from "@/lib/data";
import { choice, date, FieldError, number, text } from "@/lib/fields";
import { createClient } from "@/lib/supabase/server";
import { analyseExercises } from "@/lib/ai";
import { groupOf, parseLine, splitLines } from "@/lib/muscles";
import { today } from "@/lib/format";
import { AREAS, KINDS, MEALS, MUSCLES } from "@/lib/types";

export type FormState = { error?: string; savedAt?: number };

type Session = Awaited<ReturnType<typeof getSession>>;
type Result = PromiseLike<{ error: { message: string } | null }>;

/** Validates, writes, and refreshes every screen that shows the data. */
async function save(write: (session: Session) => Result): Promise<FormState> {
  if (DEMO_MODE) return { error: "This is sample data. Connect Supabase to save your own." };
  const session = await getSession();
  try {
    const { error } = await write(session);
    if (error) {
      console.error(error.message);
      return { error: "Could not save. Check your connection and try again." };
    }
  } catch (e) {
    if (e instanceof FieldError) return { error: e.message };
    throw e;
  }
  revalidatePath("/", "layout");
  return { savedAt: Date.now() };
}

export async function addFood(_: FormState, form: FormData) {
  return save(({ supabase }) =>
    supabase.from("food_entries").insert({
      eaten_on: date(form, "eaten_on", "a date"),
      meal: choice(form, "meal", "a meal", MEALS),
      name: text(form, "name", "the food name", 120),
      calories: number(form, "calories", "calories", { min: 0, max: 10000, integer: true }),
      protein_g: number(form, "protein_g", "protein", { min: 0, max: 1000, fallback: 0 }),
      carbs_g: number(form, "carbs_g", "carbs", { min: 0, max: 2000, fallback: 0 }),
      fat_g: number(form, "fat_g", "fat", { min: 0, max: 1000, fallback: 0 }),
    }),
  );
}

export async function addWorkout(_: FormState, form: FormData) {
  return save(({ supabase }) =>
    supabase.from("workout_entries").insert({
      performed_on: date(form, "performed_on", "a date"),
      exercise: text(form, "exercise", "the exercise name", 80),
      muscle_group: choice(form, "muscle_group", "a muscle group", MUSCLES),
      sets: number(form, "sets", "sets", { min: 1, max: 50, integer: true }),
      reps: number(form, "reps", "reps", { min: 1, max: 200, integer: true }),
      weight_kg: number(form, "weight_kg", "weight", { min: 0, max: 1000, fallback: 0 }),
    }),
  );
}

export async function addTransaction(_: FormState, form: FormData) {
  return save(({ supabase }) =>
    supabase.from("transactions").insert({
      occurred_on: date(form, "occurred_on", "a date"),
      kind: choice(form, "kind", "income or expense", KINDS),
      category: text(form, "category", "a category", 40),
      amount: number(form, "amount", "the amount", { min: 0.01, max: 999999999 }),
      note: text(form, "note", "the note", 200, false),
    }),
  );
}

export async function addTarget(_: FormState, form: FormData) {
  return save(({ supabase }) => {
    const start_value = number(form, "start_value", "the starting value", { fallback: 0 });
    const target_value = number(form, "target_value", "the target value");
    if (start_value === target_value) throw new FieldError("The target value must differ from the starting value.");
    return supabase.from("targets").insert({
      title: text(form, "title", "a title", 120),
      area: choice(form, "area", "an area", AREAS),
      start_value,
      current_value: start_value,
      target_value,
      unit: text(form, "unit", "the unit", 20, false),
      due_on: form.get("due_on") ? date(form, "due_on", "a due date") : null,
    });
  });
}

export async function updateTarget(_: FormState, form: FormData) {
  return save(({ supabase }) =>
    supabase.from("targets")
      .update({ current_value: number(form, "current_value", "the current value") })
      .eq("id", text(form, "id", "the target", 36)),
  );
}

export async function saveProfile(_: FormState, form: FormData) {
  return save(({ supabase, userId }) =>
    supabase.from("profiles").upsert({
      id: userId,
      display_name: text(form, "display_name", "your name", 60, false),
      calorie_goal: number(form, "calorie_goal", "the calorie goal", { min: 500, max: 10000, integer: true }),
      monthly_budget: number(form, "monthly_budget", "the monthly budget", { min: 0, max: 999999999, fallback: 0 }),
      sex: form.get("sex") ? choice(form, "sex", "male or female", ["male", "female"] as const) : null,
      height_cm: form.get("height_cm") ? number(form, "height_cm", "your height", { min: 100, max: 250 }) : null,
    }),
  );
}

const TABLES = ["food_entries", "workout_entries", "transactions", "targets", "gym_sessions", "body_stats"] as const;

export async function removeEntry(_: FormState, form: FormData) {
  return save(({ supabase }) =>
    supabase.from(choice(form, "table", "a record type", TABLES))
      .delete().eq("id", text(form, "id", "the record", 36)),
  );
}

export async function signOut() {
  if (!DEMO_MODE) {
    const supabase = await createClient();
    await supabase.auth.signOut({ scope: "local" });
  }
  redirect(DEMO_MODE ? "/" : "/login");
}

/** Saves a workout written as text, one exercise per line, and works out the muscles. */
export async function logGym(_: FormState, form: FormData): Promise<FormState> {
  if (DEMO_MODE) return { error: "This is sample data. Connect Supabase to save your own." };
  const { supabase } = await getSession();
  let performed_on: string, raw_text: string;
  try {
    performed_on = date(form, "performed_on", "a date");
    raw_text = text(form, "raw_text", "your workout", 4000);
  } catch (e) {
    if (e instanceof FieldError) return { error: e.message };
    throw e;
  }
  const lines = splitLines(raw_text);
  if (!lines.length) return { error: "Write at least one exercise, for example: Bench press 4x8 60kg" };

  const parsed = lines.map(parseLine);
  const unknown = parsed.map((p, i) => (p.recognised ? -1 : i)).filter((i) => i >= 0);
  const fromAi = await analyseExercises(unknown.map((i) => lines[i]));
  unknown.forEach((lineIndex, k) => {
    const hit = fromAi.get(k);
    if (hit && hit.primary.length) Object.assign(parsed[lineIndex], { primary: hit.primary, secondary: hit.secondary, recognised: true });
  });
  const exercises = parsed.filter((p) => p.recognised);
  if (!exercises.length) return { error: "No exercises recognised. Put one exercise per line, like: Squat 5x5 100kg" };

  const { data: session, error } = await supabase.from("gym_sessions")
    .insert({ performed_on, raw_text }).select("id").single();
  if (error || !session) {
    console.error(error?.message);
    return { error: "Could not save. Check your connection and try again." };
  }
  const { error: entriesError } = await supabase.from("workout_entries").insert(exercises.map((p) => ({
    session_id: session.id, performed_on, exercise: p.exercise, muscle_group: groupOf(p),
    sets: p.sets, reps: p.reps, weight_kg: p.weight_kg,
    primary_muscles: p.primary, secondary_muscles: p.secondary,
  })));
  if (entriesError) {
    console.error(entriesError.message);
    await supabase.from("gym_sessions").delete().eq("id", session.id);
    return { error: "Could not save. Check your connection and try again." };
  }
  revalidatePath("/", "layout");
  const skipped = parsed.length - exercises.length;
  return { savedAt: Date.now(), ...(skipped ? { error: `Saved. ${skipped} line${skipped > 1 ? "s were" : " was"} not recognised as exercises.` } : {}) };
}

/** Called by the step counter every few seconds; returns today's total. */
export async function syncSteps(day: string, steps: number) {
  if (DEMO_MODE || !Number.isInteger(steps) || steps <= 0 || steps > 5000) return null;
  if (!/^\d{4}-\d{2}-\d{2}$/.test(day) || Math.abs(Date.parse(day) - Date.parse(today())) > 2 * 86400000) return null;
  const { supabase } = await getSession();
  const { data, error } = await supabase.rpc("add_steps", { p_day: day, p_steps: steps });
  if (error) {
    console.error(error.message);
    return null;
  }
  return data as number;
}

export async function setSteps(_: FormState, form: FormData) {
  return save(({ supabase }) =>
    supabase.from("step_days").upsert({
      day: date(form, "day", "a date"),
      steps: number(form, "steps", "steps", { min: 0, max: 200000, integer: true }),
    }),
  );
}

export async function setStepGoal(_: FormState, form: FormData) {
  return save(({ supabase, userId }) =>
    supabase.from("profiles").upsert({
      id: userId, step_goal: number(form, "step_goal", "the step target", { min: 500, max: 100000, integer: true }),
    }),
  );
}

export async function saveBodyStat(_: FormState, form: FormData) {
  return save(({ supabase }) =>
    supabase.from("body_stats").upsert({
      measured_on: date(form, "measured_on", "a date"),
      weight_kg: number(form, "weight_kg", "your weight", { min: 20, max: 400 }),
      arm_cm: form.get("arm_cm") ? number(form, "arm_cm", "arm size", { min: 10, max: 80 }) : null,
      waist_cm: form.get("waist_cm") ? number(form, "waist_cm", "waist size", { min: 40, max: 250 }) : null,
    }, { onConflict: "user_id,measured_on" }),
  );
}

export async function addWater(_: FormState, form: FormData) {
  return save(async ({ supabase }) => {
    const day = date(form, "day", "a date");
    const change = number(form, "ml", "the amount", { min: -2000, max: 3000, integer: true });
    const { data } = await supabase.from("water_days").select("ml").eq("day", day).maybeSingle();
    return supabase.from("water_days").upsert({ day, ml: Math.min(20000, Math.max(0, (data?.ml ?? 0) + change)) });
  });
}

export async function clearChat(_: FormState) {
  return save(({ supabase, userId }) => supabase.from("chat_messages").delete().eq("user_id", userId));
}
