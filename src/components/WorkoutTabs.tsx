"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const TABS = [
  { href: "/workout", label: "Gym" },
  { href: "/workout/steps", label: "Steps" },
  { href: "/workout/physique", label: "Physique" },
  { href: "/workout/alex", label: "Alex" },
];

export function WorkoutTabs() {
  const path = usePathname();
  return (
    <nav aria-label="Workout sections" className="mb-5">
      <ul className="grid grid-cols-4 gap-1 rounded-full border border-white/10 bg-white/[0.04] p-1 sm:inline-grid sm:min-w-[28rem]">
        {TABS.map((t) => {
          const active = t.href === "/workout" ? path === "/workout" : path.startsWith(t.href);
          return (
            <li key={t.href}>
              <Link href={t.href} aria-current={active ? "page" : undefined}
                className={`block rounded-full px-3 py-2 text-center text-sm font-semibold ${active ? "bg-cyan text-[#022029]" : "text-muted hover:text-snow"}`}>
                {t.label}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
