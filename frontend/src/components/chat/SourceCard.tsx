import { FileText } from "lucide-react";
import type { SourceCitation } from "@/types/api";
import { cn } from "@/lib/utils";

interface SourceCardProps {
  source: SourceCitation;
  active?: boolean;
  onClick?: () => void;
  compact?: boolean;
}

export function SourceCard({ source, active = false, onClick, compact = false }: SourceCardProps) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={cn(
        "group flex items-center gap-2.5 rounded-xl border text-left transition-all duration-150",
        compact ? "px-2.5 py-2" : "px-3 py-2.5",
        active
          ? "border-[var(--brand)] bg-[var(--brand-soft)] shadow-[var(--shadow-xs)]"
          : "border-[var(--border)] bg-[var(--surface)] hover:border-[var(--border-strong)] hover:bg-[var(--sidebar)]/60",
      )}
    >
      <span
        className={cn(
          "flex h-6 w-6 shrink-0 items-center justify-center rounded-md text-[11px] font-bold transition-colors",
          active
            ? "bg-[var(--brand)] text-white"
            : "bg-[var(--brand-soft)] text-[var(--brand)] border border-[var(--brand-tint)]",
        )}
      >
        {source.citation}
      </span>

      <div className="min-w-0 flex-1">
        <div className="flex items-center gap-1.5">
          <FileText className="h-3 w-3 shrink-0 text-[var(--danger)]" strokeWidth={1.9} />
          <span
            className="truncate text-xs font-semibold text-[var(--foreground)]"
            title={source.file}
          >
            {source.file}
          </span>
        </div>
        <p className="mt-0.5 text-[11px] text-[var(--muted-foreground)]">Page {source.page}</p>
      </div>
    </button>
  );
}
