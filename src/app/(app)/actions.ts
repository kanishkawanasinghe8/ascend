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

export type MealItem = {
  name: string; grams: number; calories: number; protein_g: number; carbs_g: number; fat_g: number;
  source: "table" | "ai" | "none"; matched?: string;
};

const foodSchema = {
  type: "object", additionalProperties: false, required: ["items"],
  properties: {
    items: {
      type: "array",
      items: {
        type: "object", additionalProperties: false,
        required: ["index", "known", "kcal", "protein", "carbs", "fat"],
        properties: {
          index: { type: "integer" }, known: { type: "boolean" },
          kcal: { type: "number" }, protein: { type: "number" }, carbs: { type: "number" }, fat: { type: "number" },
        },
      },
    },
  },
};

/** Works out nutrition for each food and weight: built-in table first, then the AI for anything else. */
export async function estimateMeal(items: { name: string; grams: number }[]): Promise<{ items?: MealItem[]; error?: string }> {
  if (!DEMO_MODE) await getSession(); // signed-in only: the AI lookup uses your quota
  const clean = items
    .map((i) => ({ name: String(i.name ?? "").trim().slice(0, 100), grams: Number(i.grams) }))
    .filter((i) => i.name);
  if (!clean.length) return { error: "Add at least one food with its weight." };
  if (clean.length > 20) return { error: "Add up to 20 foods at a time." };
  const bad = clean.find((i) => !Number.isFinite(i.grams) || i.grams <= 0 || i.grams > 5000);
  if (bad) return { error: `Enter the weight of "${bad.name}" in grams.` };

  const { lookupFood, scale } = await import("@/lib/foods");
  const result: MealItem[] = clean.map((i) => {
    const hit = lookupFood(i.name);
    return hit
      ? { ...i, ...scale(hit, i.grams), source: "table", matched: hit.name }
      : { ...i, calories: 0, protein_g: 0, carbs_g: 0, fat_g: 0, source: "none" };
  });

  const unknown = result.map((r, i) => (r.source === "none" ? i : -1)).filter((i) => i >= 0);
  const { AI_ENABLED, askJson } = await import("@/lib/ai");
  if (unknown.length && AI_ENABLED && !DEMO_MODE) {
    try {
      const raw = await askJson(
        "You are a nutrition database. For each numbered food, give typical values per 100 g as eaten (cooked if usually cooked; for Sri Lankan dishes use typical home recipes). Set known=false if it is not a food.",
        unknown.map((i, k) => `${k}. ${result[i].name}`).join("\n"),
        foodSchema,
      );
      const parsed = JSON.parse(raw) as { items?: { index: number; known: boolean; kcal: number; protein: number; carbs: number; fat: number }[] };
      for (const a of parsed.items ?? []) {
        const at = unknown[a.index];
        if (at === undefined || !a.known || !(a.kcal >= 0 && a.kcal <= 950)) continue;
        const { scale: s } = await import("@/lib/foods");
        Object.assign(result[at], s({ name: "", kcal: a.kcal, protein: a.protein, carbs: a.carbs, fat: a.fat }, result[at].grams), { source: "ai" });
      }
    } catch (e) {
      console.error("Food estimate failed", e instanceof Error ? e.message : e);
    }
  }
  return { items: result };
}

/** Saves a reviewed meal, one food entry per item. */
export async function saveMeal(_: FormState, form: FormData): Promise<FormState> {
  return save(({ supabase }) => {
    const eaten_on = date(form, "eaten_on", "a date");
    const meal = choice(form, "meal", "a meal", MEALS);
    let items: MealItem[];
    try { items = JSON.parse(String(form.get("items") ?? "[]")); } catch { throw new FieldError("Work out the meal again, then save."); }
    if (!Array.isArray(items) || !items.length || items.length > 20) throw new FieldError("Add at least one food.");
    const n = (v: unknown, max: number) => {
      const x = Number(v);
      if (!Number.isFinite(x) || x < 0 || x > max) throw new FieldError("Check the numbers: they must be zero or more.");
      return Math.round(x * 10) / 10;
    };
    return supabase.from("food_entries").insert(items.map((i) => ({
      eaten_on, meal,
      name: `${String(i.name).trim().slice(0, 100)} (${n(i.grams, 5000)} g)`,
      calories: Math.round(n(i.calories, 10000)),
      protein_g: n(i.protein_g, 1000), carbs_g: n(i.carbs_g, 2000), fat_g: n(i.fat_g, 1000),
    })));
  });
}
