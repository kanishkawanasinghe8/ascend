import { Activity, ChartColumn, Lightbulb, Target as TargetIcon, Wallet, Zap } from "lucide-react";
import Link from "next/link";
import { Bar, Card, CardTitle, Tile } from "@/components/ui";
import { getFood, getProfile, getTargets, getTransactions, getWorkouts } from "@/lib/data";
import { addDays, capitalize, money, monthStart, num, today } from "@/lib/format";
import { cashflow, insight, muscleFocus, nutrition, progress, strength, weekly } from "@/lib/stats";

export default async function Home() {
  const day = today();
  const [profile, food, workouts, transactions, targets] = await Promise.all([
    getProfile(), getFood(day, day), getWorkouts(addDays(day, -89)),
    getTransactions(monthStart(day), day), getTargets(),
  ]);

  const eaten = nutrition(food).calories;
  const left = profile.calorie_goal - eaten;
  const week = weekly(workouts, day);
  const focus = muscleFocus(week.rows).slice(0, 3);
  const lift = strength(workouts)[0];
  const gain = lift && lift.points.length > 1 ? lift.latest.value - lift.points[lift.points.length - 2].value : null;
  const cash = cashflow(transactions);
  const done = targets.filter((t) => progress(t) >= 100).length;
  const overdue = targets.filter((t) => t.due_on && t.due_on < day && progress(t) < 100).length;
  const name = profile.display_name || profile.email.split("@")[0] || "there";

  const tip = insight({
    day, calories: eaten, calorieGoal: profile.calorie_goal, spent: cash.spent,
    budget: Number(profile.monthly_budget), volumeChange: week.change, weekSets: week.sets, targets,
  });
  const dateLabel = new Intl.DateTimeFormat("en-GB", { weekday: "long", day: "numeric", month: "long", timeZone: "UTC" })
    .format(new Date(`${day}T00:00:00Z`));

  return (
    <>
      <header className="mb-5 flex items-center gap-4">
        <Link href="/profile" aria-label="Open your profile"
          className="grid size-14 shrink-0 place-items-center rounded-full border border-white/15 bg-linear-to-br from-teal to-deep text-xl font-bold">
          {name.charAt(0).toUpperCase()}
        </Link>
        <div className="min-w-0">
          <h1 className="truncate text-2xl font-bold tracking-tight sm:text-3xl">Welcome, {name}</h1>
          <p className="text-sm text-muted">{dateLabel}</p>
        </div>
      </header>

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4 lg:gap-4">
        <Card className="col-span-2 flex flex-col justify-between gap-5 lg:row-span-2">
          <div className="flex items-start justify-between gap-3">
            <div>
              <h2 className="text-sm text-muted">Today&apos;s calories</h2>
              <p className="mt-1 text-5xl font-bold tracking-tight lg:text-6xl">{num(Math.abs(left))}</p>
              <p className="text-lg">{left >= 0 ? "kcal left" : "kcal over goal"}</p>
            </div>
            <div className="flex flex-col items-end gap-2">
              <span className="chip">{num(eaten)} eaten</span>
              <span className="chip">Goal {num(profile.calorie_goal)}</span>
            </div>
          </div>
          <Bar label="Share of calorie goal eaten" value={(eaten / profile.calorie_goal) * 100} tone={left >= 0 ? "cyan" : "alert"} />
          <div className="grid gap-2 sm:grid-cols-2">
            <Link href="/calories#add" className="btn btn-primary">Log food</Link>
            <Link href="/workout#add" className="btn btn-quiet">Log workout</Link>
          </div>
        </Card>

        <Tile href="/workout" title="Muscle focus" icon={Activity}>
          {focus.length ? (
            <dl className="space-y-1 text-sm">
              {focus.map((m) => (
                <div key={m.muscle} className="flex justify-between text-muted">
                  <dt>{capitalize(m.muscle)}</dt><dd className="tabular-nums">{m.share}%</dd>
                </div>
              ))}
            </dl>
          ) : <p className="text-sm text-muted">No sets this week</p>}
        </Tile>

        <Tile href="/workout" title="Strength" icon={Zap}>
          {lift ? (
            <>
              <p className="text-3xl font-semibold">{num(lift.latest.value)} <span className="text-base text-muted">kg</span></p>
              <p className="truncate text-sm text-muted">{lift.name} e1RM</p>
              {gain !== null && gain !== 0 && (
                <p className={`text-sm ${gain > 0 ? "text-mint" : "text-alert"}`}>{gain > 0 ? "+" : ""}{num(gain, 1)} kg</p>
              )}
            </>
          ) : <p className="text-sm text-muted">Log a weighted set to see it</p>}
        </Tile>

        <Tile href="/money" title="Money" icon={Wallet}>
          <p className={`truncate text-2xl font-semibold ${cash.balance < 0 ? "text-alert" : ""}`}>{money(cash.balance)}</p>
          <p className="text-sm text-muted">Balance this month</p>
          <p className="mt-1 text-sm text-muted">{money(cash.spent)} spent</p>
        </Tile>

        <Tile href="/workout" title="Volume" icon={ChartColumn}>
          <p className="truncate text-2xl font-semibold">{num(week.volume)} <span className="text-base text-muted">kg</span></p>
          <p className="text-sm text-muted">{week.sets} sets in 7 days</p>
          {week.change !== null && (
            <p className={`mt-1 text-sm ${week.change >= 0 ? "text-mint" : "text-alert"}`}>
              {week.change >= 0 ? "+" : ""}{num(week.change)}% on last week
            </p>
          )}
        </Tile>

        <Card className="col-span-2">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <CardTitle icon={TargetIcon}><Link href="/targets" className="hover:text-cyan">Targets</Link></CardTitle>
            <span className="chip">{overdue ? `${overdue} overdue` : "Nothing overdue"}</span>
          </div>
          {targets.length ? (
            <>
              <ul className="mt-4 space-y-3">
                {targets.slice(0, 3).map((t) => (
                  <li key={t.id}>
                    <div className="mb-1.5 flex justify-between gap-3 text-sm">
                      <span className="truncate">{t.title}</span>
                      <span className="text-muted tabular-nums">{progress(t)}%</span>
                    </div>
                    <Bar label={t.title} value={progress(t)} />
                  </li>
                ))}
              </ul>
              <p className="mt-4 text-sm text-muted">{done} of {targets.length} reached</p>
            </>
          ) : <p className="mt-3 text-sm text-muted">Set your first target to track it here.</p>}
        </Card>

        <p className="col-span-2 flex items-center gap-4 rounded-card border border-cyan/40 bg-cyan/8 p-5 text-[0.9375rem] leading-relaxed">
          <Lightbulb aria-hidden className="size-6 shrink-0 text-cyan" strokeWidth={1.75} />
          {tip}
        </p>
      </div>
    </>
  );
}
