"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { DEMO_MODE } from "@/lib/config";
import { getSession } from "@/lib/data";
import { choice, date, FieldError, number, text } from "@/lib/fields";
import { createClient } from "@/lib/supabase/server";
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
    }),
  );
}

const TABLES = ["food_entries", "workout_entries", "transactions", "targets"] as const;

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
