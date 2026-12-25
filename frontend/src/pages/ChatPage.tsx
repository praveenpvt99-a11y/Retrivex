import { useEffect, useMemo, useRef, useState } from "react";
import { motion } from "framer-motion";
import {
  ArrowLeft,
  FileText,
  Info,
  Loader2,
  Menu,
  MessageSquarePlus,
  PanelRightOpen,
} from "lucide-react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { RetrivexLogo } from "@/components/brand/RetrivexLogo";
import { ChatComposer } from "@/components/chat/ChatComposer";
import { MessageItem } from "@/components/chat/MessageItem";
import { SourceInspectorPanel } from "@/components/chat/SourceInspectorPanel";
import { PdfPreviewDialog } from "@/components/knowledge-base/PdfPreviewDialog";
import { EmptyState } from "@/components/shared/EmptyState";
import { Button } from "@/components/ui/button";
import { useApp } from "@/context/AppContext";
import type { SourceCitation } from "@/types/api";

interface PdfViewerTarget {
  documentId: string | null;
  filename: string;
  page?: number;
}

export function ChatPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const {
    getConversation,
    conversationsLoading,
    documents,
    isUploading,
    uploadFiles,
    pendingConversationIds,
    sendQuestionToConversation,
    regenerateAnswer,
    retryMessage,
    setMobileSidebarOpen,
  } = useApp();

  const conversation = id ? getConversation(id) : undefined;
  const isPending = id ? pendingConversationIds.has(id) : false;

  const [draft, setDraft] = useState("");
  const [inspectorOpen, setInspectorOpen] = useState(false);
  const [selectedMessageId, setSelectedMessageId] = useState<string | null>(null);
  const [activeCitation, setActiveCitation] = useState<number | null>(null);
  const [pdfTarget, setPdfTarget] = useState<PdfViewerTarget | null>(null);
  const endOfMessagesRef = useRef<HTMLDivElement | null>(null);

  const messagesCount = conversation?.messages.length ?? 0;

  // Auto-scroll when new messages arrive or loading starts
  useEffect(() => {
    endOfMessagesRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messagesCount, isPending]);

  // Reset inspector selection and preview dialog when switching conversations
  useEffect(() => {
    setSelectedMessageId(null);
    setActiveCitation(null);
    setPdfTarget(null);
  }, [id]);

  // Active message currently inspected in the Source Inspector Panel
  const inspectedMessage = useMemo(() => {
    if (!conversation) return undefined;
    if (selectedMessageId) {
      return conversation.messages.find((m) => m.id === selectedMessageId);
    }
    // Default to latest assistant message that has sources
    for (let i = conversation.messages.length - 1; i >= 0; i -= 1) {
      const msg = conversation.messages[i];
      if (msg.role === "assistant" && msg.sources && msg.sources.length > 0) {
        return msg;
      }
    }
    return undefined;
  }, [conversation, selectedMessageId]);

  const inspectorSources = inspectedMessage?.sources ?? [];

  const handleSelectSource = (messageId: string, citation: number) => {
    setSelectedMessageId(messageId);
    setActiveCitation(citation);
    setInspectorOpen(true);
  };

  const handleOpenPdfFromSource = (source: SourceCitation) => {
    setPdfTarget({
      documentId: source.document_id ?? null,
      filename: source.file,
      page: source.page,
    });
  };

  const handleSend = async () => {
    if (!id || !draft.trim() || isPending) return;
    const text = draft;
    setDraft("");
    await sendQuestionToConversation(id, text);
  };

  if (!conversation) {
    if (conversationsLoading) {
      return (
        <div className="flex h-full flex-col">
          <header className="flex h-14 items-center gap-3 border-b border-[var(--border)] px-4 sm:px-6">
            <span className="text-sm font-semibold text-[var(--muted-foreground)]">
              Loading conversation...
            </span>
          </header>
          <div className="flex flex-1 items-center justify-center p-6">
            <div className="flex items-center gap-2.5 text-sm text-[var(--muted-foreground)]">
              <Loader2 className="h-4 w-4 animate-spin text-[var(--brand)]" />
              <span>Loading your conversation...</span>
            </div>
          </div>
        </div>
      );
    }

    return (
      <div className="flex h-full flex-col">
        <header className="flex h-14 items-center gap-3 border-b border-[var(--border)] px-4 sm:px-6">
          <button
            type="button"
            onClick={() => setMobileSidebarOpen(true)}
            className="flex h-9 w-9 items-center justify-center rounded-lg border border-[var(--border)] bg-[var(--surface)] lg:hidden"
            aria-label="Open navigation menu"
          >
            <Menu className="h-4 w-4" />
          </button>
          <span className="text-sm font-semibold">Conversation</span>
        </header>
        <div className="flex flex-1 items-center justify-center p-6">
          <EmptyState
            icon={MessageSquarePlus}
            title="Conversation not found"
            description="This conversation may have been deleted from your account or belongs to another user."
            action={
              <Button asChild>
                <Link to="/">Start a new conversation</Link>
              </Button>
            }
          />
        </div>
      </div>
    );
  }

  return (
    <div className="flex h-full w-full overflow-hidden">
      {/* Main Chat Column */}
      <div className="flex min-w-0 flex-1 flex-col overflow-hidden bg-[var(--background)]">
        {/* Top Bar */}
        <header className="flex h-14 shrink-0 items-center justify-between gap-3 border-b border-[var(--border)] bg-[var(--surface)]/80 px-4 backdrop-blur-sm sm:px-6">
          <div className="flex min-w-0 items-center gap-2.5">
            <button
              type="button"
              onClick={() => setMobileSidebarOpen(true)}
              className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-[var(--border)] bg-[var(--surface)] lg:hidden"
              aria-label="Open navigation menu"
            >
              <Menu className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={() => navigate("/")}
              className="hidden h-8 w-8 shrink-0 items-center justify-center rounded-lg text-[var(--muted-foreground)] transition-colors hover:bg-[var(--sidebar)] hover:text-[var(--foreground)] sm:flex"
              aria-label="Back to home"
            >
              <ArrowLeft className="h-4 w-4" />
            </button>
            <div className="min-w-0">
              <h1 className="truncate text-sm font-semibold text-[var(--foreground)]">
                {conversation.title}
              </h1>
              <p className="hidden text-[11px] text-[var(--muted-foreground)] sm:block">
                Independent Q&A against indexed PDF documents
              </p>
            </div>
          </div>

          <div className="flex shrink-0 items-center gap-2">
            <Button
              type="button"
              variant={inspectorOpen ? "soft" : "outline"}
              size="sm"
              onClick={() => {
                setInspectorOpen((prev) => {
                  const next = !prev;
                  if (next && activeCitation === null && inspectorSources.length > 0) {
                    setActiveCitation(inspectorSources[0].citation);
                  }
                  return next;
                });
              }}
            >
              {inspectorOpen ? (
                <FileText className="h-3.5 w-3.5" />
              ) : (
                <PanelRightOpen className="h-3.5 w-3.5" />
              )}
              <span className="hidden sm:inline">Sources</span>
              {inspectorSources.length > 0 && (
                <span className="rounded-full bg-[var(--brand-tint)] px-1.5 py-0.5 text-[10px] font-semibold text-[var(--brand)]">
                  {inspectorSources.length}
                </span>
              )}
            </Button>
          </div>
        </header>

        {/* Scrollable Message Stream */}
        <div className="flex-1 overflow-y-auto px-4 py-6 sm:px-6 scrollbar-thin">
          <div className="mx-auto flex w-full max-w-3xl flex-col gap-7">
            {conversation.messages.map((message) => (
              <motion.div
                key={message.id}
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
              >
                <MessageItem
                  message={message}
                  isBusy={isPending}
                  activeCitation={
                    inspectedMessage?.id === message.id && inspectorOpen ? activeCitation : null
                  }
                  onSelectSource={handleSelectSource}
                  onRegenerate={(msgId) => void regenerateAnswer(conversation.id, msgId)}
                  onRetry={(msgId) => void retryMessage(conversation.id, msgId)}
                />
              </motion.div>
            ))}

            {/* Honest loading state — no simulated streaming or fake pipeline stages */}
            {isPending && (
              <motion.div
                initial={{ opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                className="flex items-start gap-3"
              >
                <div className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-xl border border-[var(--border)] bg-[var(--surface)] shadow-[var(--shadow-xs)]">
                  <RetrivexLogo className="h-5 w-5" />
                </div>
                <div className="flex items-center gap-2.5 rounded-2xl border border-[var(--border)] bg-[var(--sidebar)]/60 px-4 py-3 text-sm text-[var(--muted-foreground)]">
                  <Loader2 className="h-4 w-4 animate-spin text-[var(--brand)]" />
                  <span>Generating answer from indexed documents...</span>
                </div>
              </motion.div>
            )}

            <div ref={endOfMessagesRef} />
          </div>
        </div>

        {/* Bottom Docked Composer */}
        <div className="shrink-0 border-t border-[var(--border)] bg-[var(--background)] px-4 pb-4 pt-3 sm:px-6">
          <div className="mx-auto w-full max-w-3xl">
            <ChatComposer
              variant="docked"
              value={draft}
              onChange={setDraft}
              onSubmit={() => void handleSend()}
              onAttachPdf={(file) => void uploadFiles([file])}
              isSubmitting={isPending}
              isUploading={isUploading}
              placeholder="Ask another question about your documents..."
            />
            <div className="mt-2 flex items-center justify-center gap-1.5 text-[11px] text-[var(--muted-foreground)]">
              <Info className="h-3 w-3 shrink-0" />
              <span>
                Each question is answered independently by the backend without prior message
                memory.
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Collapsible Source Inspector Panel */}
      <SourceInspectorPanel
        open={inspectorOpen}
        sources={inspectorSources}
        activeCitation={activeCitation}
        documents={documents}
        isBusy={isPending}
        onSelectCitation={setActiveCitation}
        onOpenPdf={handleOpenPdfFromSource}
        onRegenerate={
          inspectedMessage
            ? () => void regenerateAnswer(conversation.id, inspectedMessage.id)
            : undefined
        }
        onClose={() => setInspectorOpen(false)}
      />

      {/* Embedded Original PDF Preview Dialog */}
      <PdfPreviewDialog
        open={Boolean(pdfTarget)}
        onOpenChange={(next) => (!next ? setPdfTarget(null) : undefined)}
        documentId={pdfTarget?.documentId ?? null}
        filename={pdfTarget?.filename ?? ""}
        page={pdfTarget?.page}
      />
    </div>
  );
}
