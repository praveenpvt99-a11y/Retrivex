import { useEffect, useRef } from "react";
import { FilePlus2, Loader2, Send } from "lucide-react";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { MAX_QUESTION_LENGTH } from "@/utils/file";
import { cn } from "@/lib/utils";

interface ChatComposerProps {
  value: string;
  onChange: (value: string) => void;
  onSubmit: () => void;
  onAttachPdf?: (file: File) => void;
  isSubmitting?: boolean;
  isUploading?: boolean;
  placeholder?: string;
  variant?: "hero" | "docked";
  autoFocus?: boolean;
  inputRef?: React.RefObject<HTMLTextAreaElement | null>;
}

export function ChatComposer({
  value,
  onChange,
  onSubmit,
  onAttachPdf,
  isSubmitting = false,
  isUploading = false,
  placeholder = "Ask anything from your knowledge base...",
  variant = "docked",
  autoFocus = false,
  inputRef: externalRef,
}: ChatComposerProps) {
  const internalRef = useRef<HTMLTextAreaElement | null>(null);
  const textareaRef = externalRef ?? internalRef;
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    const el = textareaRef.current;
    if (!el) return;
    el.style.height = "auto";
    const maxHeight = variant === "hero" ? 160 : 180;
    el.style.height = `${Math.min(el.scrollHeight, maxHeight)}px`;
  }, [value, variant, textareaRef]);

  const trimmedLen = value.trim().length;
  const isOverLimit = value.length > MAX_QUESTION_LENGTH;
  const canSend = trimmedLen > 0 && !isOverLimit && !isSubmitting;

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      if (canSend) {
        onSubmit();
      }
    }
  };

  return (
    <div className="w-full">
      <div
        className={cn(
          "relative flex items-end gap-2 rounded-2xl border border-[var(--border)] bg-[var(--surface)] transition-all duration-150 focus-within:border-[var(--brand)]/50",
          variant === "hero"
            ? "px-3 py-2.5 shadow-[var(--shadow-composer)] focus-within:shadow-[var(--shadow-composer-focus)]"
            : "px-3 py-2 shadow-[var(--shadow-sm)] focus-within:shadow-[var(--shadow-composer-focus)]",
          isOverLimit && "border-[var(--danger)] focus-within:border-[var(--danger)]",
        )}
      >
        {onAttachPdf && (
          <>
            <input
              ref={fileInputRef}
              type="file"
              accept=".pdf,application/pdf"
              className="hidden"
              onChange={(e) => {
                const file = e.target.files?.[0];
                if (file) onAttachPdf(file);
                if (fileInputRef.current) fileInputRef.current.value = "";
              }}
            />
            <Tooltip>
              <TooltipTrigger asChild>
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  disabled={isUploading}
                  className={cn(
                    "flex shrink-0 items-center justify-center rounded-xl text-[var(--foreground)]/80 transition-colors hover:bg-[var(--sidebar)] hover:text-[var(--foreground)] disabled:opacity-50",
                    variant === "hero" ? "h-10 w-10" : "h-9 w-9",
                  )}
                  aria-label="Attach and index a PDF document"
                >
                  {isUploading ? (
                    <Loader2 className="h-[19px] w-[19px] animate-spin text-[var(--brand)]" />
                  ) : (
                    <FilePlus2 className="h-[19px] w-[19px]" strokeWidth={1.75} />
                  )}
                </button>
              </TooltipTrigger>
              <TooltipContent>Upload PDF to Knowledge Base</TooltipContent>
            </Tooltip>
          </>
        )}

        <textarea
          ref={textareaRef}
          rows={1}
          value={value}
          autoFocus={autoFocus}
          onChange={(e) => onChange(e.target.value)}
          onKeyDown={handleKeyDown}
          placeholder={placeholder}
          aria-label="Ask a question"
          className={cn(
            "min-h-[38px] flex-1 resize-none bg-transparent py-2 text-[14.5px] leading-relaxed text-[var(--foreground)] placeholder:text-[var(--muted-foreground)] focus:outline-none scrollbar-thin",
            variant === "hero" && "min-h-[40px] text-[15px]",
          )}
        />

        <Tooltip>
          <TooltipTrigger asChild>
            <button
              type="button"
              onClick={() => {
                if (canSend) onSubmit();
              }}
              disabled={!canSend}
              aria-label="Send question"
              className={cn(
                "flex shrink-0 items-center justify-center rounded-xl bg-[var(--brand)] text-white shadow-[var(--shadow-xs)] transition-all duration-150 hover:bg-[var(--brand-hover)] active:scale-[0.97] disabled:opacity-45 disabled:hover:bg-[var(--brand)]",
                variant === "hero" ? "h-10 w-10" : "h-9 w-9",
              )}
            >
              {isSubmitting ? (
                <Loader2 className="h-[17px] w-[17px] animate-spin" />
              ) : (
                <Send className="h-[17px] w-[17px] -translate-x-[1px] translate-y-[0.5px]" strokeWidth={1.9} />
              )}
            </button>
          </TooltipTrigger>
          <TooltipContent>Send question (Enter)</TooltipContent>
        </Tooltip>
      </div>

      {/* Character counter when close to or over limit */}
      {value.length > MAX_QUESTION_LENGTH - 300 && (
        <div
          className={cn(
            "mt-1.5 pr-1 text-right text-[11px]",
            isOverLimit ? "font-medium text-[var(--danger)]" : "text-[var(--muted-foreground)]",
          )}
        >
          {value.length} / {MAX_QUESTION_LENGTH} characters
        </div>
      )}
    </div>
  );
}
