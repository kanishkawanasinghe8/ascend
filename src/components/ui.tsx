import type { LucideIcon } from "lucide-react";
import Link from "next/link";

export function PageHeader({ title, children }: { title: string; children?: React.ReactNode }) {
  return (
    <header className="mb-5 flex flex-wrap items-center justify-between gap-3">
      <h1 className="text-3xl font-bold tracking-tight">{title}</h1>
      {children}
    </header>
  );
}

export function Card({ children, className = "" }: { children: React.ReactNode; className?: string }) {
  return <section className={`card ${className}`}>{children}</section>;
}

export function CardTitle({ children, icon: Icon }: { children: React.ReactNode; icon?: LucideIcon }) {
  return (
    <h2 className="flex items-center gap-2.5 text-lg font-semibold leading-tight">
      {Icon && <Icon aria-hidden className="size-5 shrink-0 text-muted" strokeWidth={1.75} />}
      {children}
    </h2>
  );
}

/** A tappable summary card on the home screen. */
export function Tile({ href, title, icon, children, className = "" }: {
  href: string; title: string; icon: LucideIcon; children: React.ReactNode; className?: string;
}) {
  return (
    <Link href={href} className={`card flex flex-col justify-between gap-4 !p-4 transition-colors hover:border-cyan/40 sm:!p-5 ${className}`}>
      <CardTitle icon={icon}>{title}</CardTitle>
      <div>{children}</div>
    </Link>
  );
}

export function Bar({ value, label, tone = "mint" }: { value: number; label: string; tone?: "mint" | "cyan" | "alert" }) {
  const width = Math.min(100, Math.max(0, value));
  const fill = { mint: "bg-mint", cyan: "bg-cyan", alert: "bg-alert" }[tone];
  return (
    <div role="progressbar" aria-label={label} aria-valuenow={Math.round(width)} aria-valuemin={0} aria-valuemax={100}
      className="h-1.5 w-full overflow-hidden rounded-full bg-white/12">
      <div className={`h-full rounded-full ${fill}`} style={{ width: `${width}%` }} />
    </div>
  );
}

export function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div className="min-w-0">
      <dt className="text-sm text-muted">{label}</dt>
      <dd className="mt-0.5 truncate text-xl font-semibold">{value}</dd>
    </div>
  );
}

export function Field({ label, className = "", children }: { label: string; className?: string; children: React.ReactNode }) {
  return (
    <label className={`flex min-w-0 flex-col gap-1.5 text-sm text-muted ${className}`}>
      {label}
      <span className="contents text-snow">{children}</span>
    </label>
  );
}

export function Empty({ children }: { children: React.ReactNode }) {
  return <p className="py-4 text-sm leading-relaxed text-muted">{children}</p>;
}
