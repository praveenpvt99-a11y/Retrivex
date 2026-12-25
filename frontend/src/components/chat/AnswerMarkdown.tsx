import { useState } from "react";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import { Check, Copy } from "lucide-react";
import type { SourceCitation } from "@/types/api";
import { CITATION_HREF_PREFIX, linkifyCitations } from "@/utils/citations";
import { cn } from "@/lib/utils";

interface AnswerMarkdownProps {
  content: string;
  sources: SourceCitation[];
  activeCitation?: number | null;
  onCitationClick?: (citation: number) => void;
}

function CodeBlock({
  className,
  children,
}: {
  className?: string;
  children?: React.ReactNode;
}) {
  const [copied, setCopied] = useState(false);
  const codeText = String(children ?? "").replace(/\n$/, "");
  const langMatch = /language-(\w+)/.exec(className ?? "");
  const language = langMatch ? langMatch[1] : "";

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(codeText);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      // ignore
    }
  };

  return (
    <div className="my-3 overflow-hidden rounded-xl border border-zinc-800 bg-[#18181b] text-zinc-100">
      <div className="flex items-center justify-between border-b border-zinc-800 bg-zinc-900/90 px-3.5 py-1.5 text-[11px]">
        <span className="font-mono text-zinc-400">{language || "code"}</span>
        <button
          type="button"
          onClick={() => void handleCopy()}
          className="inline-flex items-center gap-1 rounded px-1.5 py-0.5 text-zinc-300 transition-colors hover:bg-zinc-800 hover:text-white"
        >
          {copied ? (
            <>
              <Check className="h-3 w-3 text-emerald-400" />
              <span>Copied</span>
            </>
          ) : (
            <>
              <Copy className="h-3 w-3" />
              <span>Copy</span>
            </>
          )}
        </button>
      </div>
      <pre className="!my-0 !rounded-none !border-0 !bg-transparent p-3.5 overflow-x-auto">
        <code className={cn("!bg-transparent !p-0 text-[13px] leading-relaxed", className)}>
          {codeText}
        </code>
      </pre>
    </div>
  );
}

export function AnswerMarkdown({
  content,
  sources,
  activeCitation,
  onCitationClick,
}: AnswerMarkdownProps) {
  const validCitations = new Set(sources.map((s) => s.citation));
  const processed = linkifyCitations(content, validCitations);

  return (
    <div className="retrivex-prose">
      <ReactMarkdown
        remarkPlugins={[remarkGfm]}
        components={{
          pre({ children }) {
            return <>{children}</>;
          },
          code({ className, children, ...props }) {
            const isBlock = Boolean(className) || String(children).includes("\n");
            if (isBlock) {
              return <CodeBlock className={className}>{children}</CodeBlock>;
            }
            return (
              <code className={className} {...props}>
                {children}
              </code>
            );
          },
          a({ href, children }) {
            if (href && href.startsWith(CITATION_HREF_PREFIX)) {
              const num = Number.parseInt(href.slice(CITATION_HREF_PREFIX.length), 10);
              const matchedSource = sources.find((s) => s.citation === num);
              const isActive = activeCitation === num;
              return (
                <button
                  type="button"
                  onClick={() => onCitationClick?.(num)}
                  title={
                    matchedSource
                      ? `Source [${num}]: ${matchedSource.file}, Page ${matchedSource.page}`
                      : `Source [${num}]`
                  }
                  className={cn(
                    "mx-0.5 inline-flex h-[18px] min-w-[18px] -translate-y-[1px] items-center justify-center rounded-md border px-1 align-middle text-[10.5px] font-semibold leading-none transition-colors",
                    isActive
                      ? "border-[var(--brand)] bg-[var(--brand)] text-white"
                      : "border-[var(--brand-tint)] bg-[var(--brand-soft)] text-[var(--brand)] hover:border-[var(--brand)]/50 hover:bg-[var(--brand-tint)]",
                  )}
                >
                  {children}
                </button>
              );
            }

            return (
              <a href={href} target="_blank" rel="noopener noreferrer">
                {children}
              </a>
            );
          },
          table({ children }) {
            return (
              <div className="my-3 overflow-x-auto rounded-lg border border-[var(--border)]">
                <table className="!my-0 !border-0">{children}</table>
              </div>
            );
          },
        }}
      >
        {processed}
      </ReactMarkdown>
    </div>
  );
}
