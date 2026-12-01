/** Small form validators. They throw a message that is shown under the form. */
export class FieldError extends Error {}

export function text(form: FormData, key: string, label: string, max: number, required = true) {
  const value = String(form.get(key) ?? "").trim();
  if (required && !value) throw new FieldError(`Enter ${label}.`);
  if (value.length > max) throw new FieldError(`Keep ${label} under ${max} characters.`);
  return value;
}

export function number(
  form: FormData, key: string, label: string,
  { min = -1e11, max = 1e11, integer = false, fallback }: { min?: number; max?: number; integer?: boolean; fallback?: number } = {},
) {
  const raw = String(form.get(key) ?? "").trim();
  if (!raw) {
    if (fallback !== undefined) return fallback;
    throw new FieldError(`Enter ${label}.`);
  }
  const value = Number(raw);
  if (!Number.isFinite(value) || value < min || value > max || (integer && !Number.isInteger(value))) {
    throw new FieldError(`Check ${label}: use ${integer ? "a whole number" : "a number"} from ${min} to ${max}.`);
  }
  return value;
}

export function date(form: FormData, key: string, label: string) {
  const value = String(form.get(key) ?? "");
  const parsed = new Date(`${value}T00:00:00Z`);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value) || Number.isNaN(parsed.getTime()) || parsed.toISOString().slice(0, 10) !== value) {
    throw new FieldError(`Choose ${label}.`);
  }
  return value;
}

export function choice<T extends string>(form: FormData, key: string, label: string, options: readonly T[]) {
  const value = String(form.get(key) ?? "") as T;
  if (!options.includes(value)) throw new FieldError(`Choose ${label}.`);
  return value;
}
