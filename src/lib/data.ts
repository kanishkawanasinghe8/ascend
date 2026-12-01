import "server-only";
import { cache } from "react";
import { redirect } from "next/navigation";
import { DEMO_MODE } from "./config";
import { demo } from "./demo";
import { today } from "./format";
import { createClient } from "./supabase/server";
import type { Food, Profile, Target, Transaction, Workout } from "./types";

export const getSession = cache(async () => {
  const supabase = await createClient();
  const { data } = await supabase.auth.getClaims();
  if (!data?.claims) redirect("/login");
  return { supabase, userId: data.claims.sub, email: data.claims.email ?? "" };
});

function unwrap<T>({ data, error }: { data: unknown; error: { message: string } | null }) {
  if (error) throw new Error(`Database request failed: ${error.message}`);
  return data as T;
}

export const getProfile = cache(async (): Promise<Profile & { email: string }> => {
  if (DEMO_MODE) return { ...demo(today()).profile, email: "" };
  const { supabase, userId, email } = await getSession();
  const row = unwrap<Profile | null>(
    await supabase.from("profiles").select("display_name, calorie_goal, monthly_budget")
      .eq("id", userId).maybeSingle(),
  );
  const fallback = { display_name: "", calorie_goal: 2000, monthly_budget: 0 };
  return { ...(row ?? fallback), email };
});

export async function getFood(from: string, to: string) {
  if (DEMO_MODE) return demo(today()).food.filter((r) => r.eaten_on >= from && r.eaten_on <= to);
  const { supabase } = await getSession();
  return unwrap<Food[]>(
    await supabase.from("food_entries").select("*").gte("eaten_on", from).lte("eaten_on", to)
      .order("eaten_on", { ascending: false }).order("created_at", { ascending: false }),
  );
}

export async function getWorkouts(from: string) {
  if (DEMO_MODE) {
    return demo(today()).workouts.filter((r) => r.performed_on >= from)
      .sort((a, b) => b.performed_on.localeCompare(a.performed_on));
  }
  const { supabase } = await getSession();
  return unwrap<Workout[]>(
    await supabase.from("workout_entries").select("*").gte("performed_on", from)
      .order("performed_on", { ascending: false }).order("created_at", { ascending: false }),
  );
}

export async function getTransactions(from: string, to: string) {
  if (DEMO_MODE) return demo(today()).transactions.filter((r) => r.occurred_on >= from && r.occurred_on <= to);
  const { supabase } = await getSession();
  return unwrap<Transaction[]>(
    await supabase.from("transactions").select("*").gte("occurred_on", from).lte("occurred_on", to)
      .order("occurred_on", { ascending: false }).order("created_at", { ascending: false }),
  );
}

export async function getTargets() {
  if (DEMO_MODE) return demo(today()).targets;
  const { supabase } = await getSession();
  return unwrap<Target[]>(
    await supabase.from("targets").select("*").order("created_at", { ascending: false }),
  );
}
