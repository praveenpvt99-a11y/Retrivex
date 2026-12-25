import { useCallback, useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import {
  createCloudConversation,
  deleteAllCloudConversations,
  deleteCloudConversation,
  fetchUserConversations,
  insertCloudMessage,
  renameCloudConversation,
  updateCloudMessage,
} from "@/services/conversations";
import type { SourceCitation } from "@/types/api";
import type { ChatMessage, Conversation } from "@/types/conversation";
import { deriveConversationTitle } from "@/utils/storage";

export function useConversations(userId: string | null) {
  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);
  const activeUserRef = useRef<string | null>(userId);
  const fetchGenRef = useRef<number>(0);

  activeUserRef.current = userId;

  const loadConversations = useCallback(async (uid: string) => {
    const gen = ++fetchGenRef.current;
    setIsLoading(true);
    setError(null);
    try {
      const list = await fetchUserConversations(uid);
      if (fetchGenRef.current !== gen || activeUserRef.current !== uid) return;
      setConversations(list);
    } catch (err) {
      if (fetchGenRef.current !== gen || activeUserRef.current !== uid) return;
      const msg = err instanceof Error ? err.message : "Failed to load conversation history.";
      setError(msg);
      toast.error("Could not load conversations", { description: msg });
    } finally {
      if (fetchGenRef.current === gen && activeUserRef.current === uid) {
        setIsLoading(false);
      }
    }
  }, []);

  // Reset immediately on logout or account switch, then load only that user's records.
  useEffect(() => {
    fetchGenRef.current += 1;
    setConversations([]);
    setError(null);

    if (!userId) {
      setIsLoading(false);
      return;
    }

    void loadConversations(userId);
  }, [userId, loadConversations]);

  const refreshConversations = useCallback(async () => {
    if (!userId) return;
    await loadConversations(userId);
  }, [userId, loadConversations]);

  const createConversation = useCallback(
    async (firstQuestion?: string): Promise<Conversation> => {
      if (!userId) {
        throw new Error("You must be signed in to start a conversation.");
      }
      const title = firstQuestion ? deriveConversationTitle(firstQuestion) : "New Conversation";
      const created = await createCloudConversation(userId, title);
      if (activeUserRef.current === userId) {
        setConversations((prev) => [created, ...prev]);
      }
      return created;
    },
    [userId],
  );

  const getConversation = useCallback(
    (id: string) => conversations.find((c) => c.id === id),
    [conversations],
  );

  const addLocalMessage = useCallback(
    (ownerUserId: string, conversationId: string, message: ChatMessage) => {
      if (activeUserRef.current !== ownerUserId) return;
      setConversations((prev) => {
        const current = prev.find((c) => c.id === conversationId);
        if (!current) return prev;
        const updated: Conversation = {
          ...current,
          updatedAt: message.createdAt,
          messages: [...current.messages, message],
        };
        return [updated, ...prev.filter((c) => c.id !== conversationId)];
      });
    },
    [],
  );

  const replaceLocalMessage = useCallback(
    (
      ownerUserId: string,
      conversationId: string,
      targetMessageId: string,
      nextMessage: ChatMessage,
    ) => {
      if (activeUserRef.current !== ownerUserId) return;
      setConversations((prev) =>
        prev.map((conv) => {
          if (conv.id !== conversationId) return conv;
          return {
            ...conv,
            updatedAt: nextMessage.createdAt,
            messages: conv.messages.map((m) => (m.id === targetMessageId ? nextMessage : m)),
          };
        }),
      );
    },
    [],
  );

  const persistMessage = useCallback(
    async (
      ownerUserId: string,
      conversationId: string,
      role: "user" | "assistant",
      content: string,
      sources: SourceCitation[] = [],
    ): Promise<ChatMessage> => {
      const saved = await insertCloudMessage(conversationId, role, content, sources);
      addLocalMessage(ownerUserId, conversationId, saved);
      return saved;
    },
    [addLocalMessage],
  );

  const persistUpdatedMessage = useCallback(
    async (
      ownerUserId: string,
      conversationId: string,
      messageId: string,
      content: string,
      sources: SourceCitation[],
    ): Promise<ChatMessage> => {
      const saved = await updateCloudMessage(messageId, content, sources);
      replaceLocalMessage(ownerUserId, conversationId, messageId, saved);
      return saved;
    },
    [replaceLocalMessage],
  );

  const renameConversation = useCallback(
    async (conversationId: string, newTitle: string): Promise<boolean> => {
      const trimmed = newTitle.trim();
      if (!trimmed || !userId) return false;
      try {
        await renameCloudConversation(conversationId, trimmed);
        if (activeUserRef.current === userId) {
          setConversations((prev) =>
            prev.map((conv) =>
              conv.id === conversationId ? { ...conv, title: trimmed } : conv,
            ),
          );
        }
        return true;
      } catch (err) {
        toast.error("Failed to rename conversation", {
          description: err instanceof Error ? err.message : undefined,
        });
        return false;
      }
    },
    [userId],
  );

  const deleteConversation = useCallback(
    async (conversationId: string): Promise<boolean> => {
      if (!userId) return false;
      try {
        await deleteCloudConversation(conversationId);
        if (activeUserRef.current === userId) {
          setConversations((prev) => prev.filter((c) => c.id !== conversationId));
        }
        return true;
      } catch (err) {
        toast.error("Failed to delete conversation", {
          description: err instanceof Error ? err.message : undefined,
        });
        return false;
      }
    },
    [userId],
  );

  const clearAllConversations = useCallback(async (): Promise<boolean> => {
    if (!userId) return false;
    try {
      await deleteAllCloudConversations(userId);
      if (activeUserRef.current === userId) {
        setConversations([]);
      }
      return true;
    } catch (err) {
      toast.error("Failed to clear conversations", {
        description: err instanceof Error ? err.message : undefined,
      });
      return false;
    }
  }, [userId]);

  return {
    conversations,
    isLoading,
    error,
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
  };
}
