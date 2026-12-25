import { useMemo, useState } from "react";
import { motion } from "framer-motion";
import {
  History,
  Loader2,
  Menu,
  MessageSquare,
  Pencil,
  Plus,
  RefreshCw,
  Search,
  Trash2,
} from "lucide-react";
import { Link, useNavigate } from "react-router-dom";
import { toast } from "sonner";
import { ConfirmDialog } from "@/components/shared/ConfirmDialog";
import { EmptyState } from "@/components/shared/EmptyState";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { useApp } from "@/context/AppContext";
import type { Conversation } from "@/types/conversation";
import { formatDateTime, formatRelativeTime, groupConversationsByDate } from "@/utils/date";
import { cn } from "@/lib/utils";

export function HistoryPage() {
  const {
    conversations,
    conversationsLoading,
    conversationsError,
    refreshConversations,
    renameConversation,
    deleteConversation,
    clearAllConversations,
    setMobileSidebarOpen,
  } = useApp();
  const navigate = useNavigate();

  const [query, setQuery] = useState("");
  const [renamingConv, setRenamingConv] = useState<Conversation | null>(null);
  const [renameValue, setRenameValue] = useState("");
  const [isRenaming, setIsRenaming] = useState(false);
  const [deletingConv, setDeletingConv] = useState<Conversation | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);
  const [confirmClearAll, setConfirmClearAll] = useState(false);
  const [isClearingAll, setIsClearingAll] = useState(false);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return conversations;
    return conversations.filter(
      (c) =>
        c.title.toLowerCase().includes(q) ||
        c.messages.some((m) => m.content.toLowerCase().includes(q)),
    );
  }, [conversations, query]);

  const groups = useMemo(() => groupConversationsByDate(filtered), [filtered]);

  const openRename = (conv: Conversation) => {
    setRenamingConv(conv);
    setRenameValue(conv.title);
  };

  const submitRename = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!renamingConv) return;
    const trimmed = renameValue.trim();
    if (!trimmed) {
      toast.error("Conversation title cannot be empty.");
      return;
    }
    setIsRenaming(true);
    const ok = await renameConversation(renamingConv.id, trimmed);
    setIsRenaming(false);
    if (ok) {
      toast.success("Conversation renamed.");
      setRenamingConv(null);
    }
  };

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
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-[var(--brand-tint)] bg-[var(--brand-soft)] text-[var(--brand)]">
              <History className="h-4.5 w-4.5" strokeWidth={1.85} />
            </div>
            <div className="min-w-0">
              <h1 className="truncate text-base font-bold tracking-tight text-[var(--foreground)] sm:text-lg">
                Conversation History
              </h1>
              <p className="hidden truncate text-xs text-[var(--muted-foreground)] sm:block">
                Synced to your account • {conversations.length}{" "}
                {conversations.length === 1 ? "conversation" : "conversations"}
              </p>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => void refreshConversations()}
            disabled={conversationsLoading}
          >
            <RefreshCw className={cn("h-3.5 w-3.5", conversationsLoading && "animate-spin")} />
            <span className="hidden sm:inline">Refresh</span>
          </Button>
          {conversations.length > 0 && (
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => setConfirmClearAll(true)}
              className="text-[var(--danger)] hover:bg-[var(--danger-soft)] hover:text-[var(--danger)]"
            >
              <Trash2 className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Clear History</span>
            </Button>
          )}
          <Button asChild size="sm">
            <Link to="/">
              <Plus className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">New Chat</span>
            </Link>
          </Button>
        </div>
      </header>

      {/* Main Content */}
      <div className="flex-1 overflow-y-auto px-4 py-6 sm:px-8 scrollbar-thin">
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.25, ease: [0.22, 1, 0.36, 1] }}
          className="mx-auto w-full max-w-4xl space-y-6"
        >
          {conversations.length > 0 && (
            <div className="relative">
              <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--muted-foreground)]" />
              <Input
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search conversation titles and messages..."
                className="h-10 pl-10"
                aria-label="Search conversations"
              />
            </div>
          )}

          {conversationsLoading ? (
            <div className="space-y-3 rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-4">
              <Skeleton className="h-12 w-full rounded-xl" />
              <Skeleton className="h-12 w-full rounded-xl" />
              <Skeleton className="h-12 w-full rounded-xl" />
            </div>
          ) : conversationsError ? (
            <div className="rounded-2xl border border-red-200 bg-[var(--danger-soft)]/50 p-6 text-center dark:border-red-900/60">
              <p className="text-sm font-semibold text-[var(--danger)]">
                Could not load conversation history
              </p>
              <p className="mt-1 text-xs text-[var(--muted-foreground)]">{conversationsError}</p>
              <Button
                type="button"
                variant="outline"
                size="sm"
                className="mt-4"
                onClick={() => void refreshConversations()}
              >
                <RefreshCw className="h-3.5 w-3.5" />
                Try again
              </Button>
            </div>
          ) : conversations.length === 0 ? (
            <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface)]">
              <EmptyState
                icon={MessageSquare}
                title="No conversations yet"
                description="Your questions, answers, and citations will be saved securely to your account."
                action={
                  <Button asChild>
                    <Link to="/">Ask your first question</Link>
                  </Button>
                }
              />
            </div>
          ) : groups.length === 0 ? (
            <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface)]">
              <EmptyState
                icon={Search}
                title="No matching conversations"
                description={`No conversation matches "${query.trim()}".`}
              />
            </div>
          ) : (
            <div className="space-y-6">
              {groups.map((group) => (
                <section key={group.label} className="space-y-2.5">
                  <h2 className="px-1 text-xs font-semibold uppercase tracking-wide text-[var(--muted-foreground)]">
                    {group.label}
                  </h2>
                  <div className="divide-y divide-[var(--border)] overflow-hidden rounded-2xl border border-[var(--border)] bg-[var(--surface)] shadow-[var(--shadow-xs)]">
                    {group.items.map((conv) => {
                      const messageCount = conv.messages.length;
                      return (
                        <div
                          key={conv.id}
                          className="group flex items-center gap-3 px-4 py-3.5 transition-colors hover:bg-[var(--sidebar)]/50"
                        >
                          <button
                            type="button"
                            onClick={() => navigate(`/chat/${conv.id}`)}
                            className="flex min-w-0 flex-1 items-center gap-3 text-left"
                          >
                            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[var(--sidebar)] text-[var(--muted-foreground)] transition-colors group-hover:bg-[var(--brand-soft)] group-hover:text-[var(--brand)]">
                              <MessageSquare className="h-4 w-4" strokeWidth={1.8} />
                            </div>
                            <div className="min-w-0 flex-1">
                              <p className="truncate text-sm font-semibold text-[var(--foreground)]">
                                {conv.title}
                              </p>
                              <p className="mt-0.5 text-xs text-[var(--muted-foreground)]">
                                {messageCount} {messageCount === 1 ? "message" : "messages"} •{" "}
                                <span title={formatDateTime(conv.updatedAt)}>
                                  {formatRelativeTime(conv.updatedAt)}
                                </span>
                              </p>
                            </div>
                          </button>

                          <div className="flex shrink-0 items-center gap-1">
                            <Button
                              type="button"
                              variant="ghost"
                              size="icon-sm"
                              onClick={() => openRename(conv)}
                              aria-label={`Rename ${conv.title}`}
                            >
                              <Pencil className="h-4 w-4 text-[var(--foreground)]/80" />
                            </Button>
                            <Button
                              type="button"
                              variant="ghost"
                              size="icon-sm"
                              onClick={() => setDeletingConv(conv)}
                              className="text-[var(--danger)] hover:bg-[var(--danger-soft)] hover:text-[var(--danger)]"
                              aria-label={`Delete ${conv.title}`}
                            >
                              <Trash2 className="h-4 w-4" />
                            </Button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </section>
              ))}
            </div>
          )}
        </motion.div>
      </div>

      {/* Rename Dialog */}
      <Dialog
        open={Boolean(renamingConv)}
        onOpenChange={(next) => (!next && !isRenaming ? setRenamingConv(null) : undefined)}
      >
        <DialogContent className="max-w-md">
          <form onSubmit={(e) => void submitRename(e)} className="space-y-4">
            <DialogHeader>
              <DialogTitle>Rename conversation</DialogTitle>
              <DialogDescription>Choose a concise title for this conversation.</DialogDescription>
            </DialogHeader>
            <Input
              autoFocus
              value={renameValue}
              onChange={(e) => setRenameValue(e.target.value)}
              placeholder="Conversation title"
              maxLength={120}
              disabled={isRenaming}
            />
            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                disabled={isRenaming}
                onClick={() => setRenamingConv(null)}
              >
                Cancel
              </Button>
              <Button type="submit" disabled={isRenaming}>
                {isRenaming && <Loader2 className="h-4 w-4 animate-spin" />}
                Save title
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Delete Single Conversation Confirmation */}
      <ConfirmDialog
        open={Boolean(deletingConv)}
        onOpenChange={(next) => (!next && !isDeleting ? setDeletingConv(null) : undefined)}
        title="Delete conversation?"
        description={`This permanently deletes "${deletingConv?.title ?? ""}" and its messages from your account. Your indexed PDF documents will not be affected.`}
        confirmLabel="Delete"
        destructive
        isLoading={isDeleting}
        onConfirm={async () => {
          if (!deletingConv) return;
          setIsDeleting(true);
          const ok = await deleteConversation(deletingConv.id);
          setIsDeleting(false);
          if (ok) {
            toast.success("Conversation deleted.");
            setDeletingConv(null);
          }
        }}
      />

      {/* Clear All History Confirmation */}
      <ConfirmDialog
        open={confirmClearAll}
        onOpenChange={(next) => (!isClearingAll ? setConfirmClearAll(next) : undefined)}
        title="Clear all conversation history?"
        description="This permanently removes all saved conversations and messages from your account in Supabase. Your indexed PDF documents remain untouched."
        confirmLabel="Clear all history"
        destructive
        isLoading={isClearingAll}
        onConfirm={async () => {
          setIsClearingAll(true);
          const ok = await clearAllConversations();
          setIsClearingAll(false);
          if (ok) {
            toast.success("Conversation history cleared.");
            setConfirmClearAll(false);
          }
        }}
      />
    </div>
  );
}
