import { useEffect, useState } from "react";
import {
  AlertCircle,
  Check,
  Copy,
  ExternalLink,
  FileText,
  Layers,
  Quote,
  RefreshCw,
  X,
} from "lucide-react";
import { motion } from "framer-motion";
import { PdfFileBadge } from "@/components/knowledge-base/DocumentCard";
import { EmptyState } from "@/components/shared/EmptyState";
import { Button } from "@/components/ui/button";
import type { IndexedDocument, SourceCitation } from "@/types/api";
import { cn } from "@/lib/utils";

interface SourceInspectorPanelProps {
  open: boolean;
  sources: SourceCitation[];
  activeCitation: number | null;
  documents: IndexedDocument[];
  isBusy?: boolean;
  onSelectCitation: (citation: number) => void;
  onOpenPdf: (source: SourceCitation) => void;
  onRegenerate?: () => void;
  onClose: () => void;
}

export function SourceInspectorPanel({
  open,
  sources,
  activeCitation,
  documents,
  isBusy = false,
  onSelectCitation,
  onOpenPdf,
  onRegenerate,
  onClose,
}: SourceInspectorPanelProps) {
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  // Match strictly by actual citation number, never by array position.
  const selectedSource =
    (activeCitation !== null
      ? sources.find((s) => s.citation === activeCitation)
      : undefined) ?? sources[0];

  useEffect(() => {
    setCopiedKey(null);
  }, [selectedSource?.citation, selectedSource?.chunk_id, open]);

  if (!open) return null;

  const findDocMeta = (source: SourceCitation) => {
    if (source.document_id) {
      return documents.find((d) => d.document_id === source.document_id);
    }
    return undefined;
  };

  const handleCopyExcerpt = async (source: SourceCitation) => {
    if (!source.excerpt) return;
    const key = source.chunk_id ?? `cite-${source.citation}`;
    try {
      await navigator.clipboard.writeText(source.excerpt);
      setCopiedKey(key);
      window.setTimeout(() => {
        setCopiedKey((prev) => (prev === key ? null : prev));
      }, 1800);
    } catch {
      // Clipboard API unavailable
    }
  };

  const selectedKey = selectedSource
    ? (selectedSource.chunk_id ?? `cite-${selectedSource.citation}`)
    : null;
  const selectedMeta = selectedSource ? findDocMeta(selectedSource) : undefined;
  const hasExcerpt = Boolean(selectedSource?.excerpt && selectedSource.excerpt.trim().length > 0);
  const hasDocumentId = Boolean(
    selectedSource?.document_id && selectedSource.document_id.trim().length > 0,
  );
  const isLegacySource = Boolean(selectedSource && (!hasExcerpt || !hasDocumentId));

  const content = (
    <div className="flex h-full flex-col bg-[var(--surface)]">
      {/* Header */}
      <div className="flex shrink-0 items-center justify-between border-b border-[var(--border)] px-4 py-3.5">
        <div className="flex items-center gap-2">
          <FileText className="h-4 w-4 text-[var(--brand)]" strokeWidth={1.85} />
          <h2 className="text-sm font-semibold text-[var(--foreground)]">Source Inspector</h2>
          {sources.length > 0 && (
            <span className="rounded-full bg-[var(--brand-soft)] px-2 py-0.5 text-[11px] font-semibold text-[var(--brand)]">
              {sources.length}
            </span>
          )}
        </div>
        <button
          type="button"
          onClick={onClose}
          className="flex h-7 w-7 items-center justify-center rounded-lg text-[var(--muted-foreground)] transition-colors hover:bg-[var(--sidebar)] hover:text-[var(--foreground)]"
          aria-label="Close source inspector"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      {/* Body */}
      <div className="flex-1 overflow-y-auto p-4 scrollbar-thin space-y-4">
        {sources.length === 0 ? (
          <EmptyState
            compact
            icon={Layers}
            title="No sources selected"
            description="Cited PDF sources returned by the backend will appear here. Click any inline citation badge to inspect the supporting evidence."
          />
        ) : (
          <>
            {/* Citation Selector Pills (matched strictly by citation number) */}
            <div className="space-y-2">
              <p className="text-[11px] font-semibold uppercase tracking-wide text-[var(--muted-foreground)]">
                Cited Sources
              </p>
              <div className="flex flex-wrap gap-1.5">
                {sources.map((src) => {
                  const isSelected = selectedSource?.citation === src.citation;
                  return (
                    <button
                      key={`${src.citation}-${src.chunk_id ?? src.document_id ?? `${src.file}-${src.page}`}`}
                      type="button"
                      onClick={() => onSelectCitation(src.citation)}
                      className={cn(
                        "inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs font-medium transition-colors",
                        isSelected
                          ? "border-[var(--brand)] bg-[var(--brand)] text-white shadow-[var(--shadow-xs)]"
                          : "border-[var(--border)] bg-[var(--surface)] text-[var(--foreground)] hover:border-[var(--border-strong)] hover:bg-[var(--sidebar)]",
                      )}
                      aria-pressed={isSelected}
                      title={`${src.file} — Page ${src.page}`}
                    >
                      <span className="font-bold">[{src.citation}]</span>
                      <span
                        className={cn(
                          "text-[11px]",
                          isSelected ? "text-white/90" : "text-[var(--muted-foreground)]",
                        )}
                      >
                        p.{src.page}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Active Source Detail & Supporting Evidence */}
            {selectedSource && (
              <div className="space-y-3.5 rounded-2xl border border-[var(--border)] bg-[var(--sidebar)]/40 p-3.5 shadow-[var(--shadow-xs)]">
                {/* File Metadata Header */}
                <div className="flex items-start gap-3">
                  <PdfFileBadge className="h-10 w-10 rounded-xl" />
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-2">
                      <span className="inline-flex items-center rounded-md border border-[var(--brand-tint)] bg-[var(--brand-soft)] px-2 py-0.5 text-[10.5px] font-bold text-[var(--brand)]">
                        Citation [{selectedSource.citation}]
                      </span>
                      <span className="shrink-0 rounded-md border border-[var(--border)] bg-[var(--surface)] px-2 py-0.5 text-[11px] font-medium text-[var(--foreground)]">
                        Page {selectedSource.page}
                      </span>
                    </div>
                    <p
                      className="mt-1.5 break-words text-[13px] font-semibold leading-snug text-[var(--foreground)]"
                      title={selectedSource.file}
                    >
                      {selectedSource.file}
                    </p>
                    {selectedMeta && (
                      <p className="mt-0.5 text-[11px] text-[var(--muted-foreground)]">
                        {selectedMeta.pages} {selectedMeta.pages === 1 ? "page" : "pages"} •{" "}
                        {selectedMeta.chunks} {selectedMeta.chunks === 1 ? "chunk" : "chunks"} indexed
                      </p>
                    )}
                  </div>
                </div>

                {/* Primary Actions */}
                <div className="flex flex-wrap gap-2">
                  <Button
                    type="button"
                    size="sm"
                    disabled={!hasDocumentId}
                    onClick={() => onOpenPdf(selectedSource)}
                    className="flex-1"
                  >
                    <ExternalLink className="h-3.5 w-3.5" />
                    <span>Open Original PDF</span>
                  </Button>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    disabled={!hasExcerpt}
                    onClick={() => void handleCopyExcerpt(selectedSource)}
                    className="shrink-0"
                  >
                    {copiedKey === selectedKey ? (
                      <>
                        <Check className="h-3.5 w-3.5 text-[var(--brand)]" />
                        <span className="text-[var(--brand)]">Copied</span>
                      </>
                    ) : (
                      <>
                        <Copy className="h-3.5 w-3.5" />
                        <span>Copy Excerpt</span>
                      </>
                    )}
                  </Button>
                </div>

                {/* Supporting Evidence Excerpt */}
                <div className="space-y-1.5">
                  <div className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wide text-[var(--muted-foreground)]">
                    <Quote className="h-3 w-3 text-[var(--brand)]" />
                    <span>Supporting Evidence</span>
                  </div>

                  {hasExcerpt ? (
                    <div className="max-h-[42vh] overflow-y-auto rounded-xl border border-[var(--border)] bg-[var(--surface)] p-3.5 text-[13px] leading-relaxed text-[var(--foreground)] whitespace-pre-wrap break-words scrollbar-thin">
                      {selectedSource.excerpt}
                    </div>
                  ) : (
                    <div className="rounded-xl border border-[var(--border)] bg-[var(--surface)] p-3.5">
                      <div className="flex items-start gap-2 text-xs text-[var(--muted-foreground)]">
                        <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[var(--muted-foreground)]" />
                        <p className="leading-relaxed">
                          Supporting text excerpt is unavailable for this older saved conversation.
                          Regenerate the answer to retrieve the full source evidence.
                        </p>
                      </div>
                    </div>
                  )}
                </div>

                {/* Backward compatibility notice when document_id or excerpt is missing */}
                {isLegacySource && (
                  <div className="space-y-2.5 rounded-xl border border-amber-200/80 bg-amber-50/70 p-3 text-xs text-amber-900 dark:border-amber-900/50 dark:bg-amber-950/30 dark:text-amber-200">
                    <p className="leading-relaxed">
                      {!hasDocumentId && !hasExcerpt
                        ? "This conversation was saved before PDF viewing and source excerpts were enabled."
                        : !hasDocumentId
                          ? "Original PDF link is unavailable because this saved source is missing a document ID."
                          : "Excerpt data is missing for this saved source."}
                    </p>
                    {onRegenerate && (
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        disabled={isBusy}
                        onClick={onRegenerate}
                        className="w-full bg-[var(--surface)]"
                      >
                        <RefreshCw className={cn("h-3.5 w-3.5", isBusy && "animate-spin")} />
                        Regenerate answer
                      </Button>
                    )}
                  </div>
                )}

                {selectedSource.chunk_id && (
                  <p className="truncate font-mono text-[10.5px] text-[var(--muted-foreground)]" title={selectedSource.chunk_id}>
                    Chunk ID: {selectedSource.chunk_id}
                  </p>
                )}
              </div>
            )}

            {/* Compact Overview of All Sources */}
            {sources.length > 1 && (
              <div className="space-y-2 pt-1">
                <p className="text-[11px] font-semibold uppercase tracking-wide text-[var(--muted-foreground)]">
                  All References ({sources.length})
                </p>
                <div className="space-y-1.5">
                  {sources.map((src) => {
                    const isSelected = selectedSource?.citation === src.citation;
                    return (
                      <button
                        key={`list-${src.citation}-${src.chunk_id ?? src.document_id ?? `${src.file}-${src.page}`}`}
                        type="button"
                        onClick={() => onSelectCitation(src.citation)}
                        className={cn(
                          "flex w-full items-center gap-2.5 rounded-xl border px-3 py-2 text-left transition-colors",
                          isSelected
                            ? "border-[var(--brand)] bg-[var(--brand-soft)]/70"
                            : "border-[var(--border)] bg-[var(--surface)] hover:border-[var(--border-strong)] hover:bg-[var(--sidebar)]/50",
                        )}
                      >
                        <span
                          className={cn(
                            "flex h-6 w-6 shrink-0 items-center justify-center rounded-md text-[11px] font-bold",
                            isSelected
                              ? "bg-[var(--brand)] text-white"
                              : "border border-[var(--brand-tint)] bg-[var(--brand-soft)] text-[var(--brand)]",
                          )}
                        >
                          {src.citation}
                        </span>
                        <div className="min-w-0 flex-1">
                          <p className="truncate text-xs font-semibold text-[var(--foreground)]">
                            {src.file}
                          </p>
                          <p className="text-[11px] text-[var(--muted-foreground)]">
                            Page {src.page}
                            {src.excerpt ? "" : " • Excerpt unavailable"}
                          </p>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );

  return (
    <>
      <motion.aside
        initial={{ width: 0, opacity: 0 }}
        animate={{ width: 372, opacity: 1 }}
        exit={{ width: 0, opacity: 0 }}
        transition={{ duration: 0.2, ease: [0.22, 1, 0.36, 1] }}
        className="hidden h-full shrink-0 overflow-hidden border-l border-[var(--border)] xl:block"
      >
        <div className="h-full w-[372px]">{content}</div>
      </motion.aside>

      <div className="fixed inset-0 z-40 flex justify-end xl:hidden">
        <div className="fixed inset-0 bg-black/30 backdrop-blur-[1px]" onClick={onClose} />
        <motion.aside
          initial={{ x: "100%" }}
          animate={{ x: 0 }}
          exit={{ x: "100%" }}
          transition={{ duration: 0.2, ease: [0.22, 1, 0.36, 1] }}
          className="relative z-10 h-full w-[372px] max-w-[92vw] border-l border-[var(--border)] shadow-xl"
        >
          {content}
        </motion.aside>
      </div>
    </>
  );
}
