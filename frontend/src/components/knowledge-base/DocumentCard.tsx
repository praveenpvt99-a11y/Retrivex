import { ExternalLink, Info, Loader2, Trash2 } from "lucide-react";
import type { IndexedDocument } from "@/types/api";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { cn } from "@/lib/utils";

interface DocumentCardProps {
  document: IndexedDocument;
  isDeleting?: boolean;
  onOpenPdf: (doc: IndexedDocument) => void;
  onInfo: (doc: IndexedDocument) => void;
  onDelete: (doc: IndexedDocument) => void;
  className?: string;
}

export function PdfFileBadge({ className }: { className?: string }) {
  return (
    <div
      className={cn(
        "flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-red-50 dark:bg-red-950/50",
        className,
      )}
      aria-hidden="true"
    >
      <div className="relative flex h-6 w-5 flex-col items-center justify-center rounded-[3px] bg-[#dc2626] shadow-[0_1px_2px_rgba(220,38,38,0.28)]">
        <span className="absolute right-0 top-0 h-1.5 w-1.5 rounded-bl-[2px] bg-red-300/80" />
        <span className="mt-1 text-[6px] font-extrabold leading-none tracking-wider text-white">
          PDF
        </span>
      </div>
    </div>
  );
}

export function DocumentCard({
  document,
  isDeleting = false,
  onOpenPdf,
  onInfo,
  onDelete,
  className,
}: DocumentCardProps) {
  return (
    <div
      className={cn(
        "group flex items-center gap-2.5 rounded-xl border border-[var(--border)] bg-[var(--surface)] px-3 py-2.5 shadow-[var(--shadow-xs)] transition-all duration-150 hover:border-[var(--border-strong)]",
        className,
      )}
    >
      <PdfFileBadge />

      <div className="min-w-0 flex-1">
        <p
          className="truncate text-[13.5px] font-semibold leading-snug text-[var(--foreground)]"
          title={document.filename}
        >
          {document.filename}
        </p>
        <p className="mt-0.5 text-[11.5px] text-[var(--muted-foreground)]">
          {document.pages} {document.pages === 1 ? "page" : "pages"} • {document.chunks}{" "}
          {document.chunks === 1 ? "chunk" : "chunks"}
        </p>
      </div>

      <div className="flex shrink-0 items-center gap-0.5">
        <Tooltip>
          <TooltipTrigger asChild>
            <button
              type="button"
              onClick={() => onOpenPdf(document)}
              className="flex h-7 w-7 items-center justify-center rounded-lg text-[var(--brand)] transition-colors hover:bg-[var(--brand-soft)]"
              aria-label={`Open ${document.filename} PDF`}
            >
              <ExternalLink className="h-[15px] w-[15px]" strokeWidth={1.85} />
            </button>
          </TooltipTrigger>
          <TooltipContent>Open PDF</TooltipContent>
        </Tooltip>

        <Tooltip>
          <TooltipTrigger asChild>
            <button
              type="button"
              onClick={() => onInfo(document)}
              className="flex h-7 w-7 items-center justify-center rounded-lg text-[var(--foreground)]/80 transition-colors hover:bg-[var(--sidebar)] hover:text-[var(--foreground)]"
              aria-label={`Information about ${document.filename}`}
            >
              <Info className="h-[16px] w-[16px]" strokeWidth={1.8} />
            </button>
          </TooltipTrigger>
          <TooltipContent>Document info</TooltipContent>
        </Tooltip>

        <Tooltip>
          <TooltipTrigger asChild>
            <button
              type="button"
              onClick={() => onDelete(document)}
              disabled={isDeleting}
              className="flex h-7 w-7 items-center justify-center rounded-lg text-[var(--danger)] transition-colors hover:bg-[var(--danger-soft)] disabled:opacity-50"
              aria-label={`Delete ${document.filename}`}
            >
              {isDeleting ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <Trash2 className="h-[16px] w-[16px]" strokeWidth={1.8} />
              )}
            </button>
          </TooltipTrigger>
          <TooltipContent>Delete document</TooltipContent>
        </Tooltip>
      </div>
    </div>
  );
}
