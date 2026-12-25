import * as React from "react";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";

const badgeVariants = cva(
  "inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-medium transition-colors whitespace-nowrap",
  {
    variants: {
      variant: {
        default: "bg-[var(--brand-soft)] text-[var(--brand)] border border-[var(--brand-tint)]",
        neutral: "bg-[var(--sidebar)] text-[var(--muted-foreground)] border border-[var(--border)]",
        outline: "border border-[var(--border)] text-[var(--foreground)] bg-[var(--surface)]",
        danger: "bg-[var(--danger-soft)] text-[var(--danger)] border border-red-200/70 dark:border-red-900/60",
      },
    },
    defaultVariants: {
      variant: "default",
    },
  },
);

export interface BadgeProps
  extends React.HTMLAttributes<HTMLSpanElement>,
    VariantProps<typeof badgeVariants> {}

function Badge({ className, variant, ...props }: BadgeProps) {
  return <span className={cn(badgeVariants({ variant }), className)} {...props} />;
}

export { Badge, badgeVariants };
