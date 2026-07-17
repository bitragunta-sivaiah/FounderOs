import * as React from "react";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";

const badgeVariants = cva(
  "inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium",
  {
    variants: {
      variant: {
        default: "bg-neutral-100 text-neutral-800 dark:bg-neutral-900 dark:text-neutral-200",
        success: "bg-emerald-100 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-400",
        warning: "bg-amber-100 text-amber-700 dark:bg-amber-950 dark:text-amber-400",
        danger: "bg-red-100 text-red-700 dark:bg-red-950 dark:text-red-400",
        info: "bg-blue-100 text-blue-700 dark:bg-blue-950 dark:text-blue-400",
        purple: "bg-purple-100 text-purple-700 dark:bg-purple-950 dark:text-purple-400",
      },
    },
    defaultVariants: { variant: "default" },
  }
);

export function Badge({ className, variant, ...props }: React.HTMLAttributes<HTMLDivElement> & VariantProps<typeof badgeVariants>) {
  return <div className={cn(badgeVariants({ variant }), className)} {...props} />;
}
