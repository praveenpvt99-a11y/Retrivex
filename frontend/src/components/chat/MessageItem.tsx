import { AlertCircle, Check, Copy, RefreshCw, RotateCcw } from "lucide-react";
import { useState } from "react";
import { RetrivexLogo } from "@/components/brand/RetrivexLogo";
import { AnswerMarkdown } from "@/components/chat/AnswerMarkdown";
import { SourceCard } from "@/components/chat/SourceCard";
import { Button } from "@/components/ui/button";
import type { ChatMessage } from "@/types/conversation";
import { formatRelativeTime } from "@/utils/date";
import { cn } from "@/lib/utils";

interface MessageItemProps {
  message: ChatMessage;
  isBusy?: boolean;
  activeCitation?: number | null;
  onSelectSource?: (messageId: string, citation: number) => void;
  onRegenerate?: (messageId: string) => void;
  onRetry?: (messageId: string) => void;
}

export function MessageItem({
  message,
  isBusy = false,
  activeCitation,
  onSelectSource,
  onRegenerate,
  onRetry,
}: MessageItemProps) {
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(message.content);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      // Clipboard unavailable
    }
  };

  if (message.role === "user") {
    return (
      <div className="flex justify-end">
        <div className="max-w-[85%] sm:max-w-[75%] rounded-2xl rounded-tr-sm border border-[var(--border)] bg-[var(--sidebar)] px-4 py-3 text-[14.5px] leading-relaxed text-[var(--foreground)] shadow-[var(--shadow-xs)]">
          <p className="whitespace-pre-wrap break-words">{message.content}</p>
        </div>
      </div>
    );
  }

  // Error assistant message
  if (message.status === "error") {
    return (
      <div className="flex items-start gap-3">
        <div className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-xl border border-[var(--border)] bg-[var(--surface)] shadow-[var(--shadow-xs)]">
          <RetrivexLogo className="h-5 w-5" />
        </div>
        <div className="min-w-0 flex-1 rounded-2xl border border-red-200 dark:border-red-900/60 bg-[var(--danger-soft)]/50 px-4 py-3.5">
          <div className="flex items-start gap-2.5">
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-[var(--danger)]" />
            <div className="min-w-0 flex-1">
              <p className="text-sm font-semibold text-[var(--danger)]">
                Could not generate an answer
              </p>
              <p className="mt-1 text-xs leading-relaxed text-[var(--foreground)]/80">
                {message.errorMessage || "An error occurred while contacting the Retrivex backend."}
              </p>
              {onRetry && (
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  disabled={isBusy}
                  onClick={() => onRetry(message.id)}
                  className="mt-3"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                  Retry request
                </Button>
              )}
            </div>
          </div>
        </div>
      </div>
    );
  }

  const sources = message.sources ?? [];

  return (
    <div className="flex items-start gap-3">
      <div className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-xl border border-[var(--border)] bg-[var(--surface)] shadow-[var(--shadow-xs)]">
        <RetrivexLogo className="h-5 w-5" />
      </div>

      <div className="min-w-0 flex-1 space-y-3">
        <div className="flex items-center gap-2">
          <span className="text-xs font-semibold text-[var(--foreground)]">Retrivex</span>
          <span className="text-[11px] text-[var(--muted-foreground)]">
            {formatRelativeTime(message.createdAt)}
          </span>
        </div>

        <AnswerMarkdown
          content={message.content}
          sources={sources}
          activeCitation={activeCitation}
          onCitationClick={(citation) => onSelectSource?.(message.id, citation)}
        />

        {/* Sources Grid */}
        {sources.length > 0 && (
          <div className="pt-1">
            <p className="mb-2 text-[11px] font-semibold uppercase tracking-wide text-[var(--muted-foreground)]">
              Cited Sources ({sources.length})
            </p>
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-3">
              {sources.map((src) => (
                <SourceCard
                  key={`${src.citation}-${src.chunk_id ?? src.document_id ?? `${src.file}-${src.page}`}`}
                  source={src}
                  compact
                  active={activeCitation === src.citation}
                  onClick={() => onSelectSource?.(message.id, src.citation)}
                />
              ))}
            </div>
          </div>
        )}

        {/* Action Bar */}
        <div className="flex items-center gap-1 pt-0.5">
          <button
            type="button"
            onClick={() => void handleCopy()}
            className="inline-flex h-7 items-center gap-1.5 rounded-lg px-2 text-xs font-medium text-[var(--muted-foreground)] transition-colors hover:bg-[var(--sidebar)] hover:text-[var(--foreground)]"
          >
            {copied ? (
              <>
                <Check className="h-3.5 w-3.5 text-[var(--brand)]" />
                <span className="text-[var(--brand)]">Copied</span>
              </>
            ) : (
              <>
                <Copy className="h-3.5 w-3.5" />
                <span>Copy answer</span>
              </>
            )}
          </button>

          {onRegenerate && (
            <button
              type="button"
              onClick={() => onRegenerate(message.id)}
              disabled={isBusy}
              className="inline-flex h-7 items-center gap-1.5 rounded-lg px-2 text-xs font-medium text-[var(--muted-foreground)] transition-colors hover:bg-[var(--sidebar)] hover:text-[var(--foreground)] disabled:opacity-50"
            >
              <RefreshCw className={cn("h-3.5 w-3.5", isBusy && "animate-spin")} />
              <span>Regenerate</span>
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
