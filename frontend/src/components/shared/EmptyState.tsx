import type { LucideIcon } from "lucide-react";
import { cn } from "@/lib/utils";

interface EmptyStateProps {
  icon: LucideIcon;
  title: string;
  description: string;
  action?: React.ReactNode;
  className?: string;
  compact?: boolean;
}

export function EmptyState({
  icon: Icon,
  title,
  description,
  action,
  className,
  compact = false,
}: EmptyStateProps) {
  return (
    <div
      className={cn(
        "flex flex-col items-center justify-center text-center",
        compact ? "px-4 py-8" : "px-6 py-16",
        className,
      )}
    >
      <div
        className={cn(
          "flex items-center justify-center rounded-2xl border border-[var(--border)] bg-[var(--sidebar)] text-[var(--muted-foreground)]",
          compact ? "mb-3 h-10 w-10" : "mb-4 h-12 w-12",
        )}
      >
        <Icon className={compact ? "h-4.5 w-4.5" : "h-5 w-5"} strokeWidth={1.75} />
      </div>
      <h3 className={cn("font-semibold text-[var(--foreground)]", compact ? "text-sm" : "text-base")}>
        {title}
      </h3>
      <p
        className={cn(
          "mt-1 max-w-sm text-[var(--muted-foreground)] leading-relaxed",
          compact ? "text-xs" : "text-sm",
        )}
      >
        {description}
      </p>
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}
