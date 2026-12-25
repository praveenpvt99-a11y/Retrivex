import { useMemo, useState } from "react";
import { motion } from "framer-motion";
import {
  ArrowUpDown,
  Database,
  ExternalLink,
  File,
  FileText,
  Info,
  Layers,
  Loader2,
  Menu,
  RefreshCw,
  Search,
  Trash2,
} from "lucide-react";
import { DeleteDocumentDialog } from "@/components/knowledge-base/DeleteDocumentDialog";
import { PdfFileBadge } from "@/components/knowledge-base/DocumentCard";
import { DocumentInfoDialog } from "@/components/knowledge-base/DocumentInfoDialog";
import { DocumentUploadZone } from "@/components/knowledge-base/DocumentUploadZone";
import { PdfPreviewDialog } from "@/components/knowledge-base/PdfPreviewDialog";
import { EmptyState } from "@/components/shared/EmptyState";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { useApp } from "@/context/AppContext";
import type { IndexedDocument } from "@/types/api";
import { cn } from "@/lib/utils";

type SortField = "filename" | "pages" | "chunks";
type SortDirection = "asc" | "desc";

export function KnowledgeBasePage() {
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
    uploadQueue,
    uploadFiles,
    clearUploadQueue,
    refreshDocuments,
    removeDocument,
    setMobileSidebarOpen,
  } = useApp();

  const [searchQuery, setSearchQuery] = useState("");
  const [sortField, setSortField] = useState<SortField>("filename");
  const [sortDir, setSortDir] = useState<SortDirection>("asc");
  const [infoDoc, setInfoDoc] = useState<IndexedDocument | null>(null);
  const [deleteDoc, setDeleteDoc] = useState<IndexedDocument | null>(null);
  const [previewDoc, setPreviewDoc] = useState<IndexedDocument | null>(null);

  const displayedChunks = totalChunks;

  const toggleSort = (field: SortField) => {
    if (sortField === field) {
      setSortDir((d) => (d === "asc" ? "desc" : "asc"));
    } else {
      setSortField(field);
      setSortDir(field === "filename" ? "asc" : "desc");
    }
  };

  const filteredAndSorted = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const list = q
      ? documents.filter((d) => d.filename.toLowerCase().includes(q))
      : [...documents];

    list.sort((a, b) => {
      let cmp = 0;
      if (sortField === "filename") {
        cmp = a.filename.localeCompare(b.filename);
      } else if (sortField === "pages") {
        cmp = a.pages - b.pages;
      } else {
        cmp = a.chunks - b.chunks;
      }
      return sortDir === "asc" ? cmp : -cmp;
    });

    return list;
  }, [documents, searchQuery, sortField, sortDir]);

  return (
    <div className="flex h-full flex-col overflow-hidden bg-[var(--background)]">
      {/* Header */}
      <header className="flex h-16 shrink-0 items-center justify-between gap-4 border-b border-[var(--border)] bg-[var(--surface)]/80 px-4 backdrop-blur-sm sm:px-8">
        <div className="flex items-center gap-3 min-w-0">
          <button
            type="button"
            onClick={() => setMobileSidebarOpen(true)}
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-[var(--border)] bg-[var(--surface)] lg:hidden"
            aria-label="Open navigation menu"
          >
            <Menu className="h-4 w-4" />
          </button>
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[var(--brand-soft)] text-[var(--brand)] border border-[var(--brand-tint)]">
              <Layers className="h-4.5 w-4.5" strokeWidth={1.85} />
            </div>
            <div className="min-w-0">
              <h1 className="truncate text-base font-bold tracking-tight text-[var(--foreground)] sm:text-lg">
                Knowledge Base
              </h1>
              <p className="hidden truncate text-xs text-[var(--muted-foreground)] sm:block">
                Upload, inspect, and manage indexed PDF documents
              </p>
            </div>
          </div>
        </div>

        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={() => void refreshDocuments()}
          disabled={documentsRefreshing || documentsLoading}
        >
          <RefreshCw
            className={cn("h-3.5 w-3.5", (documentsRefreshing || documentsLoading) && "animate-spin")}
          />
          <span className="hidden sm:inline">Refresh</span>
        </Button>
      </header>

      {/* Main Content */}
      <div className="flex-1 overflow-y-auto px-4 py-6 sm:px-8 scrollbar-thin">
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.25, ease: [0.22, 1, 0.36, 1] }}
          className="mx-auto w-full max-w-5xl space-y-6"
        >
          {/* Stats Cards */}
          <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-3">
            <StatCard
              icon={File}
              label="Total Indexed Documents"
              value={documentsLoading ? null : totalDocuments}
            />
            <StatCard
              icon={FileText}
              label="Total Indexed Pages"
              value={documentsLoading ? null : totalPages}
            />
            <StatCard
              icon={Database}
              label="Total Indexed Chunks"
              value={documentsLoading ? null : displayedChunks}
            />
          </div>

          {/* Large PDF Upload Area */}
          <DocumentUploadZone
            multiple
            isUploading={isUploading}
            uploadQueue={uploadQueue}
            onClearQueue={clearUploadQueue}
            onFilesSelected={uploadFiles}
          />

          {/* Indexed Documents Table / List */}
          <section className="space-y-3.5">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <h2 className="text-sm font-bold text-[var(--foreground)]">
                  Indexed Documents ({totalDocuments})
                </h2>
                <p className="text-xs text-[var(--muted-foreground)]">
                  Search and sort documents in your private Supabase knowledge base
                </p>
              </div>
              <div className="relative w-full sm:w-72">
                <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--muted-foreground)]" />
                <Input
                  type="search"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search by filename..."
                  className="pl-9"
                  aria-label="Search documents by filename"
                />
              </div>
            </div>

            {documentsLoading ? (
              <div className="space-y-2.5 rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-4">
                <Skeleton className="h-12 w-full rounded-lg" />
                <Skeleton className="h-12 w-full rounded-lg" />
                <Skeleton className="h-12 w-full rounded-lg" />
              </div>
            ) : documentsError ? (
              <div className="rounded-2xl border border-red-200 dark:border-red-900/60 bg-[var(--danger-soft)]/50 p-6 text-center">
                <p className="text-sm font-semibold text-[var(--danger)]">
                  Failed to load indexed documents
                </p>
                <p className="mt-1 text-xs text-[var(--muted-foreground)]">{documentsError}</p>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  className="mt-4"
                  onClick={() => void refreshDocuments()}
                >
                  <RefreshCw className="h-3.5 w-3.5" />
                  Try again
                </Button>
              </div>
            ) : filteredAndSorted.length === 0 ? (
              <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface)]">
                <EmptyState
                  icon={FileText}
                  title={
                    searchQuery.trim()
                      ? "No matching documents"
                      : "Your knowledge base is empty"
                  }
                  description={
                    searchQuery.trim()
                      ? `No indexed PDF matches "${searchQuery.trim()}". Try a different search term.`
                      : "Upload one or more PDF files above to index their text and ask grounded questions."
                  }
                />
              </div>
            ) : (
              <div className="overflow-hidden rounded-2xl border border-[var(--border)] bg-[var(--surface)] shadow-[var(--shadow-xs)]">
                {/* Desktop Sortable Table */}
                <div className="hidden overflow-x-auto md:block">
                  <table className="w-full border-collapse text-left text-sm">
                    <thead>
                      <tr className="border-b border-[var(--border)] bg-[var(--sidebar)]/70 text-xs font-semibold text-[var(--muted-foreground)]">
                        <th className="px-4 py-3">
                          <button
                            type="button"
                            onClick={() => toggleSort("filename")}
                            className="inline-flex items-center gap-1.5 hover:text-[var(--foreground)]"
                          >
                            <span>Filename</span>
                            <ArrowUpDown className="h-3 w-3" />
                          </button>
                        </th>
                        <th className="px-4 py-3 text-right">
                          <button
                            type="button"
                            onClick={() => toggleSort("pages")}
                            className="inline-flex items-center gap-1.5 hover:text-[var(--foreground)]"
                          >
                            <span>Indexed Pages</span>
                            <ArrowUpDown className="h-3 w-3" />
                          </button>
                        </th>
                        <th className="px-4 py-3 text-right">
                          <button
                            type="button"
                            onClick={() => toggleSort("chunks")}
                            className="inline-flex items-center gap-1.5 hover:text-[var(--foreground)]"
                          >
                            <span>Indexed Chunks</span>
                            <ArrowUpDown className="h-3 w-3" />
                          </button>
                        </th>
                        <th className="px-4 py-3 text-right">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[var(--border)]">
                      {filteredAndSorted.map((doc) => {
                        const isDeleting = deletingIds.has(doc.document_id);
                        return (
                          <tr
                            key={doc.document_id}
                            className="transition-colors hover:bg-[var(--sidebar)]/40"
                          >
                            <td className="px-4 py-3">
                              <div className="flex items-center gap-3 min-w-0">
                                <PdfFileBadge className="h-9 w-9 rounded-lg" />
                                <div className="min-w-0">
                                  <p
                                    className="max-w-md truncate font-semibold text-[var(--foreground)]"
                                    title={doc.filename}
                                  >
                                    {doc.filename}
                                  </p>
                                  <p className="font-mono text-[11px] text-[var(--muted-foreground)]">
                                    ID: {doc.document_id.slice(0, 12)}...
                                  </p>
                                </div>
                              </div>
                            </td>
                            <td className="px-4 py-3 text-right font-medium text-[var(--foreground)]">
                              {doc.pages}
                            </td>
                            <td className="px-4 py-3 text-right font-medium text-[var(--foreground)]">
                              {doc.chunks}
                            </td>
                            <td className="px-4 py-3">
                              <div className="flex items-center justify-end gap-1">
                                <Button
                                  type="button"
                                  variant="ghost"
                                  size="sm"
                                  onClick={() => setPreviewDoc(doc)}
                                  className="h-8 gap-1.5 px-2.5 text-xs text-[var(--brand)] hover:bg-[var(--brand-soft)] hover:text-[var(--brand)]"
                                  aria-label={`Open ${doc.filename} PDF`}
                                >
                                  <ExternalLink className="h-3.5 w-3.5" />
                                  <span>Open PDF</span>
                                </Button>
                                <Button
                                  type="button"
                                  variant="ghost"
                                  size="icon-sm"
                                  onClick={() => setInfoDoc(doc)}
                                  aria-label={`View info for ${doc.filename}`}
                                >
                                  <Info className="h-4 w-4 text-[var(--foreground)]/80" />
                                </Button>
                                <Button
                                  type="button"
                                  variant="ghost"
                                  size="icon-sm"
                                  disabled={isDeleting}
                                  onClick={() => setDeleteDoc(doc)}
                                  className="text-[var(--danger)] hover:bg-[var(--danger-soft)] hover:text-[var(--danger)]"
                                  aria-label={`Delete ${doc.filename}`}
                                >
                                  {isDeleting ? (
                                    <Loader2 className="h-4 w-4 animate-spin" />
                                  ) : (
                                    <Trash2 className="h-4 w-4" />
                                  )}
                                </Button>
                              </div>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>

                {/* Mobile Card List */}
                <div className="divide-y divide-[var(--border)] md:hidden">
                  {filteredAndSorted.map((doc) => {
                    const isDeleting = deletingIds.has(doc.document_id);
                    return (
                      <div key={doc.document_id} className="flex items-center gap-3 p-3.5">
                        <PdfFileBadge />
                        <div className="min-w-0 flex-1">
                          <p className="truncate text-sm font-semibold text-[var(--foreground)]">
                            {doc.filename}
                          </p>
                          <p className="mt-0.5 text-xs text-[var(--muted-foreground)]">
                            {doc.pages} {doc.pages === 1 ? "page" : "pages"} • {doc.chunks}{" "}
                            {doc.chunks === 1 ? "chunk" : "chunks"}
                          </p>
                        </div>
                        <div className="flex shrink-0 items-center gap-0.5">
                          <Button
                            type="button"
                            variant="ghost"
                            size="icon-sm"
                            onClick={() => setPreviewDoc(doc)}
                            className="text-[var(--brand)] hover:bg-[var(--brand-soft)] hover:text-[var(--brand)]"
                            aria-label={`Open ${doc.filename} PDF`}
                          >
                            <ExternalLink className="h-4 w-4" />
                          </Button>
                          <Button
                            type="button"
                            variant="ghost"
                            size="icon-sm"
                            onClick={() => setInfoDoc(doc)}
                            aria-label={`Info for ${doc.filename}`}
                          >
                            <Info className="h-4 w-4" />
                          </Button>
                          <Button
                            type="button"
                            variant="ghost"
                            size="icon-sm"
                            disabled={isDeleting}
                            onClick={() => setDeleteDoc(doc)}
                            className="text-[var(--danger)] hover:bg-[var(--danger-soft)]"
                            aria-label={`Delete ${doc.filename}`}
                          >
                            {isDeleting ? (
                              <Loader2 className="h-4 w-4 animate-spin" />
                            ) : (
                              <Trash2 className="h-4 w-4" />
                            )}
                          </Button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}
          </section>
        </motion.div>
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
}

function StatCard({
  icon: Icon,
  label,
  value,
}: {
  icon: React.ComponentType<{ className?: string; strokeWidth?: number }>;
  label: string;
  value: number | null;
}) {
  return (
    <div className="flex items-center gap-4 rounded-2xl border border-[var(--border)] bg-[var(--surface)] px-5 py-4 shadow-[var(--shadow-xs)]">
      <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-[var(--border)] bg-[var(--sidebar)] text-[var(--foreground)]">
        <Icon className="h-5 w-5" strokeWidth={1.75} />
      </div>
      <div className="min-w-0">
        <p className="text-xs font-medium text-[var(--muted-foreground)]">{label}</p>
        {value === null ? (
          <Skeleton className="mt-1.5 h-7 w-14" />
        ) : (
          <p className="mt-0.5 text-2xl font-bold leading-none tracking-tight text-[var(--foreground)]">
            {value}
          </p>
        )}
      </div>
    </div>
  );
}
