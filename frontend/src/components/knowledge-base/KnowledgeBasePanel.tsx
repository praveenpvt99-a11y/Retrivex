import { useMemo, useState } from "react";
import {
  Database,
  File,
  FileText,
  Layers,
  PanelRightClose,
  RefreshCw,
  Search,
  X,
} from "lucide-react";
import { motion } from "framer-motion";
import { DocumentCard } from "@/components/knowledge-base/DocumentCard";
import { DocumentInfoDialog } from "@/components/knowledge-base/DocumentInfoDialog";
import { DeleteDocumentDialog } from "@/components/knowledge-base/DeleteDocumentDialog";
import { DocumentUploadZone } from "@/components/knowledge-base/DocumentUploadZone";
import { PdfPreviewDialog } from "@/components/knowledge-base/PdfPreviewDialog";
import { EmptyState } from "@/components/shared/EmptyState";
import { Skeleton } from "@/components/ui/skeleton";
import { useApp } from "@/context/AppContext";
import type { IndexedDocument } from "@/types/api";
import { cn } from "@/lib/utils";

interface KnowledgeBasePanelProps {
  open: boolean;
  onClose: () => void;
}

export function KnowledgeBasePanel({ open, onClose }: KnowledgeBasePanelProps) {
  const {
    documents,
    totalDocuments,
    totalPages,
    totalChunks,
    documentsLoading,
    documentsRefreshing,
    documentsError,
    isUploading,
    deletingIds,
    uploadFiles,
    refreshDocuments,
    removeDocument,
  } = useApp();

  const [query, setQuery] = useState("");
  const [infoDoc, setInfoDoc] = useState<IndexedDocument | null>(null);
  const [deleteDoc, setDeleteDoc] = useState<IndexedDocument | null>(null);
  const [previewDoc, setPreviewDoc] = useState<IndexedDocument | null>(null);

  const displayedChunks = totalChunks;

  const filteredDocuments = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return documents;
    return documents.filter((doc) => doc.filename.toLowerCase().includes(q));
  }, [documents, query]);

  const panelBody = (
    <div className="flex h-full flex-col bg-[var(--surface)]">
      {/* Header */}
      <div className="flex items-start justify-between gap-2 px-5 pt-5 pb-4 shrink-0">
        <div className="flex items-start gap-2.5 min-w-0">
          <Layers className="mt-1 h-5 w-5 shrink-0 text-[var(--foreground)]" strokeWidth={1.85} />
          <div className="min-w-0">
            <h2 className="text-[17px] font-bold leading-tight tracking-tight text-[var(--foreground)]">
              Knowledge Base
            </h2>
            <p className="mt-0.5 text-[12px] text-[var(--muted-foreground)]">
              Your indexed documents and statistics
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={onClose}
          className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg text-[var(--muted-foreground)] transition-colors hover:bg-[var(--sidebar)] hover:text-[var(--foreground)]"
          aria-label="Hide Knowledge Base panel"
          title="Collapse panel"
        >
          <PanelRightClose className="hidden h-4 w-4 xl:block" />
          <X className="h-4 w-4 xl:hidden" />
        </button>
      </div>

      {/* Scrollable Body */}
      <div className="flex-1 overflow-y-auto px-5 pb-5 scrollbar-thin space-y-5">
        {/* 3 Stats Cards */}
        <div className="grid grid-cols-3 gap-2.5">
          <StatMiniCard
            icon={File}
            label="Documents"
            value={documentsLoading ? null : totalDocuments}
          />
          <StatMiniCard
            icon={FileText}
            label="Indexed Pages"
            value={documentsLoading ? null : totalPages}
          />
          <StatMiniCard
            icon={Database}
            label="Chunks"
            value={documentsLoading ? null : displayedChunks}
          />
        </div>

        {/* Upload Dropzone */}
        <DocumentUploadZone
          compact
          isUploading={isUploading}
          onFilesSelected={uploadFiles}
        />

        {/* Documents List Header + Search */}
        <div className="space-y-3">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-1.5 shrink-0">
              <h3 className="text-[13.5px] font-bold text-[var(--foreground)]">
                Documents ({totalDocuments})
              </h3>
              <button
                type="button"
                onClick={() => void refreshDocuments()}
                disabled={documentsRefreshing}
                className="flex h-6 w-6 items-center justify-center rounded-md text-[var(--muted-foreground)] hover:bg-[var(--sidebar)] hover:text-[var(--foreground)] disabled:opacity-50"
                aria-label="Refresh document list"
                title="Refresh documents"
              >
                <RefreshCw
                  className={cn("h-3 w-3", documentsRefreshing && "animate-spin")}
                />
              </button>
            </div>
            <div className="relative min-w-0 flex-1 max-w-[165px]">
              <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[var(--muted-foreground)]" />
              <input
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search documents..."
                aria-label="Search indexed documents"
                className="h-8 w-full rounded-full border border-[var(--border)] bg-[var(--sidebar)]/70 pl-8 pr-3 text-xs text-[var(--foreground)] placeholder:text-[var(--muted-foreground)] transition-colors focus:border-[var(--brand)]/55 focus:bg-[var(--surface)] focus:outline-none"
              />
            </div>
          </div>

          {documentsLoading ? (
            <div className="space-y-2.5">
              <Skeleton className="h-[62px] w-full rounded-xl" />
              <Skeleton className="h-[62px] w-full rounded-xl" />
              <Skeleton className="h-[62px] w-full rounded-xl" />
            </div>
          ) : documentsError ? (
            <div className="rounded-xl border border-red-200 dark:border-red-900/60 bg-[var(--danger-soft)]/50 p-3.5 text-center">
              <p className="text-xs font-semibold text-[var(--danger)]">
                Could not load documents
              </p>
              <p className="mt-1 text-[11.5px] text-[var(--muted-foreground)]">
                {documentsError}
              </p>
              <button
                type="button"
                onClick={() => void refreshDocuments()}
                className="mt-2.5 inline-flex items-center gap-1.5 rounded-lg border border-[var(--border)] bg-[var(--surface)] px-3 py-1.5 text-xs font-medium text-[var(--foreground)] hover:bg-[var(--sidebar)]"
              >
                <RefreshCw className="h-3 w-3" />
                Retry
              </button>
            </div>
          ) : filteredDocuments.length === 0 ? (
            <EmptyState
              compact
              icon={FileText}
              title={query.trim() ? "No matching documents" : "No documents indexed"}
              description={
                query.trim()
                  ? `No PDF filename matches "${query.trim()}".`
                  : "Upload a PDF above to start building your searchable knowledge base."
              }
            />
          ) : (
            <div className="space-y-2.5">
              {filteredDocuments.map((doc) => (
                <DocumentCard
                  key={doc.document_id}
                  document={doc}
                  isDeleting={deletingIds.has(doc.document_id)}
                  onOpenPdf={setPreviewDoc}
                  onInfo={setInfoDoc}
                  onDelete={setDeleteDoc}
                />
              ))}
            </div>
          )}
        </div>
      </div>

      <DocumentInfoDialog
        document={infoDoc}
        open={Boolean(infoDoc)}
        onOpenChange={(next) => (!next ? setInfoDoc(null) : undefined)}
        onOpenPdf={setPreviewDoc}
      />

      <PdfPreviewDialog
        open={Boolean(previewDoc)}
        onOpenChange={(next) => (!next ? setPreviewDoc(null) : undefined)}
        documentId={previewDoc?.document_id ?? null}
        filename={previewDoc?.filename ?? ""}
      />

      <DeleteDocumentDialog
        document={deleteDoc}
        open={Boolean(deleteDoc)}
        isDeleting={deleteDoc ? deletingIds.has(deleteDoc.document_id) : false}
        onOpenChange={(next) => (!next ? setDeleteDoc(null) : undefined)}
        onConfirm={async (doc) => {
          const ok = await removeDocument(doc);
          if (ok) setDeleteDoc(null);
        }}
      />
    </div>
  );

  return (
    <>
      {/* Desktop docked collapsible right panel */}
      {open && (
        <motion.aside
          initial={{ width: 0, opacity: 0 }}
          animate={{ width: 348, opacity: 1 }}
          exit={{ width: 0, opacity: 0 }}
          transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
          className="hidden h-full shrink-0 overflow-hidden border-l border-[var(--border)] xl:block"
        >
          <div className="h-full w-[348px]">{panelBody}</div>
        </motion.aside>
      )}

      {/* Tablet / Mobile slide-over drawer */}
      {open && (
        <div className="fixed inset-0 z-40 flex justify-end xl:hidden">
          <div
            className="fixed inset-0 bg-black/30 backdrop-blur-[1px]"
            onClick={onClose}
          />
          <motion.aside
            initial={{ x: "100%" }}
            animate={{ x: 0 }}
            exit={{ x: "100%" }}
            transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
            className="relative z-10 h-full w-[348px] max-w-[92vw] border-l border-[var(--border)] shadow-xl"
          >
            {panelBody}
          </motion.aside>
        </div>
      )}
    </>
  );
}

function StatMiniCard({
  icon: Icon,
  label,
  value,
}: {
  icon: React.ComponentType<{ className?: string; strokeWidth?: number }>;
  label: string;
  value: number | null;
}) {
  return (
    <div className="flex flex-col items-center justify-center rounded-2xl border border-[var(--border)] bg-[var(--surface)] px-2 py-3.5 text-center shadow-[var(--shadow-xs)]">
      <Icon className="h-4.5 w-4.5 text-[var(--foreground)]" strokeWidth={1.75} />
      {value === null ? (
        <Skeleton className="mt-2 h-6 w-8" />
      ) : (
        <span className="mt-1.5 text-[22px] font-bold leading-none tracking-tight text-[var(--foreground)]">
          {value}
        </span>
      )}
      <span className="mt-1 text-[10.5px] font-medium leading-tight text-[var(--muted-foreground)]">
        {label}
      </span>
    </div>
  );
}
