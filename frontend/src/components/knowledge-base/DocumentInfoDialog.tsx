import { useState } from "react";
import { Check, Copy, Database, ExternalLink, FileText, Hash } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { PdfFileBadge } from "@/components/knowledge-base/DocumentCard";
import type { IndexedDocument } from "@/types/api";

interface DocumentInfoDialogProps {
  document: IndexedDocument | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onOpenPdf?: (doc: IndexedDocument) => void;
}

export function DocumentInfoDialog({
  document,
  open,
  onOpenChange,
  onOpenPdf,
}: DocumentInfoDialogProps) {
  const [copied, setCopied] = useState(false);

  if (!document) return null;

  const copyId = async () => {
    try {
      await navigator.clipboard.writeText(document.document_id);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      // Clipboard API unavailable
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <div className="flex items-center gap-3 pr-6">
            <PdfFileBadge />
            <div className="min-w-0">
              <DialogTitle className="truncate" title={document.filename}>
                {document.filename}
              </DialogTitle>
              <DialogDescription>Indexed PDF document metadata</DialogDescription>
            </div>
          </div>
        </DialogHeader>

        <div className="grid grid-cols-2 gap-3 pt-1">
          <div className="rounded-xl border border-[var(--border)] bg-[var(--sidebar)]/60 p-3">
            <div className="flex items-center gap-1.5 text-xs text-[var(--muted-foreground)]">
              <FileText className="h-3.5 w-3.5" />
              <span>Indexed Pages</span>
            </div>
            <p className="mt-1 text-xl font-bold tracking-tight text-[var(--foreground)]">
              {document.pages}
            </p>
          </div>
          <div className="rounded-xl border border-[var(--border)] bg-[var(--sidebar)]/60 p-3">
            <div className="flex items-center gap-1.5 text-xs text-[var(--muted-foreground)]">
              <Database className="h-3.5 w-3.5" />
              <span>Indexed Chunks</span>
            </div>
            <p className="mt-1 text-xl font-bold tracking-tight text-[var(--foreground)]">
              {document.chunks}
            </p>
          </div>
        </div>

        <div className="space-y-2 rounded-xl border border-[var(--border)] bg-[var(--surface)] p-3.5">
          <div className="flex items-center justify-between">
            <span className="flex items-center gap-1.5 text-xs font-medium text-[var(--muted-foreground)]">
              <Hash className="h-3.5 w-3.5" />
              Document ID (UUID)
            </span>
            <Button type="button" variant="ghost" size="sm" onClick={() => void copyId()} className="h-7 px-2 text-xs">
              {copied ? (
                <>
                  <Check className="h-3 w-3 text-[var(--brand)]" />
                  Copied
                </>
              ) : (
                <>
                  <Copy className="h-3 w-3" />
                  Copy
                </>
              )}
            </Button>
          </div>
          <p className="break-all font-mono text-[11.5px] leading-relaxed text-[var(--foreground)] bg-[var(--sidebar)] rounded-lg px-2.5 py-2 border border-[var(--border)]">
            {document.document_id}
          </p>
        </div>

        {onOpenPdf && (
          <Button
            type="button"
            className="w-full"
            onClick={() => {
              onOpenChange(false);
              onOpenPdf(document);
            }}
          >
            <ExternalLink className="h-4 w-4" />
            Open Original PDF
          </Button>
        )}
      </DialogContent>
    </Dialog>
  );
}
