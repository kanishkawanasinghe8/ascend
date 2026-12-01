"use client";

import { Plus, X } from "lucide-react";
import { useActionState, useEffect, useState, useTransition } from "react";
import { estimateMeal, saveMeal, type MealItem } from "@/app/(app)/actions";
import { Field } from "@/components/ui";
import { MEALS } from "@/lib/types";

type Row = { key: number; name: string; grams: string };
const blank = (key: number): Row => ({ key, name: "", grams: "" });
const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);
const NUMS = ["calories", "protein_g", "carbs_g", "fat_g"] as const;
const LABELS = { calories: "kcal", protein_g: "Protein g", carbs_g: "Carbs g", fat_g: "Fat g" } as const;

/** Step 1: list foods with weights. Step 2: check the worked-out nutrition, adjust, save. */
export function MealBuilder({ day }: { day: string }) {
  const [rows, setRows] = useState<Row[]>([blank(1), blank(2)]);
  const [meal, setMeal] = useState<(typeof MEALS)[number]>(defaultMeal());
  const [date, setDate] = useState(day);
  const [items, setItems] = useState<MealItem[] | null>(null);
  const [error, setError] = useState("");
  const [working, startWork] = useTransition();
  const [state, save, saving] = useActionState(saveMeal, {});

  useEffect(() => {
    if (state.savedAt) { setItems(null); setRows([blank(Date.now()), blank(Date.now() + 1)]); }
  }, [state.savedAt]);

  const update = (key: number, field: "name" | "grams", value: string) =>
    setRows((r) => r.map((x) => (x.key === key ? { ...x, [field]: value } : x)));

  const workOut = () => startWork(async () => {
    setError("");
    const list = rows.filter((r) => r.name.trim()).map((r) => ({ name: r.name, grams: Number(r.grams) }));
    const res = await estimateMeal(list);
    if (res.error) setError(res.error); else setItems(res.items ?? null);
  });

  const total = (k: (typeof NUMS)[number]) => Math.round((items ?? []).reduce((t, i) => t + Number(i[k] || 0), 0) * 10) / 10;

  if (items) {
    return (
      <form action={save} className="mt-4">
        <input type="hidden" name="items" value={JSON.stringify(items)} />
        <input type="hidden" name="meal" value={meal} />
        <input type="hidden" name="eaten_on" value={date} />
        <p className="text-sm text-muted">{cap(meal)}. Check the numbers and change any that look wrong.</p>
        <ul className="mt-3 divide-y divide-white/8">
          {items.map((it, i) => (
            <li key={i} className="py-3">
              <p>{it.name} <span className="text-muted">{it.grams} g</span></p>
              <p className={`text-xs ${it.source === "none" ? "text-alert" : "text-muted"}`}>
                {it.source === "table" ? `Matched: ${it.matched}` : it.source === "ai" ? "AI estimate" : "Not recognised. Enter the numbers yourself."}
              </p>
              <div className="mt-2 grid grid-cols-4 gap-2">
                {NUMS.map((k) => (
                  <label key={k} className="flex min-w-0 flex-col gap-1 text-xs text-muted">
                    {LABELS[k]}
                    <input type="number" min={0} step="any" inputMode="decimal" value={it[k]} aria-label={`${k.replace("_g", "")} for ${it.name}`}
                      onChange={(e) => setItems((all) => all!.map((x, j) => (j === i ? { ...x, [k]: e.target.value === "" ? 0 : Number(e.target.value) } : x)))}
                      className="field !min-h-10 !px-2 !py-1.5 text-snow tabular-nums" />
                  </label>
                ))}
              </div>
            </li>
          ))}
        </ul>
        <dl className="grid grid-cols-4 gap-2 rounded-2xl bg-cyan/8 px-3 py-3 text-sm" aria-label="Meal total">
          {NUMS.map((k) => (
            <div key={k} className="min-w-0">
              <dt className="text-xs text-muted">{k === "calories" ? "Total kcal" : LABELS[k]}</dt>
              <dd data-total={k} className="font-semibold tabular-nums">{k === "calories" ? Math.round(total(k)) : `${total(k)} g`}</dd>
            </div>
          ))}
        </dl>
        <div className="mt-4 grid grid-cols-2 gap-2">
          <button type="button" onClick={() => setItems(null)} className="btn btn-quiet">Edit foods</button>
          <button type="submit" disabled={saving} className="btn btn-primary">{saving ? "Saving" : "Save meal"}</button>
        </div>
        <p aria-live="polite" className={`mt-2 text-sm ${state.error ? "text-alert" : "sr-only"}`}>{state.error ?? ""}</p>
      </form>
    );
  }

  return (
    <div className="mt-4 grid gap-3">
      <div className="grid grid-cols-2 gap-3">
        <Field label="Meal">
          <select value={meal} onChange={(e) => setMeal(e.target.value as typeof meal)} className="field">
            {MEALS.map((m) => <option key={m} value={m}>{cap(m)}</option>)}
          </select>
        </Field>
        <Field label="Date"><input type="date" value={date} max={day} onChange={(e) => setDate(e.target.value)} className="field" /></Field>
      </div>
      <div className="grid grid-cols-[1fr_6.5rem_2.5rem] gap-2 text-sm text-muted" aria-hidden>
        <span>Food</span><span>Weight (g)</span><span />
      </div>
      {rows.map((r, i) => (
        <div key={r.key} className="grid grid-cols-[1fr_6.5rem_2.5rem] items-center gap-2">
          <input value={r.name} onChange={(e) => update(r.key, "name", e.target.value)} maxLength={100}
            placeholder={["Rice", "Fish curry", "Dhal curry"][i] ?? "Food"} aria-label={`Food ${i + 1}`} className="field" />
          <input type="number" min={1} max={5000} inputMode="numeric" value={r.grams} onChange={(e) => update(r.key, "grams", e.target.value)}
            placeholder={["250", "120", "100"][i] ?? "g"} aria-label={`Weight of food ${i + 1} in grams`} className="field" />
          <button type="button" onClick={() => setRows((all) => (all.length > 1 ? all.filter((x) => x.key !== r.key) : [blank(Date.now())]))}
            aria-label={`Remove food ${i + 1}`} className="grid size-10 place-items-center rounded-full text-muted hover:bg-white/8 hover:text-alert">
            <X aria-hidden className="size-4" />
          </button>
        </div>
      ))}
      <button type="button" onClick={() => setRows((all) => [...all, blank(Date.now())])} disabled={rows.length >= 20}
        className="btn btn-quiet justify-self-start !min-h-10 !px-4 text-sm"><Plus aria-hidden className="size-4" />Add food</button>
      <p className="text-xs text-muted">Weigh food as eaten (cooked). For drinks, 1 ml counts as 1 g.</p>
      <button type="button" onClick={workOut} disabled={working} className="btn btn-primary">{working ? "Working out" : "Work out nutrition"}</button>
      {error && <p role="alert" className="text-sm text-alert">{error}</p>}
      {state.savedAt && !error && <p role="status" className="text-sm text-mint">Meal saved.</p>}
    </div>
  );
}

function defaultMeal(): (typeof MEALS)[number] {
  const h = Number(new Intl.DateTimeFormat("en-GB", { hour: "numeric", hourCycle: "h23", timeZone: process.env.NEXT_PUBLIC_APP_TIMEZONE || "Asia/Colombo" }).format(new Date()));
  return h < 11 ? "breakfast" : h < 16 ? "lunch" : h < 22 ? "dinner" : "snack";
}
