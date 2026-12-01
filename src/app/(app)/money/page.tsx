import type { Metadata } from "next";
import { addTransaction } from "../actions";
import { ActionForm } from "@/components/ActionForm";
import { DeleteButton } from "@/components/DeleteButton";
import { Bar, Card, CardTitle, Empty, Field, PageHeader, Stat } from "@/components/ui";
import { CURRENCY } from "@/lib/config";
import { getProfile, getTransactions } from "@/lib/data";
import { capitalize, money, monthStart, shortDate, today } from "@/lib/format";
import { cashflow } from "@/lib/stats";
import { KINDS } from "@/lib/types";

export const metadata: Metadata = { title: "Money" };

export default async function Money() {
  const day = today();
  const [profile, rows] = await Promise.all([getProfile(), getTransactions(monthStart(day), day)]);
  const cash = cashflow(rows);
  const budget = Number(profile.monthly_budget);
  const month = new Intl.DateTimeFormat("en-GB", { month: "long", year: "numeric", timeZone: "UTC" })
    .format(new Date(`${day}T00:00:00Z`));

  return (
    <>
      <PageHeader title="Money"><span className="chip">{month}</span></PageHeader>
      <div className="grid grid-cols-1 items-start gap-4 lg:grid-cols-2">
        <div className="grid grid-cols-1 gap-4">
          <Card>
            <p className={`break-words text-4xl font-bold tracking-tight ${cash.balance < 0 ? "text-alert" : ""}`}>{money(cash.balance)}</p>
            <p className="text-muted">Balance this month</p>
            <dl className="mt-5 grid grid-cols-2 gap-3">
              <Stat label="Income" value={money(cash.income)} />
              <Stat label="Spent" value={money(cash.spent)} />
            </dl>
            {budget > 0 ? (
              <div className="mt-5">
                <p className="mb-2 text-sm text-muted">
                  {cash.spent <= budget ? `${money(budget - cash.spent)} left of ${money(budget)} budget` : `${money(cash.spent - budget)} over your ${money(budget)} budget`}
                </p>
                <Bar label="Share of budget spent" value={(cash.spent / budget) * 100} tone={cash.spent > budget ? "alert" : "cyan"} />
              </div>
            ) : <p className="mt-5 text-sm text-muted">Set a monthly budget in your profile to track it here.</p>}
          </Card>

          <Card>
            <CardTitle>Spending by category</CardTitle>
            {cash.categories.length === 0 && <Empty>No expenses this month.</Empty>}
            <ul className="mt-4 space-y-4">
              {cash.categories.map((c) => (
                <li key={c.name}>
                  <div className="mb-1.5 flex justify-between gap-3 text-sm">
                    <span className="truncate">{c.name}</span><span className="text-muted tabular-nums">{money(c.amount)}</span>
                  </div>
                  <Bar label={`${c.name} share of spending`} value={(c.amount / cash.spent) * 100} />
                </li>
              ))}
            </ul>
          </Card>
        </div>

        <div className="grid grid-cols-1 gap-4">
          <Card>
            <div id="add" className="scroll-mt-6"><CardTitle>Add transaction</CardTitle></div>
            <ActionForm action={addTransaction} submit="Add transaction" className="mt-4 grid grid-cols-2 gap-3" buttonClassName="btn btn-primary col-span-full">
              <Field label="Type">
                <select name="kind" className="field" defaultValue="expense">
                  {KINDS.map((k) => <option key={k} value={k}>{capitalize(k)}</option>)}
                </select>
              </Field>
              <Field label={`Amount (${CURRENCY})`}><input type="number" inputMode="decimal" name="amount" required min={0.01} step="0.01" className="field" /></Field>
              <Field label="Category"><input name="category" required maxLength={40} list="categories" placeholder="Food" className="field" /></Field>
              <datalist id="categories">
                {["Food", "Transport", "Rent", "Bills", "Health", "Gym", "Salary", "Savings"].map((c) => <option key={c} value={c} />)}
              </datalist>
              <Field label="Date"><input type="date" name="occurred_on" required defaultValue={day} max={day} className="field" /></Field>
              <Field label="Note (optional)" className="col-span-full"><input name="note" maxLength={200} className="field" /></Field>
            </ActionForm>
          </Card>

          <Card>
            <CardTitle>This month</CardTitle>
            {rows.length === 0 && <Empty>No transactions yet. Add your first income or expense.</Empty>}
            <ul className="mt-2 divide-y divide-white/8">
              {rows.map((r) => (
                <li key={r.id} className="flex items-center gap-3 py-2.5">
                  <div className="min-w-0 flex-1">
                    <p className="truncate">{r.category}</p>
                    <p className="truncate text-sm text-muted">{shortDate(r.occurred_on)}{r.note ? `, ${r.note}` : ""}</p>
                  </div>
                  <span className={`text-sm tabular-nums ${r.kind === "income" ? "text-mint" : ""}`}>
                    {r.kind === "income" ? "+" : "−"}{money(Number(r.amount))}
                  </span>
                  <DeleteButton table="transactions" id={r.id} name={r.category} />
                </li>
              ))}
            </ul>
          </Card>
        </div>
      </div>
    </>
  );
}
