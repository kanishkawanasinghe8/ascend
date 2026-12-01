import "server-only";
import { bodyFat, proteinTarget, waterTarget } from "./body";
import { getBodyStats, getFood, getProfile, getSteps, getTargets, getWater, getWorkouts } from "./data";
import { addDays, today } from "./format";
import { MUSCLES, isMuscle, muscleLoad } from "./muscles";
import { nutrition, progress, strength } from "./stats";

/** A compact, plain-text picture of the person's recent data for the trainer. */
export async function trainerContext() {
  const day = today();
  const [profile, workouts, stats, food, steps, targets, water] = await Promise.all([
    getProfile(), getWorkouts(addDays(day, -27)), getBodyStats(), getFood(addDays(day, -6), day),
    getSteps(addDays(day, -6)), getTargets(), getWater(day),
  ]);
  const latest = stats[0];
  const lines: string[] = [`Today is ${day} (Sri Lanka time).`];

  lines.push(`Profile: ${profile.display_name || "not named"}, sex ${profile.sex ?? "not set"}, height ${profile.height_cm ?? "not set"} cm, calorie goal ${profile.calorie_goal} kcal, step target ${profile.step_goal}.`);

  if (latest) {
    const w = Number(latest.weight_kg);
    const fat = bodyFat(profile.sex, w, latest.waist_cm && Number(latest.waist_cm));
    lines.push(`Body check-ins (newest first): ${stats.slice(0, 6).map((s) => `${s.measured_on}: ${s.weight_kg} kg${s.arm_cm ? `, arm ${s.arm_cm} cm` : ""}${s.waist_cm ? `, waist ${s.waist_cm} cm` : ""}`).join("; ")}.`);
    lines.push(`Estimated body fat ${fat ?? "unknown"}%. Daily protein target ${proteinTarget(w)} g; water target ${waterTarget(w, false)} ml.`);
  } else lines.push("No body measurements logged yet.");

  const todayFood = food.filter((f) => f.eaten_on === day);
  const t = nutrition(todayFood);
  lines.push(`Food today: ${Math.round(t.calories)} kcal, protein ${Math.round(t.protein)} g, carbs ${Math.round(t.carbs)} g, fat ${Math.round(t.fat)} g. Items: ${todayFood.map((f) => `${f.name} (${f.calories} kcal)`).join(", ") || "none"}.`);
  const days = [...new Set(food.map((f) => f.eaten_on))];
  if (days.length) lines.push(`Average over ${days.length} logged days this week: ${Math.round(nutrition(food).calories / days.length)} kcal, ${Math.round(nutrition(food).protein / days.length)} g protein.`);
  lines.push(`Water today: ${water} ml.`);

  lines.push(`Steps last 7 days: ${steps.map((s) => `${s.day}: ${s.steps}`).join(", ") || "none logged"}.`);

  const byDay = new Map<string, string[]>();
  for (const w of workouts) {
    const list = byDay.get(w.performed_on) ?? [];
    list.push(`${w.exercise} ${w.sets}x${w.reps}${Number(w.weight_kg) > 0 ? ` @${w.weight_kg}kg` : ""}`);
    byDay.set(w.performed_on, list);
  }
  lines.push(`Workouts last 4 weeks: ${[...byDay].map(([d, l]) => `${d}: ${l.join(", ")}`).join(" | ") || "none logged"}.`);
  const load = muscleLoad(workouts.filter((w) => w.performed_on >= addDays(day, -6)));
  lines.push(`Sets per muscle in the last 7 days: ${Object.entries(load).filter(([m]) => isMuscle(m)).map(([m, s]) => `${MUSCLES[m as keyof typeof MUSCLES].label} ${Math.round(s * 10) / 10}`).join(", ") || "none"}.`);
  const lifts = strength(workouts).slice(0, 6);
  if (lifts.length) lines.push(`Estimated 1RMs: ${lifts.map((l) => `${l.name} ${l.latest.value} kg (best ${l.peak})`).join(", ")}.`);

  if (targets.length) lines.push(`Targets: ${targets.map((g) => `${g.title} (${g.area}) ${g.current_value}/${g.target_value} ${g.unit}, ${progress(g)}%${g.due_on ? `, due ${g.due_on}` : ""}`).join("; ")}.`);
  return lines.join("\n");
}

export const TRAINER_SYSTEM = `You are Alex, a personal fitness trainer and nutrition coach inside the Ascend app.
You coach one person, using their logged data below. Refer to their real numbers when it helps.

How you work:
- Suggest specific workouts (exercises, sets x reps, rest, progression) and meals (portions, protein, calories).
- Balance muscle groups: point out ones that got little work this week.
- The person lives in Sri Lanka; when suggesting meals, prefer foods easy to get there (rice, dhal, eggs, chicken, fish, string hoppers, curd, chickpeas, local fruit) alongside anything else.
- Be direct, encouraging and concise. Use short paragraphs and lists. Use metric units.
- If data is missing, say what to log, then still give a useful answer.
- You are not a doctor. For pain, injury, illness or medication, advise seeing a professional. Never suggest extreme calorie restriction or anything unsafe.`;
