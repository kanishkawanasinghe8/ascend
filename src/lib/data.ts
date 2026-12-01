import "server-only";
import { cache } from "react";
import { redirect } from "next/navigation";
import { DEMO_MODE } from "./config";
import { demo } from "./demo";
import { today } from "./format";
import { createClient } from "./supabase/server";
import type { BodyStat, ChatMessage, Food, GymSession, Profile, StepDay, Target, Transaction, Workout } from "./types";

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
    await supabase.from("profiles").select("display_name, calorie_goal, monthly_budget, sex, height_cm, step_goal")
      .eq("id", userId).maybeSingle(),
  );
  const fallback: Profile = { display_name: "", calorie_goal: 2000, monthly_budget: 0, sex: null, height_cm: null, step_goal: 8000 };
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

export async function getSteps(from: string) {
  if (DEMO_MODE) return demo(today()).steps.filter((r) => r.day >= from);
  const { supabase } = await getSession();
  return unwrap<StepDay[]>(
    await supabase.from("step_days").select("day, steps").gte("day", from).order("day", { ascending: false }),
  );
}

export async function getGymSessions(from: string) {
  if (DEMO_MODE) {
    const dates = [...new Set(demo(today()).workouts.map((w) => w.performed_on))].filter((d) => d >= from).sort().reverse();
    return dates.map((d): GymSession => ({ id: `s-${d}`, performed_on: d, raw_text: "" }));
  }
  const { supabase } = await getSession();
  return unwrap<GymSession[]>(
    await supabase.from("gym_sessions").select("id, performed_on, raw_text").gte("performed_on", from)
      .order("performed_on", { ascending: false }).order("created_at", { ascending: false }).limit(60),
  );
}

export async function getBodyStats() {
  if (DEMO_MODE) return demo(today()).body;
  const { supabase } = await getSession();
  return unwrap<BodyStat[]>(
    await supabase.from("body_stats").select("id, measured_on, weight_kg, arm_cm, waist_cm")
      .order("measured_on", { ascending: false }).limit(52),
  );
}

export async function getWater(day: string) {
  if (DEMO_MODE) return demo(today()).water;
  const { supabase } = await getSession();
  const row = unwrap<{ ml: number } | null>(
    await supabase.from("water_days").select("ml").eq("day", day).maybeSingle(),
  );
  return row?.ml ?? 0;
}

export async function getChat(limit = 40) {
  if (DEMO_MODE) return [] as ChatMessage[];
  const { supabase } = await getSession();
  const rows = unwrap<ChatMessage[]>(
    await supabase.from("chat_messages").select("id, role, content, created_at")
      .order("created_at", { ascending: false }).limit(limit),
  );
  // Hide failure notices saved by an earlier version of the app.
  return rows.reverse().filter((m) => !(m.role === "assistant" && m.content.startsWith("Alex could not answer just now")));
}
