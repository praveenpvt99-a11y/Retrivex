import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { toast } from "sonner";
import {
  deleteDocument as apiDeleteDocument,
  getDocuments as apiGetDocuments,
  uploadDocument as apiUploadDocument,
} from "@/services/api";
import type { IndexedDocument } from "@/types/api";
import type { ActivityEvent } from "@/types/conversation";
import { validatePdfFile } from "@/utils/file";
import { createId } from "@/utils/storage";

export interface UploadQueueItem {
  id: string;
  filename: string;
  size: number;
  status: "queued" | "uploading" | "success" | "duplicate" | "error";
  message?: string;
}

interface UseDocumentsOptions {
  userId: string | null;
  onActivity?: (event: Omit<ActivityEvent, "id" | "timestamp">) => void;
}

export function useDocuments({ userId, onActivity }: UseDocumentsOptions) {
  const [documents, setDocuments] = useState<IndexedDocument[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [isRefreshing, setIsRefreshing] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);
  const [isUploading, setIsUploading] = useState<boolean>(false);
  const [deletingIds, setDeletingIds] = useState<Set<string>>(new Set());
  const [uploadQueue, setUploadQueue] = useState<UploadQueueItem[]>([]);

  const busyUploadRef = useRef(false);
  const activeUserRef = useRef<string | null>(userId);
  const fetchGenRef = useRef<number>(0);

  activeUserRef.current = userId;

  const totalDocuments = documents.length;
  const totalPages = useMemo(
    () => documents.reduce((sum, doc) => sum + (doc.pages || 0), 0),
    [documents],
  );
  const totalChunks = useMemo(
    () => documents.reduce((sum, doc) => sum + (doc.chunks || 0), 0),
    [documents],
  );

  const fetchDocuments = useCallback(async (uid: string, silent = false) => {
    const gen = ++fetchGenRef.current;
    if (silent) {
      setIsRefreshing(true);
    } else {
      setIsLoading(true);
    }

    try {
      const res = await apiGetDocuments();
      if (fetchGenRef.current !== gen || activeUserRef.current !== uid) return;
      const docs = Array.isArray(res.documents) ? res.documents : [];
      setDocuments(docs);
      setError(null);
    } catch (err) {
      if (fetchGenRef.current !== gen || activeUserRef.current !== uid) return;
      setError(err instanceof Error ? err.message : "Failed to load indexed documents.");
    } finally {
      if (fetchGenRef.current === gen && activeUserRef.current === uid) {
        setIsLoading(false);
        setIsRefreshing(false);
      }
    }
  }, []);

  // Reset all document state when logging out or switching accounts.
  useEffect(() => {
    fetchGenRef.current += 1;
    busyUploadRef.current = false;
    setDocuments([]);
    setError(null);
    setUploadQueue([]);
    setIsUploading(false);
    setDeletingIds(new Set());

    if (!userId) {
      setIsLoading(false);
      setIsRefreshing(false);
      return;
    }

    void fetchDocuments(userId, false);
  }, [userId, fetchDocuments]);

  const uploadFiles = useCallback(
    async (files: File[]) => {
      if (files.length === 0 || !userId) return;
      if (busyUploadRef.current) {
        toast.info("An upload is already in progress. Please wait for it to finish.");
        return;
      }

      const ownerUserId = userId;
      busyUploadRef.current = true;
      setIsUploading(true);

      const items: UploadQueueItem[] = files.map((file) => ({
        id: createId(),
        filename: file.name,
        size: file.size,
        status: "queued",
      }));
      setUploadQueue(items);

      let anyIndexed = false;

      for (let i = 0; i < files.length; i += 1) {
        if (activeUserRef.current !== ownerUserId) break;
        const file = files[i];
        const queueItem = items[i];

        const validationError = validatePdfFile(file);
        if (validationError) {
          setUploadQueue((prev) =>
            prev.map((q) =>
              q.id === queueItem.id ? { ...q, status: "error", message: validationError } : q,
            ),
          );
          toast.error(`${file.name}: ${validationError}`);
          onActivity?.({
            type: "error",
            title: "Upload rejected",
            description: `${file.name} — ${validationError}`,
          });
          continue;
        }

        setUploadQueue((prev) =>
          prev.map((q) => (q.id === queueItem.id ? { ...q, status: "uploading" } : q)),
        );

        try {
          const result = await apiUploadDocument(file);
          if (activeUserRef.current !== ownerUserId) break;

          if (result.status === "duplicate") {
            setUploadQueue((prev) =>
              prev.map((q) =>
                q.id === queueItem.id
                  ? { ...q, status: "duplicate", message: result.message || "Already indexed." }
                  : q,
              ),
            );
            toast.info(`${file.name} is already indexed.`);
            onActivity?.({
              type: "duplicate",
              title: "Duplicate document",
              description: `${file.name} is already in your knowledge base.`,
            });
          } else {
            anyIndexed = true;
            const summary = `${result.pages_indexed} ${
              result.pages_indexed === 1 ? "page" : "pages"
            } • ${result.chunks_indexed} ${result.chunks_indexed === 1 ? "chunk" : "chunks"}`;
            setUploadQueue((prev) =>
              prev.map((q) =>
                q.id === queueItem.id
                  ? { ...q, status: "success", message: `Indexed ${summary}` }
                  : q,
              ),
            );
            toast.success(`Indexed ${result.filename}`, { description: summary });
            onActivity?.({
              type: "upload",
              title: "Document indexed",
              description: `${result.filename} (${summary})`,
            });
          }
        } catch (err) {
          if (activeUserRef.current !== ownerUserId) break;
          const msg = err instanceof Error ? err.message : "Upload failed.";
          setUploadQueue((prev) =>
            prev.map((q) =>
              q.id === queueItem.id ? { ...q, status: "error", message: msg } : q,
            ),
          );
          toast.error(`Failed to upload ${file.name}`, { description: msg });
          onActivity?.({
            type: "error",
            title: "Upload failed",
            description: `${file.name} — ${msg}`,
          });
        }
      }

      if (anyIndexed && activeUserRef.current === ownerUserId) {
        await fetchDocuments(ownerUserId, true);
      }

      if (activeUserRef.current === ownerUserId) {
        busyUploadRef.current = false;
        setIsUploading(false);
      }
    },
    [userId, fetchDocuments, onActivity],
  );

  const clearUploadQueue = useCallback(() => {
    setUploadQueue([]);
  }, []);

  const removeDocument = useCallback(
    async (doc: IndexedDocument): Promise<boolean> => {
      if (!userId || deletingIds.has(doc.document_id)) return false;

      const ownerUserId = userId;
      setDeletingIds((prev) => {
        const next = new Set(prev);
        next.add(doc.document_id);
        return next;
      });

      try {
        const res = await apiDeleteDocument(doc.document_id);
        if (activeUserRef.current !== ownerUserId) return false;
        toast.success(`Deleted ${doc.filename}`, {
          description: `Removed ${res.deleted_chunks} indexed ${
            res.deleted_chunks === 1 ? "chunk" : "chunks"
          }.`,
        });
        onActivity?.({
          type: "delete",
          title: "Document deleted",
          description: `${doc.filename} (${res.deleted_chunks} chunks removed)`,
        });
        await fetchDocuments(ownerUserId, true);
        return true;
      } catch (err) {
        if (activeUserRef.current !== ownerUserId) return false;
        const msg = err instanceof Error ? err.message : "Failed to delete document.";
        toast.error(`Could not delete ${doc.filename}`, { description: msg });
        onActivity?.({
          type: "error",
          title: "Delete failed",
          description: `${doc.filename} — ${msg}`,
        });
        return false;
      } finally {
        if (activeUserRef.current === ownerUserId) {
          setDeletingIds((prev) => {
            const next = new Set(prev);
            next.delete(doc.document_id);
            return next;
          });
        }
      }
    },
    [userId, deletingIds, fetchDocuments, onActivity],
  );

  return {
    documents,
    totalDocuments,
    totalPages,
    totalChunks,
    isLoading,
    isRefreshing,
    error,
    isUploading,
    deletingIds,
    uploadQueue,
    refresh: () => (userId ? fetchDocuments(userId, true) : Promise.resolve()),
    uploadFiles,
    clearUploadQueue,
    removeDocument,
  };
}
