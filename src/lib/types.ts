export const MEALS = ["breakfast", "lunch", "dinner", "snack"] as const;
export const MUSCLES = ["chest", "back", "shoulders", "arms", "legs", "core"] as const;
export const AREAS = ["health", "fitness", "money", "personal"] as const;
export const KINDS = ["expense", "income"] as const;

export type Profile = {
  display_name: string; calorie_goal: number; monthly_budget: number;
  sex: "male" | "female" | null; height_cm: number | null; step_goal: number;
};

export type Food = {
  id: string; eaten_on: string; meal: (typeof MEALS)[number]; name: string;
  calories: number; protein_g: number; carbs_g: number; fat_g: number;
};

export type Workout = {
  id: string; performed_on: string; exercise: string; muscle_group: (typeof MUSCLES)[number];
  sets: number; reps: number; weight_kg: number;
  session_id?: string | null; primary_muscles?: string[]; secondary_muscles?: string[];
};

export type GymSession = { id: string; performed_on: string; raw_text: string };
export type StepDay = { day: string; steps: number };
export type BodyStat = { id: string; measured_on: string; weight_kg: number; arm_cm: number | null; waist_cm: number | null };
export type ChatMessage = { id: string; role: "user" | "assistant"; content: string; created_at: string };

export type Transaction = {
  id: string; occurred_on: string; kind: (typeof KINDS)[number];
  category: string; amount: number; note: string;
};

export type Target = {
  id: string; title: string; area: (typeof AREAS)[number];
  start_value: number; current_value: number; target_value: number;
  unit: string; due_on: string | null;
};
