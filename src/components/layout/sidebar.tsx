"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  LayoutDashboard,
  CheckSquare,
  Target,
  Repeat,
  BookOpen,
  StickyNote,
  BarChart3,
  Settings,
  Sparkles,
  Timer,
} from "lucide-react";
import { cn } from "@/lib/utils";

const NAV = [
  { href: "/dashboard", label: "Dashboard", icon: LayoutDashboard },
  { href: "/habits", label: "Habits", icon: Repeat },
  { href: "/goals", label: "Goals", icon: Target },
  { href: "/tasks", label: "Tasks", icon: CheckSquare },
  { href: "/pomodoro", label: "Pomodoro", icon: Timer },
  { href: "/journal", label: "Journal", icon: BookOpen },
  { href: "/notes", label: "Notes", icon: StickyNote },
  { href: "/analytics", label: "Analytics", icon: BarChart3 },
  { href: "/settings", label: "Settings", icon: Settings },
];

export function Sidebar() {
  const pathname = usePathname();
  return (
    <aside className="hidden w-60 shrink-0 flex-col border-r border-neutral-200 bg-neutral-50/60 px-3 py-5 dark:border-neutral-800 dark:bg-neutral-950 md:flex">
      <div className="mb-6 flex items-center gap-2 px-2">
        <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-gradient-to-br from-brand-500 to-indigo-500 text-white shadow-sm shadow-brand-500/30">
          <Sparkles className="h-4 w-4" />
        </div>
        <span className="gradient-text-static text-sm font-bold tracking-tight">FounderOS</span>
      </div>
      <nav className="flex flex-1 flex-col gap-0.5">
        {NAV.map(({ href, label, icon: Icon }) => {
          const active = pathname === href || pathname?.startsWith(href + "/");
          return (
            <Link
              key={href}
              href={href}
              className={cn(
                "relative flex items-center gap-2.5 rounded-lg px-2.5 py-2 text-sm font-medium text-neutral-600 transition-all duration-200 hover:bg-neutral-100 hover:pl-3.5 dark:text-neutral-400 dark:hover:bg-neutral-900",
                active && "bg-neutral-900 text-white shadow-sm hover:bg-neutral-900 hover:pl-2.5 dark:bg-white dark:text-neutral-900 dark:hover:bg-white"
              )}
            >
              {active && <span className="absolute -left-3 h-4 w-1 rounded-r-full bg-gradient-to-b from-brand-500 to-indigo-500" />}
              <Icon className="h-4 w-4" />
              {label}
            </Link>
          );
        })}
      </nav>
    </aside>
  );
}
