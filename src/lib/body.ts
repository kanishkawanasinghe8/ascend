/** Body estimates. They are rough guides, not medical measurements. */

/** YMCA formula: needs only weight and waist. Accurate to a few percentage points for most people. */
export function bodyFat(sex: "male" | "female" | null, weightKg: number, waistCm: number | null) {
  if (!sex || !waistCm) return null;
  const lb = weightKg * 2.20462, inch = waistCm / 2.54;
  const base = sex === "male" ? -98.42 : -76.76;
  const pct = ((base + 4.15 * inch - 0.082 * lb) / lb) * 100;
  return Math.round(Math.min(60, Math.max(3, pct)) * 10) / 10;
}

export function fatLabel(sex: "male" | "female", pct: number) {
  const [athletic, fit, average] = sex === "male" ? [14, 18, 25] : [21, 25, 32];
  if (pct < athletic) return "Athletic";
  if (pct < fit) return "Fit";
  if (pct < average) return "Average";
  return "Above average";
}

/** 1.6 to 2.2 g per kg suits people who lift; the middle of the range is the target. */
export const proteinTarget = (weightKg: number) => Math.round(weightKg * 1.8);

/** About 35 ml per kg, plus extra on training days. */
export const waterTarget = (weightKg: number, trained: boolean) =>
  Math.round((weightKg * 35 + (trained ? 500 : 0)) / 50) * 50;

/** Shape factors for the 3D body, compared with typical measurements. */
export function shape(arm: number | null, waist: number | null) {
  const clamp = (n: number) => Math.min(1.35, Math.max(0.8, n));
  return { arm: arm ? clamp(arm / 33) : 1, waist: waist ? clamp(waist / 82) : 1 };
}
