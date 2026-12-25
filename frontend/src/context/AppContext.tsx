import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { useNavigate } from "react-router-dom";
import { toast } from "sonner";
import { useAuth } from "@/hooks/useAuth";
import { useBackendHealth, type BackendHealthState } from "@/hooks/useBackendHealth";
import { useConversations } from "@/hooks/useConversations";
import { useDocuments, type UploadQueueItem } from "@/hooks/useDocuments";
import { useKeyboardShortcuts } from "@/hooks/useKeyboardShortcuts";
import { useSettings } from "@/hooks/useSettings";
import { askQuestion, setUnauthorizedHandler } from "@/services/api";
import type { IndexedDocument } from "@/types/api";
import type { ActivityEvent, ChatMessage, Conversation } from "@/types/conversation";
import type { AppSettings } from "@/types/settings";
import { validateQuestion } from "@/utils/file";
import { createId } from "@/utils/storage";

interface AppContextValue {
  // Settings
  settings: AppSettings;
  updateSettings: (partial: Partial<AppSettings>) => void;
  resetSettings: () => void;

  // Backend health
  health: BackendHealthState;

  // Documents
  documents: IndexedDocument[];
  totalDocuments: number;
  totalPages: number;
  totalChunks: number;
  documentsLoading: boolean;
  documentsRefreshing: boolean;
  documentsError: string | null;
  isUploading: boolean;
  deletingIds: Set<string>;
  uploadQueue: UploadQueueItem[];
  refreshDocuments: () => Promise<void>;
  uploadFiles: (files: File[]) => Promise<void>;
  clearUploadQueue: () => void;
  removeDocument: (doc: IndexedDocument) => Promise<boolean>;

  // Conversations (Supabase-backed)
  conversations: Conversation[];
  conversationsLoading: boolean;
  conversationsError: string | null;
  refreshConversations: () => Promise<void>;
  createConversation: (firstQuestion?: string) => Promise<Conversation>;
  getConversation: (id: string) => Conversation | undefined;
  renameConversation: (id: string, title: string) => Promise<boolean>;
  deleteConversation: (id: string) => Promise<boolean>;
  clearAllConversations: () => Promise<boolean>;
  pendingConversationIds: Set<string>;
  startConversationWithQuestion: (question: string) => Promise<void>;
  sendQuestionToConversation: (conversationId: string, question: string) => Promise<void>;
  regenerateAnswer: (conversationId: string, assistantMessageId: string) => Promise<void>;
  retryMessage: (conversationId: string, errorMessageId: string) => Promise<void>;

  // Activity feed (real session events)
  activities: ActivityEvent[];
  clearActivities: () => void;

  // UI state
  sidebarCollapsed: boolean;
  setSidebarCollapsed: (collapsed: boolean) => void;
  mobileSidebarOpen: boolean;
  setMobileSidebarOpen: (open: boolean) => void;
  rightPanelOpen: boolean;
  setRightPanelOpen: (open: boolean) => void;
  commandPaletteOpen: boolean;
  setCommandPaletteOpen: (open: boolean) => void;
}

const AppContext = createContext<AppContextValue | null>(null);

export function AppProvider({ children }: { children: React.ReactNode }) {
  const navigate = useNavigate();
  const { user, signOut } = useAuth();
  const userId = user?.id ?? null;
  const activeUserIdRef = useRef<string | null>(userId);
  activeUserIdRef.current = userId;

  const { settings, updateSettings, resetSettings } = useSettings();
  const health = useBackendHealth();

  const {
    conversations,
    isLoading: conversationsLoading,
    error: conversationsError,
    refreshConversations,
    createConversation,
    getConversation,
    addLocalMessage,
    replaceLocalMessage,
    persistMessage,
    persistUpdatedMessage,
    renameConversation,
    deleteConversation,
    clearAllConversations,
  } = useConversations(userId);

  const [activities, setActivities] = useState<ActivityEvent[]>([]);
  const addActivity = useCallback((event: Omit<ActivityEvent, "id" | "timestamp">) => {
    setActivities((prev) =>
      [
        {
          ...event,
          id: createId(),
          timestamp: new Date().toISOString(),
        },
        ...prev,
      ].slice(0, 20),
    );
  }, []);

  const clearActivities = useCallback(() => setActivities([]), []);

  const {
    documents,
    totalDocuments,
    totalPages,
    totalChunks,
    isLoading: documentsLoading,
    isRefreshing: documentsRefreshing,
    error: documentsError,
    isUploading,
    deletingIds,
    uploadQueue,
    refresh: refreshDocuments,
    uploadFiles,
    clearUploadQueue,
    removeDocument,
  } = useDocuments({
    userId,
    onActivity: addActivity,
  });

  const [sidebarCollapsed, setSidebarCollapsed] = useState<boolean>(
    settings.sidebarDefaultCollapsed,
  );
  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false);
  const [rightPanelOpen, setRightPanelOpen] = useState<boolean>(settings.showRightPanelOnHome);
  const [commandPaletteOpen, setCommandPaletteOpen] = useState(false);

  const [pendingConversationIds, setPendingConversationIds] = useState<Set<string>>(new Set());
  const pendingRef = useRef<Set<string>>(new Set());
  const handlingUnauthorizedRef = useRef(false);

  // Clear transient UI/session state whenever the user logs out or switches accounts.
  useEffect(() => {
    setActivities([]);
    pendingRef.current = new Set();
    setPendingConversationIds(new Set());
    setCommandPaletteOpen(false);
    setMobileSidebarOpen(false);
    handlingUnauthorizedRef.current = false;
  }, [userId]);

  // Register global 401 handler so expired sessions sign out cleanly without loops.
  useEffect(() => {
    setUnauthorizedHandler(() => {
      if (handlingUnauthorizedRef.current || !activeUserIdRef.current) return;
      handlingUnauthorizedRef.current = true;
      toast.error("Session expired", {
        description: "Please sign in again to continue.",
      });
      void signOut().finally(() => {
        navigate("/login", { replace: true });
      });
    });

    return () => {
      setUnauthorizedHandler(null);
    };
  }, [signOut, navigate]);

  const setPending = useCallback((conversationId: string, pending: boolean) => {
    if (pending) {
      pendingRef.current.add(conversationId);
    } else {
      pendingRef.current.delete(conversationId);
    }
    setPendingConversationIds(new Set(pendingRef.current));
  }, []);

  const runAsk = useCallback(
    async (
      ownerUserId: string,
      conversationId: string,
      question: string,
      existingAssistantMessageId?: string,
      existingIsErrorPlaceholder = false,
    ) => {
      if (pendingRef.current.has(conversationId)) return;
      setPending(conversationId, true);

      try {
        const res = await askQuestion(question);
        if (activeUserIdRef.current !== ownerUserId) return;

        const sources = Array.isArray(res.sources) ? res.sources : [];

        if (existingAssistantMessageId && !existingIsErrorPlaceholder) {
          await persistUpdatedMessage(
            ownerUserId,
            conversationId,
            existingAssistantMessageId,
            res.answer,
            sources,
          );
        } else if (existingAssistantMessageId && existingIsErrorPlaceholder) {
          const saved = await persistMessage(
            ownerUserId,
            conversationId,
            "assistant",
            res.answer,
            sources,
          );
          replaceLocalMessage(ownerUserId, conversationId, existingAssistantMessageId, {
            ...saved,
            questionRef: res.question || question,
          });
        } else {
          await persistMessage(ownerUserId, conversationId, "assistant", res.answer, sources);
        }
      } catch (err) {
        if (activeUserIdRef.current !== ownerUserId) return;
        const errorMessage =
          err instanceof Error ? err.message : "An unexpected error occurred while asking.";
        const failMsg: ChatMessage = {
          id: existingAssistantMessageId ?? createId(),
          role: "assistant",
          content: "",
          createdAt: new Date().toISOString(),
          questionRef: question,
          status: "error",
          errorMessage,
        };

        if (existingAssistantMessageId) {
          replaceLocalMessage(ownerUserId, conversationId, existingAssistantMessageId, failMsg);
        } else {
          addLocalMessage(ownerUserId, conversationId, failMsg);
        }
        toast.error("Failed to generate answer", { description: errorMessage });
      } finally {
        if (activeUserIdRef.current === ownerUserId) {
          setPending(conversationId, false);
        }
      }
    },
    [addLocalMessage, persistMessage, persistUpdatedMessage, replaceLocalMessage, setPending],
  );

  const startConversationWithQuestion = useCallback(
    async (rawQuestion: string) => {
      if (!userId) {
        toast.error("Please sign in to ask questions.");
        navigate("/login");
        return;
      }
      const validationError = validateQuestion(rawQuestion);
      if (validationError) {
        toast.error(validationError);
        return;
      }

      const ownerUserId = userId;
      const trimmed = rawQuestion.trim();

      try {
        const conv = await createConversation(trimmed);
        if (activeUserIdRef.current !== ownerUserId) return;
        await persistMessage(ownerUserId, conv.id, "user", trimmed, []);
        if (activeUserIdRef.current !== ownerUserId) return;
        navigate(`/chat/${conv.id}`);
        await runAsk(ownerUserId, conv.id, trimmed);
      } catch (err) {
        toast.error("Could not start conversation", {
          description: err instanceof Error ? err.message : undefined,
        });
      }
    },
    [userId, createConversation, navigate, persistMessage, runAsk],
  );

  const sendQuestionToConversation = useCallback(
    async (conversationId: string, rawQuestion: string) => {
      if (!userId) {
        toast.error("Please sign in to continue.");
        return;
      }
      const validationError = validateQuestion(rawQuestion);
      if (validationError) {
        toast.error(validationError);
        return;
      }
      if (pendingRef.current.has(conversationId)) {
        return;
      }

      const ownerUserId = userId;
      const trimmed = rawQuestion.trim();

      try {
        await persistMessage(ownerUserId, conversationId, "user", trimmed, []);
        if (activeUserIdRef.current !== ownerUserId) return;
        await runAsk(ownerUserId, conversationId, trimmed);
      } catch (err) {
        toast.error("Could not save message", {
          description: err instanceof Error ? err.message : undefined,
        });
      }
    },
    [userId, persistMessage, runAsk],
  );

  const regenerateAnswer = useCallback(
    async (conversationId: string, assistantMessageId: string) => {
      if (!userId) return;
      const conv = getConversation(conversationId);
      if (!conv) return;
      const target = conv.messages.find((m) => m.id === assistantMessageId);
      if (!target) return;

      let question = target.questionRef;
      if (!question) {
        const idx = conv.messages.findIndex((m) => m.id === assistantMessageId);
        for (let i = idx - 1; i >= 0; i -= 1) {
          if (conv.messages[i].role === "user") {
            question = conv.messages[i].content;
            break;
          }
        }
      }
      if (!question) return;

      await runAsk(
        userId,
        conversationId,
        question,
        assistantMessageId,
        target.status === "error",
      );
    },
    [userId, getConversation, runAsk],
  );

  const retryMessage = regenerateAnswer;

  useKeyboardShortcuts({
    onOpenCommandPalette: useCallback(() => {
      if (activeUserIdRef.current) {
        setCommandPaletteOpen((open) => !open);
      }
    }, []),
    onNewConversation: useCallback(() => {
      if (activeUserIdRef.current) {
        navigate("/");
      }
    }, [navigate]),
  });

  const value = useMemo<AppContextValue>(
    () => ({
      settings,
      updateSettings,
      resetSettings,
      health,
      documents,
      totalDocuments,
      totalPages,
      totalChunks,
      documentsLoading,
      documentsRefreshing,
      documentsError,
      isUploading,
      deletingIds,
      uploadQueue,
      refreshDocuments,
      uploadFiles,
      clearUploadQueue,
      removeDocument,
      conversations,
      conversationsLoading,
      conversationsError,
      refreshConversations,
      createConversation,
      getConversation,
      renameConversation,
      deleteConversation,
      clearAllConversations,
      pendingConversationIds,
      startConversationWithQuestion,
      sendQuestionToConversation,
      regenerateAnswer,
      retryMessage,
      activities,
      clearActivities,
      sidebarCollapsed,
      setSidebarCollapsed,
      mobileSidebarOpen,
      setMobileSidebarOpen,
      rightPanelOpen,
      setRightPanelOpen,
      commandPaletteOpen,
      setCommandPaletteOpen,
    }),
    [
      settings,
      updateSettings,
      resetSettings,
      health,
      documents,
      totalDocuments,
      totalPages,
      totalChunks,
      documentsLoading,
      documentsRefreshing,
      documentsError,
      isUploading,
      deletingIds,
      uploadQueue,
      refreshDocuments,
      uploadFiles,
      clearUploadQueue,
      removeDocument,
      conversations,
      conversationsLoading,
      conversationsError,
      refreshConversations,
      createConversation,
      getConversation,
      renameConversation,
      deleteConversation,
      clearAllConversations,
      pendingConversationIds,
      startConversationWithQuestion,
      sendQuestionToConversation,
      regenerateAnswer,
      retryMessage,
      activities,
      clearActivities,
      sidebarCollapsed,
      mobileSidebarOpen,
      rightPanelOpen,
      commandPaletteOpen,
    ],
  );

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
}

export function useApp() {
  const ctx = useContext(AppContext);
  if (!ctx) {
    throw new Error("useApp must be used inside AppProvider");
  }
  return ctx;
}
