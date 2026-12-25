import { useRef, useState } from "react";
import {
  CheckCircle2,
  CloudUpload,
  FileWarning,
  Info,
  Loader2,
  X,
} from "lucide-react";
import type { UploadQueueItem } from "@/hooks/useDocuments";
import { formatFileSize } from "@/utils/file";
import { cn } from "@/lib/utils";

interface DocumentUploadZoneProps {
  onFilesSelected: (files: File[]) => void | Promise<void>;
  isUploading?: boolean;
  compact?: boolean;
  multiple?: boolean;
  uploadQueue?: UploadQueueItem[];
  onClearQueue?: () => void;
  className?: string;
}

export function DocumentUploadZone({
  onFilesSelected,
  isUploading = false,
  compact = false,
  multiple = true,
  uploadQueue = [],
  onClearQueue,
  className,
}: DocumentUploadZoneProps) {
  const inputRef = useRef<HTMLInputElement | null>(null);
  const [isDragging, setIsDragging] = useState(false);

  const handleFiles = (fileList: FileList | null) => {
    if (!fileList || fileList.length === 0) return;
    const files = Array.from(fileList);
    void onFilesSelected(multiple ? files : files.slice(0, 1));
    if (inputRef.current) {
      inputRef.current.value = "";
    }
  };

  return (
    <div className={cn("space-y-2.5", className)}>
      <div
        role="button"
        tabIndex={isUploading ? -1 : 0}
        aria-label="Upload PDF documents"
        aria-disabled={isUploading}
        onClick={() => {
          if (!isUploading) inputRef.current?.click();
        }}
        onKeyDown={(e) => {
          if ((e.key === "Enter" || e.key === " ") && !isUploading) {
            e.preventDefault();
            inputRef.current?.click();
          }
        }}
        onDragEnter={(e) => {
          e.preventDefault();
          e.stopPropagation();
          if (!isUploading) setIsDragging(true);
        }}
        onDragOver={(e) => {
          e.preventDefault();
          e.stopPropagation();
          if (!isUploading) setIsDragging(true);
        }}
        onDragLeave={(e) => {
          e.preventDefault();
          e.stopPropagation();
          setIsDragging(false);
        }}
        onDrop={(e) => {
          e.preventDefault();
          e.stopPropagation();
          setIsDragging(false);
          if (!isUploading) {
            handleFiles(e.dataTransfer.files);
          }
        }}
        className={cn(
          "group relative flex flex-col items-center justify-center rounded-2xl border-[1.5px] border-dashed bg-[var(--surface)] text-center transition-all duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--brand)]/50",
          compact ? "px-4 py-6" : "px-6 py-10",
          isDragging
            ? "border-[var(--brand)] bg-[var(--brand-soft)]"
            : "border-[#cbd5e1] dark:border-zinc-700 hover:border-[var(--brand)]/55",
          isUploading && "cursor-wait opacity-85",
        )}
      >
        <input
          ref={inputRef}
          type="file"
          accept=".pdf,application/pdf"
          multiple={multiple}
          className="hidden"
          onChange={(e) => handleFiles(e.target.files)}
        />

        <div
          className={cn(
            "flex items-center justify-center text-[var(--foreground)] transition-transform duration-150 group-hover:-translate-y-0.5",
            compact ? "mb-2" : "mb-3",
          )}
        >
          {isUploading ? (
            <Loader2
              className={cn("animate-spin text-[var(--brand)]", compact ? "h-8 w-8" : "h-10 w-10")}
              strokeWidth={1.7}
            />
          ) : (
            <CloudUpload
              className={cn(
                isDragging ? "text-[var(--brand)]" : "text-[var(--foreground)]",
                compact ? "h-8 w-8" : "h-10 w-10",
              )}
              strokeWidth={1.65}
            />
          )}
        </div>

        <p
          className={cn(
            "font-semibold tracking-tight text-[var(--foreground)]",
            compact ? "text-[14px]" : "text-[15.5px]",
          )}
        >
          {isUploading
            ? "Indexing PDF document..."
            : isDragging
              ? "Drop PDF files to upload"
              : "Drag & drop PDF files here"}
        </p>

        <p className={cn("mt-0.5 text-[var(--muted-foreground)]", compact ? "text-xs" : "text-sm")}>
          {isUploading
            ? "Extracting text, chunking, and updating the search index"
            : multiple && !compact
              ? "or click to select one or multiple PDFs (uploaded sequentially)"
              : "or click to upload"}
        </p>

        <span className="mt-3 inline-flex items-center rounded-full bg-[var(--brand-tint)]/80 px-3 py-1 text-[11px] font-medium text-[var(--brand)]">
          PDF only • Max 20 MB
        </span>
      </div>

      {/* Upload Queue Feedback (shown when queue items exist) */}
      {uploadQueue.length > 0 && !compact && (
        <div className="rounded-xl border border-[var(--border)] bg-[var(--surface)] overflow-hidden">
          <div className="flex items-center justify-between border-b border-[var(--border)] px-3.5 py-2 bg-[var(--sidebar)]/60">
            <span className="text-xs font-semibold text-[var(--foreground)]">
              Upload Progress ({uploadQueue.filter((i) => i.status !== "queued" && i.status !== "uploading").length}/{uploadQueue.length})
            </span>
            {!isUploading && onClearQueue && (
              <button
                type="button"
                onClick={onClearQueue}
                className="inline-flex items-center gap-1 rounded px-1.5 py-0.5 text-[11px] font-medium text-[var(--muted-foreground)] hover:bg-[var(--sidebar-hover)] hover:text-[var(--foreground)]"
              >
                <X className="h-3 w-3" />
                Dismiss
              </button>
            )}
          </div>
          <ul className="divide-y divide-[var(--border)] max-h-56 overflow-y-auto scrollbar-thin">
            {uploadQueue.map((item) => (
              <li key={item.id} className="flex items-center gap-3 px-3.5 py-2.5 text-xs">
                {item.status === "uploading" ? (
                  <Loader2 className="h-4 w-4 shrink-0 animate-spin text-[var(--brand)]" />
                ) : item.status === "success" ? (
                  <CheckCircle2 className="h-4 w-4 shrink-0 text-[var(--brand)]" />
                ) : item.status === "duplicate" ? (
                  <Info className="h-4 w-4 shrink-0 text-[var(--muted-foreground)]" />
                ) : item.status === "error" ? (
                  <FileWarning className="h-4 w-4 shrink-0 text-[var(--danger)]" />
                ) : (
                  <span className="h-2 w-2 shrink-0 rounded-full bg-zinc-300 dark:bg-zinc-600 mx-1" />
                )}

                <div className="min-w-0 flex-1">
                  <p className="truncate font-medium text-[var(--foreground)]">{item.filename}</p>
                  <p
                    className={cn(
                      "truncate text-[11px]",
                      item.status === "error"
                        ? "text-[var(--danger)]"
                        : item.status === "success"
                          ? "text-[var(--brand)]"
                          : "text-[var(--muted-foreground)]",
                    )}
                  >
                    {item.message ||
                      (item.status === "uploading"
                        ? "Uploading and indexing..."
                        : item.status === "queued"
                          ? `Waiting • ${formatFileSize(item.size)}`
                          : formatFileSize(item.size))}
                  </p>
                </div>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}
