import { LucideIcon } from "lucide-react";
import { cn } from "@/lib/utils";

export function EmptyState({
  icon: Icon,
  title,
  description,
  action,
  className,
}: {
  icon: LucideIcon;
  title: string;
  description?: string;
  action?: React.ReactNode;
  className?: string;
}) {
  return (
    <div className={cn("flex flex-col items-center justify-center gap-3 rounded-xl border border-dashed border-neutral-200 py-16 text-center dark:border-neutral-800", className)}>
      <div className="rounded-full bg-neutral-100 p-3 dark:bg-neutral-900">
        <Icon className="h-6 w-6 text-neutral-400" />
      </div>
      <div>
        <p className="text-sm font-medium text-neutral-900 dark:text-neutral-100">{title}</p>
        {description && <p className="mt-1 text-xs text-neutral-500">{description}</p>}
      </div>
      {action}
    </div>
  );
}
