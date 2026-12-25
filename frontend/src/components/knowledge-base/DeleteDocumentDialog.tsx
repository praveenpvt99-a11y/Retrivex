import { ConfirmDialog } from "@/components/shared/ConfirmDialog";
import type { IndexedDocument } from "@/types/api";

interface DeleteDocumentDialogProps {
  document: IndexedDocument | null;
  open: boolean;
  isDeleting?: boolean;
  onOpenChange: (open: boolean) => void;
  onConfirm: (doc: IndexedDocument) => Promise<void>;
}

export function DeleteDocumentDialog({
  document,
  open,
  isDeleting = false,
  onOpenChange,
  onConfirm,
}: DeleteDocumentDialogProps) {
  if (!document) return null;

  return (
    <ConfirmDialog
      open={open}
      onOpenChange={onOpenChange}
      title="Delete indexed document?"
      description={`This will permanently remove "${document.filename}", its stored PDF file, and its ${document.chunks} indexed ${
        document.chunks === 1 ? "chunk" : "chunks"
      } from your private Supabase knowledge base. Existing conversation history will not be deleted.`}
      confirmLabel="Delete document"
      destructive
      isLoading={isDeleting}
      onConfirm={() => onConfirm(document)}
    />
  );
}
