import { useRef, useState } from "react";
import { motion } from "framer-motion";
import {
  BookOpen,
  FileText,
  Layers,
  LogOut,
  Menu,
  PanelRightOpen,
  Scale,
  Settings,
  Sparkles,
} from "lucide-react";
import { useNavigate } from "react-router-dom";
import { toast } from "sonner";
import { ChatComposer } from "@/components/chat/ChatComposer";
import { KnowledgeBasePanel } from "@/components/knowledge-base/KnowledgeBasePanel";
import { ActivityPopover } from "@/components/shared/ActivityPopover";
import { WaveDecoration } from "@/components/shared/WaveDecoration";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { useApp } from "@/context/AppContext";
import { useAuth } from "@/hooks/useAuth";
import { getInitial } from "@/utils/storage";

interface SuggestedAction {
  id: string;
  titleTop: string;
  titleBottom: string;
  icon: React.ComponentType<{ className?: string; strokeWidth?: number }>;
  buildPrompt: (docNames: string[]) => string;
}

const SUGGESTED_ACTIONS: SuggestedAction[] = [
  {
    id: "summarize",
    titleTop: "Summarize",
    titleBottom: "a document",
    icon: FileText,
    buildPrompt: (names) =>
      names.length > 0
        ? `Summarize the key points from ${names[0]}.`
        : "Summarize the key points from my indexed documents.",
  },
  {
    id: "explain",
    titleTop: "Explain",
    titleBottom: "a concept",
    icon: BookOpen,
    buildPrompt: () => "Explain the core concept of ",
  },
  {
    id: "compare",
    titleTop: "Compare",
    titleBottom: "information",
    icon: Scale,
    buildPrompt: () => "Compare the differences between ",
  },
  {
    id: "explore",
    titleTop: "Explore",
    titleBottom: "key topics",
    icon: Sparkles,
    buildPrompt: () => "What are the main topics covered across my indexed documents?",
  },
];

export function HomePage() {
  const { user, signOut } = useAuth();
  const {
    documents,
    totalDocuments,
    isUploading,
    uploadFiles,
    startConversationWithQuestion,
    setMobileSidebarOpen,
    rightPanelOpen,
    setRightPanelOpen,
  } = useApp();

  const navigate = useNavigate();
  const [question, setQuestion] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const composerRef = useRef<HTMLTextAreaElement | null>(null);

  const userEmail = user?.email ?? "Account";
  const displayInitial = getInitial(userEmail);

  const handleLogout = async () => {
    const res = await signOut();
    if (res.error) {
      toast.error("Failed to sign out", { description: res.error });
      return;
    }
    toast.success("Signed out.");
    navigate("/login", { replace: true });
  };

  const handleSubmit = async () => {
    if (isSubmitting || !question.trim()) return;
    setIsSubmitting(true);
    const toAsk = question;
    setQuestion("");
    try {
      await startConversationWithQuestion(toAsk);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleActionClick = (action: SuggestedAction) => {
    const prompt = action.buildPrompt(documents.map((d) => d.filename));
    setQuestion(prompt);
    window.setTimeout(() => {
      const el = composerRef.current;
      if (el) {
        el.focus();
        el.setSelectionRange(prompt.length, prompt.length);
      }
    }, 20);
  };

  return (
    <div className="flex h-full w-full overflow-hidden">
      {/* Central Workspace */}
      <section className="relative flex min-w-0 flex-1 flex-col overflow-hidden bg-[var(--background)]">
        {/* Top Utility Header */}
        <header className="relative z-10 flex h-14 shrink-0 items-center justify-between px-4 sm:px-6">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setMobileSidebarOpen(true)}
              className="flex h-9 w-9 items-center justify-center rounded-lg border border-[var(--border)] bg-[var(--surface)] text-[var(--foreground)] hover:bg-[var(--sidebar)] lg:hidden"
              aria-label="Open navigation menu"
            >
              <Menu className="h-4 w-4" />
            </button>
          </div>

          <div className="flex items-center gap-2">
            {/* Open Knowledge Base panel trigger when collapsed (or on smaller viewports) */}
            <Tooltip>
              <TooltipTrigger asChild>
                <button
                  type="button"
                  onClick={() => setRightPanelOpen(true)}
                  className={
                    rightPanelOpen
                      ? "flex h-9 items-center gap-1.5 rounded-full border border-[var(--border)] bg-[var(--surface)] px-3 text-xs font-medium text-[var(--foreground)] hover:bg-[var(--sidebar)] xl:hidden"
                      : "flex h-9 items-center gap-1.5 rounded-full border border-[var(--border)] bg-[var(--surface)] px-3 text-xs font-medium text-[var(--foreground)] hover:bg-[var(--sidebar)]"
                  }
                  aria-label="Open Knowledge Base panel"
                >
                  <PanelRightOpen className="hidden h-4 w-4 xl:block" />
                  <Layers className="h-3.5 w-3.5 xl:hidden" />
                  <span className="hidden sm:inline">Knowledge Base</span>
                  {totalDocuments > 0 && (
                    <span className="rounded-full bg-[var(--brand-soft)] px-1.5 py-0.5 text-[10px] font-semibold text-[var(--brand)]">
                      {totalDocuments}
                    </span>
                  )}
                </button>
              </TooltipTrigger>
              <TooltipContent>Show Knowledge Base panel</TooltipContent>
            </Tooltip>

            <ActivityPopover />

            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <button
                  type="button"
                  className="flex h-9 w-9 items-center justify-center rounded-full bg-[var(--brand-tint)] text-sm font-semibold text-[var(--brand)] transition-opacity hover:opacity-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--brand)]/50"
                  aria-label="Account menu"
                >
                  {displayInitial}
                </button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-60">
                <div className="px-2.5 py-2">
                  <p className="truncate text-xs font-semibold text-[var(--foreground)]">
                    Signed in
                  </p>
                  <p className="truncate text-[11px] text-[var(--muted-foreground)]">{userEmail}</p>
                </div>
                <DropdownMenuSeparator />
                <DropdownMenuItem onClick={() => navigate("/settings")}>
                  <Settings className="h-4 w-4 text-[var(--muted-foreground)]" />
                  <span>Account & Settings</span>
                </DropdownMenuItem>
                <DropdownMenuSeparator />
                <DropdownMenuItem
                  onClick={() => void handleLogout()}
                  className="text-[var(--danger)] focus:bg-[var(--danger-soft)] focus:text-[var(--danger)]"
                >
                  <LogOut className="h-4 w-4" />
                  <span>Log out</span>
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        </header>

        {/* Centered Hero Content */}
        <div className="relative z-10 flex flex-1 flex-col items-center justify-center overflow-y-auto px-5 pb-28 pt-4 sm:px-8 sm:pb-36 scrollbar-thin">
          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
            className="flex w-full max-w-[660px] flex-col items-center text-center"
          >
            {/* Assistant Pill Label */}
            <div className="inline-flex items-center gap-2 rounded-full border border-[var(--brand-tint)] bg-[var(--brand-soft)] px-3.5 py-1.5 text-[12.5px] font-medium text-[var(--foreground)]">
              <Sparkles className="h-3.5 w-3.5 text-[var(--brand)]" strokeWidth={2} />
              <span>Your Document AI Assistant</span>
            </div>

            {/* Hero Headline */}
            <h1 className="mt-6 text-[38px] font-bold leading-[1.08] tracking-[-0.035em] text-[var(--foreground)] sm:text-[48px] xl:text-[54px]">
              Knowledge, <span className="text-[var(--brand)]">unlocked.</span>
            </h1>

            {/* Subtitle */}
            <p className="mt-4 max-w-[460px] text-[15px] leading-relaxed text-[var(--muted-foreground)] sm:text-[16px]">
              Ask questions and discover insights from your documents, with source citations.
            </p>

            {/* Primary Question Composer */}
            <div className="mt-9 w-full">
              <ChatComposer
                variant="hero"
                value={question}
                onChange={setQuestion}
                onSubmit={() => void handleSubmit()}
                onAttachPdf={(file) => void uploadFiles([file])}
                isSubmitting={isSubmitting}
                isUploading={isUploading}
                inputRef={composerRef}
              />
            </div>

            {/* Four Suggested Action Cards */}
            <div className="mt-5 grid w-full grid-cols-2 gap-3 sm:grid-cols-4 sm:gap-3.5">
              {SUGGESTED_ACTIONS.map((action, index) => {
                const Icon = action.icon;
                return (
                  <motion.button
                    key={action.id}
                    type="button"
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{
                      duration: 0.28,
                      delay: 0.08 + index * 0.04,
                      ease: [0.22, 1, 0.36, 1],
                    }}
                    onClick={() => handleActionClick(action)}
                    className="group flex flex-col items-start justify-between rounded-2xl border border-[var(--border)] bg-[var(--surface)]/95 p-4 text-left shadow-[var(--shadow-xs)] transition-all duration-150 hover:-translate-y-0.5 hover:border-[var(--border-strong)] hover:shadow-[var(--shadow-sm)] active:translate-y-0"
                  >
                    <Icon
                      className="h-[19px] w-[19px] text-[var(--foreground)] transition-colors group-hover:text-[var(--brand)]"
                      strokeWidth={1.7}
                    />
                    <span className="mt-3.5 text-[13px] font-semibold leading-snug text-[var(--foreground)]">
                      {action.titleTop}
                      <br />
                      {action.titleBottom}
                    </span>
                  </motion.button>
                );
              })}
            </div>
          </motion.div>
        </div>

        {/* Layered Green Decorative Waves */}
        <WaveDecoration />
      </section>

      {/* Right Knowledge Base Panel */}
      <KnowledgeBasePanel open={rightPanelOpen} onClose={() => setRightPanelOpen(false)} />
    </div>
  );
}
