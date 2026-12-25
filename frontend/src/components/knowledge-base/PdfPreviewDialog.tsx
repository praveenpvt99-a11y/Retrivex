import { useEffect, useState } from "react";
import { AlertCircle, ExternalLink, FileText, Loader2, RefreshCw, X } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { PdfFileBadge } from "@/components/knowledge-base/DocumentCard";
import { ApiError, fetchDocumentPdfBlob } from "@/services/api";

interface PdfPreviewDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  documentId: string | null;
  filename: string;
  page?: number;
}

type ViewerStatus = "loading" | "ready" | "error";

export function PdfPreviewDialog({
  open,
  onOpenChange,
  documentId,
  filename,
  page,
}: PdfPreviewDialogProps) {
  const [status, setStatus] = useState<ViewerStatus>("loading");
  const [blobUrl, setBlobUrl] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string>("");
  const [errorCode, setErrorCode] = useState<number>(0);
  const [reloadNonce, setReloadNonce] = useState<number>(0);

  const hasValidPage = typeof page === "number" && Number.isFinite(page) && page >= 1;
  const pageNumber = hasValidPage ? Math.floor(page) : undefined;
  const previewUrl = blobUrl
    ? pageNumber
      ? `${blobUrl}#page=${pageNumber}`
      : blobUrl
    : "";

  useEffect(() => {
    if (!open || !documentId) {
      setBlobUrl(null);
      return;
    }

    const controller = new AbortController();
    let createdObjectUrl: string | null = null;
    setStatus("loading");
    setErrorMessage("");
    setErrorCode(0);
    setBlobUrl(null);

    fetchDocumentPdfBlob(documentId, controller.signal)
      .then((blob) => {
        if (controller.signal.aborted) return;
        const pdfBlob =
          blob.type === "application/pdf"
            ? blob
            : new Blob([blob], { type: "application/pdf" });
        createdObjectUrl = URL.createObjectURL(pdfBlob);
        setBlobUrl(createdObjectUrl);
        setStatus("ready");
      })
      .catch((error: unknown) => {
        if (error instanceof DOMException && error.name === "AbortError") return;
        if (controller.signal.aborted) return;
        setStatus("error");
        setErrorCode(error instanceof ApiError ? error.status : 0);
        setErrorMessage(
          error instanceof Error ? error.message : "Unable to load the requested PDF document.",
        );
      });

    return () => {
      controller.abort();
      if (createdObjectUrl) {
        URL.revokeObjectURL(createdObjectUrl);
      }
    };
  }, [open, documentId, reloadNonce]);

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        hideClose
        className="flex h-[88vh] w-[calc(100%-1.5rem)] max-w-5xl flex-col gap-0 overflow-hidden p-0 sm:w-[calc(100%-3rem)]"
      >
        {/* Header */}
        <div className="flex shrink-0 items-center justify-between gap-3 border-b border-[var(--border)] bg-[var(--surface)] px-4 py-3 sm:px-5">
          <div className="flex min-w-0 items-center gap-3">
            <PdfFileBadge className="h-9 w-9 rounded-lg" />
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <DialogTitle
                  className="truncate text-sm font-semibold text-[var(--foreground)] sm:text-[15px]"
                  title={filename}
                >
                  {filename}
                </DialogTitle>
                {pageNumber !== undefined && (
                  <span className="shrink-0 rounded-full border border-[var(--brand-tint)] bg-[var(--brand-soft)] px-2 py-0.5 text-[11px] font-semibold text-[var(--brand)]">
                    Page {pageNumber}
                  </span>
                )}
              </div>
              <DialogDescription className="truncate text-[11.5px] text-[var(--muted-foreground)]">
                {pageNumber !== undefined
                  ? `Private PDF preview opened at cited page ${pageNumber}`
                  : "Private indexed PDF document"}
              </DialogDescription>
            </div>
          </div>

          <div className="flex shrink-0 items-center gap-2">
            {status === "ready" && previewUrl && (
              <Button asChild variant="outline" size="sm">
                <a href={previewUrl} target="_blank" rel="noopener noreferrer">
                  <ExternalLink className="h-3.5 w-3.5" />
                  <span className="hidden sm:inline">Open in new tab</span>
                </a>
              </Button>
            )}
            <button
              type="button"
              onClick={() => onOpenChange(false)}
              className="flex h-8 w-8 items-center justify-center rounded-lg text-[var(--muted-foreground)] transition-colors hover:bg-[var(--sidebar)] hover:text-[var(--foreground)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--brand)]/50"
              aria-label="Close PDF preview"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* Viewer Body */}
        <div className="relative flex-1 overflow-hidden bg-[var(--sidebar)]">
          {!documentId ? (
            <div className="flex h-full flex-col items-center justify-center px-6 text-center">
              <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-2xl border border-[var(--border)] bg-[var(--surface)] text-[var(--muted-foreground)]">
                <FileText className="h-5 w-5" />
              </div>
              <p className="text-sm font-semibold text-[var(--foreground)]">
                PDF reference unavailable
              </p>
              <p className="mt-1 max-w-sm text-xs leading-relaxed text-[var(--muted-foreground)]">
                This source does not include a document ID. Regenerate the answer to retrieve the
                original PDF.
              </p>
            </div>
          ) : status === "loading" ? (
            <div className="flex h-full flex-col items-center justify-center gap-3 px-6 text-center">
              <Loader2 className="h-6 w-6 animate-spin text-[var(--brand)]" />
              <div>
                <p className="text-sm font-medium text-[var(--foreground)]">Loading secure PDF...</p>
                <p className="mt-0.5 text-xs text-[var(--muted-foreground)]">
                  Downloading authenticated document from private storage
                </p>
              </div>
            </div>
          ) : status === "error" ? (
            <div className="flex h-full flex-col items-center justify-center px-6 text-center">
              <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-2xl border border-red-200 bg-[var(--danger-soft)]/70 text-[var(--danger)] dark:border-red-900/60">
                <AlertCircle className="h-5 w-5" />
              </div>
              <p className="text-sm font-semibold text-[var(--foreground)]">
                {errorCode === 401
                  ? "Authentication required"
                  : errorCode === 404
                    ? "Original PDF unavailable"
                    : errorCode === 400
                      ? "Invalid document reference"
                      : "Unable to load PDF preview"}
              </p>
              <p className="mt-1.5 max-w-md text-xs leading-relaxed text-[var(--muted-foreground)]">
                {errorMessage}
              </p>
              <div className="mt-5 flex flex-wrap items-center justify-center gap-2">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => setReloadNonce((n) => n + 1)}
                >
                  <RefreshCw className="h-3.5 w-3.5" />
                  Retry
                </Button>
              </div>
            </div>
          ) : (
            <object
              key={`${previewUrl}-${reloadNonce}`}
              data={previewUrl}
              type="application/pdf"
              aria-label={`PDF preview of ${filename}${pageNumber ? `, page ${pageNumber}` : ""}`}
              className="h-full w-full bg-white"
            >
              {/* Fallback for browsers without embedded PDF viewing */}
              <div className="flex h-full flex-col items-center justify-center bg-[var(--sidebar)] px-6 text-center">
                <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-2xl border border-[var(--border)] bg-[var(--surface)] text-[var(--brand)]">
                  <FileText className="h-5 w-5" />
                </div>
                <p className="text-sm font-semibold text-[var(--foreground)]">
                  Embedded PDF viewing is not supported in this browser
                </p>
                <p className="mt-1 max-w-sm text-xs leading-relaxed text-[var(--muted-foreground)]">
                  Open <span className="font-medium text-[var(--foreground)]">{filename}</span> in
                  a new browser tab
                  {pageNumber !== undefined ? ` directly at page ${pageNumber}` : ""}.
                </p>
                <Button asChild size="sm" className="mt-4">
                  <a href={previewUrl} target="_blank" rel="noopener noreferrer">
                    <ExternalLink className="h-3.5 w-3.5" />
                    Open PDF in new tab
                  </a>
                </Button>
              </div>
            </object>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}
