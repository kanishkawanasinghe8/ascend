import type { Metadata } from "next";
import { addTarget, updateTarget } from "../actions";
import { ActionForm } from "@/components/ActionForm";
import { DeleteButton } from "@/components/DeleteButton";
import { Bar, Card, CardTitle, Empty, Field, PageHeader } from "@/components/ui";
import { getTargets } from "@/lib/data";
import { capitalize, num, shortDate, today } from "@/lib/format";
import { progress } from "@/lib/stats";
import { AREAS } from "@/lib/types";

export const metadata: Metadata = { title: "Targets" };

export default async function Targets() {
  const day = today();
  const targets = await getTargets();
  const done = targets.filter((t) => progress(t) >= 100).length;

  return (
    <>
      <PageHeader title="Targets"><span className="chip">{done} of {targets.length} reached</span></PageHeader>
      <div className="grid grid-cols-1 items-start gap-4 lg:grid-cols-2">
        <div className="grid grid-cols-1 gap-4">
          {targets.length === 0 && <Card><Empty>No targets yet. Add one with a number you can measure.</Empty></Card>}
          {targets.map((t) => {
            const pct = progress(t);
            const late = Boolean(t.due_on && t.due_on < day && pct < 100);
            return (
              <Card key={t.id}>
                <div className="flex items-start gap-3">
                  <div className="min-w-0 flex-1">
                    <h2 className="break-words text-lg font-semibold">{t.title}</h2>
                    <p className={`text-sm ${late ? "text-alert" : "text-muted"}`}>
                      {capitalize(t.area)}{t.due_on ? `, ${late ? "was due" : "due"} ${shortDate(t.due_on)} ${t.due_on.slice(0, 4)}` : ""}
                    </p>
                  </div>
                  <DeleteButton table="targets" id={t.id} name={t.title} />
                </div>
                <div className="mt-4 mb-2 flex justify-between gap-3 text-sm">
                  <span>{num(Number(t.current_value), 2)} of {num(Number(t.target_value), 2)} {t.unit}</span>
                  <span className="text-mint">{pct >= 100 ? "Reached" : `${pct}%`}</span>
                </div>
                <Bar label={`${t.title} progress`} value={pct} />
                <ActionForm key={String(t.current_value)} action={updateTarget} submit="Update" resetOnSave={false}
                  className="mt-4 grid grid-cols-[1fr_auto] gap-2" buttonClassName="btn btn-quiet">
                  <input type="hidden" name="id" value={t.id} />
                  <input type="number" step="any" inputMode="decimal" name="current_value" required
                    defaultValue={Number(t.current_value)} aria-label={`Current value for ${t.title}`} className="field" />
                </ActionForm>
              </Card>
            );
          })}
        </div>

        <Card>
          <div id="add" className="scroll-mt-6"><CardTitle>Add target</CardTitle></div>
          <ActionForm action={addTarget} submit="Add target" className="mt-4 grid grid-cols-2 gap-3" buttonClassName="btn btn-primary col-span-full">
            <Field label="Target" className="col-span-full"><input name="title" required maxLength={120} placeholder="Run 5 km without stopping" className="field" /></Field>
            <Field label="Area">
              <select name="area" className="field" defaultValue="personal">
                {AREAS.map((a) => <option key={a} value={a}>{capitalize(a)}</option>)}
              </select>
            </Field>
            <Field label="Unit"><input name="unit" maxLength={20} placeholder="km" className="field" /></Field>
            <Field label="Starting value"><input type="number" step="any" name="start_value" placeholder="0" className="field" /></Field>
            <Field label="Target value"><input type="number" step="any" name="target_value" required className="field" /></Field>
            <Field label="Due date (optional)" className="col-span-full"><input type="date" name="due_on" className="field" /></Field>
          </ActionForm>
        </Card>
      </div>
    </>
  );
}
