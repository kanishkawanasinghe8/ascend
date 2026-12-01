"use client";

import { Dumbbell, House, Target, Utensils, Wallet } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";

const ITEMS = [
  { href: "/", label: "Home", icon: House },
  { href: "/calories", label: "Calories", icon: Utensils },
  { href: "/workout", label: "Workout", icon: Dumbbell },
  { href: "/money", label: "Money", icon: Wallet },
  { href: "/targets", label: "Targets", icon: Target },
];

/** Floating bar on phones, side rail on wide screens. */
export function Nav({ appName }: { appName: string }) {
  const path = usePathname();
  return (
    <nav aria-label="Main"
      className="fixed inset-x-3 bottom-[max(0.75rem,env(safe-area-inset-bottom))] z-20 mx-auto max-w-md rounded-full border border-white/12 bg-surface/80 p-1.5 backdrop-blur-xl lg:inset-y-0 lg:right-auto lg:left-0 lg:mx-0 lg:w-60 lg:max-w-none lg:rounded-none lg:border-y-0 lg:border-l-0 lg:bg-ink/60 lg:p-5">
      <p className="mb-8 hidden px-4 pt-3 text-2xl font-extrabold tracking-tight lg:block">{appName}</p>
      <ul className="flex lg:flex-col lg:gap-1">
        {ITEMS.map(({ href, label, icon: Icon }) => {
          const active = href === "/" ? path === "/" : path.startsWith(href);
          return (
            <li key={href} className="flex-1 lg:flex-none">
              <Link href={href} aria-current={active ? "page" : undefined}
                className={`flex flex-col items-center gap-1 rounded-full py-2 text-[0.6875rem] font-medium lg:flex-row lg:gap-3 lg:px-4 lg:py-3 lg:text-base ${
                  active ? "bg-white/10 text-cyan" : "text-muted hover:text-snow"}`}>
                <Icon aria-hidden className="size-5" strokeWidth={1.75} />
                {label}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
