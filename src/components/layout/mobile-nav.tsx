"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  LayoutDashboard,
  CheckSquare,
  Target,
  Repeat,
  MoreHorizontal,
  Timer,
} from "lucide-react";
import {
  DropdownMenu,
  DropdownMenuTrigger,
  DropdownMenuContent,
  DropdownMenuItem,
} from "@/components/ui/dropdown-menu";
import { BookOpen, StickyNote, BarChart3, Settings } from "lucide-react";
import { cn } from "@/lib/utils";

const PRIMARY_NAV = [
  { href: "/dashboard", label: "Home", icon: LayoutDashboard },
  { href: "/tasks", label: "Tasks", icon: CheckSquare },
  { href: "/pomodoro", label: "Timer", icon: Timer },
  { href: "/habits", label: "Habits", icon: Repeat },
];

const MORE_NAV = [
  { href: "/goals", label: "Goals", icon: Target },
  { href: "/journal", label: "Journal", icon: BookOpen },
  { href: "/notes", label: "Notes", icon: StickyNote },
  { href: "/analytics", label: "Analytics", icon: BarChart3 },
  { href: "/settings", label: "Settings", icon: Settings },
];

export function MobileNav() {
  const pathname = usePathname();
  const isActive = (href: string) => pathname === href || pathname?.startsWith(href + "/");
  const moreActive = MORE_NAV.some((item) => isActive(item.href));

  return (
    <nav className="flex h-16 shrink-0 items-center justify-around border-t border-neutral-200 bg-white px-1 dark:border-neutral-800 dark:bg-neutral-950 md:hidden">
      {PRIMARY_NAV.map(({ href, label, icon: Icon }) => {
        const active = isActive(href);
        return (
          <Link
            key={href}
            href={href}
            className={cn(
              "flex flex-1 flex-col items-center gap-0.5 rounded-lg py-1.5 text-[11px] font-medium text-neutral-500 dark:text-neutral-400",
              active && "text-neutral-900 dark:text-white"
            )}
          >
            <Icon className="h-5 w-5" />
            {label}
          </Link>
        );
      })}
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <button
            className={cn(
              "flex flex-1 flex-col items-center gap-0.5 rounded-lg py-1.5 text-[11px] font-medium text-neutral-500 dark:text-neutral-400",
              moreActive && "text-neutral-900 dark:text-white"
            )}
          >
            <MoreHorizontal className="h-5 w-5" />
            More
          </button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" side="top">
          {MORE_NAV.map(({ href, label, icon: Icon }) => (
            <DropdownMenuItem key={href} asChild>
              <Link href={href}>
                <Icon className="h-4 w-4" /> {label}
              </Link>
            </DropdownMenuItem>
          ))}
        </DropdownMenuContent>
      </DropdownMenu>
    </nav>
  );
}
