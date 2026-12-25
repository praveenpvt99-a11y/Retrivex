import { supabase } from "@/lib/supabase";
import type { SourceCitation } from "@/types/api";
import type { ChatMessage, Conversation } from "@/types/conversation";

interface ConversationRow {
  id: string;
  user_id: string;
  title: string;
  created_at: string;
}

interface MessageRow {
  id: string;
  conversation_id: string;
  role: "user" | "assistant";
  content: string;
  sources: SourceCitation[] | null;
  created_at: string;
}

function mapMessageRow(row: MessageRow): ChatMessage {
  return {
    id: row.id,
    role: row.role,
    content: row.content,
    createdAt: row.created_at,
    sources: Array.isArray(row.sources) ? row.sources : [],
    status: "complete",
  };
}

export async function fetchUserConversations(userId: string): Promise<Conversation[]> {
  const { data: convRows, error: convError } = await supabase
    .from("conversations")
    .select("id, user_id, title, created_at")
    .eq("user_id", userId)
    .order("created_at", { ascending: false });

  if (convError) {
    throw new Error(convError.message || "Failed to load conversations.");
  }

  const typedConvs = (convRows ?? []) as ConversationRow[];
  if (typedConvs.length === 0) return [];

  const ids = typedConvs.map((c) => c.id);
  const { data: msgRows, error: msgError } = await supabase
    .from("messages")
    .select("id, conversation_id, role, content, sources, created_at")
    .in("conversation_id", ids)
    .order("created_at", { ascending: true });

  if (msgError) {
    throw new Error(msgError.message || "Failed to load conversation messages.");
  }

  const messagesByConv = new Map<string, ChatMessage[]>();
  for (const row of (msgRows ?? []) as MessageRow[]) {
    const list = messagesByConv.get(row.conversation_id) ?? [];
    list.push(mapMessageRow(row));
    messagesByConv.set(row.conversation_id, list);
  }

  return typedConvs
    .map((conv) => {
      const messages = messagesByConv.get(conv.id) ?? [];
      const updatedAt =
        messages.length > 0 ? messages[messages.length - 1].createdAt : conv.created_at;
      return {
        id: conv.id,
        title: conv.title,
        createdAt: conv.created_at,
        updatedAt,
        messages,
      };
    })
    .sort((a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime());
}

export async function createCloudConversation(
  userId: string,
  title: string,
): Promise<Conversation> {
  const { data, error } = await supabase
    .from("conversations")
    .insert({ user_id: userId, title })
    .select("id, user_id, title, created_at")
    .single();

  if (error || !data) {
    throw new Error(error?.message || "Failed to create conversation.");
  }

  const row = data as ConversationRow;
  return {
    id: row.id,
    title: row.title,
    createdAt: row.created_at,
    updatedAt: row.created_at,
    messages: [],
  };
}

export async function insertCloudMessage(
  conversationId: string,
  role: "user" | "assistant",
  content: string,
  sources: SourceCitation[] = [],
): Promise<ChatMessage> {
  const { data, error } = await supabase
    .from("messages")
    .insert({
      conversation_id: conversationId,
      role,
      content,
      sources,
    })
    .select("id, conversation_id, role, content, sources, created_at")
    .single();

  if (error || !data) {
    throw new Error(error?.message || "Failed to save message.");
  }

  return mapMessageRow(data as MessageRow);
}

export async function updateCloudMessage(
  messageId: string,
  content: string,
  sources: SourceCitation[],
): Promise<ChatMessage> {
  const { data, error } = await supabase
    .from("messages")
    .update({ content, sources })
    .eq("id", messageId)
    .select("id, conversation_id, role, content, sources, created_at")
    .single();

  if (error || !data) {
    throw new Error(error?.message || "Failed to update message.");
  }

  return mapMessageRow(data as MessageRow);
}

export async function renameCloudConversation(
  conversationId: string,
  title: string,
): Promise<void> {
  const { error } = await supabase
    .from("conversations")
    .update({ title })
    .eq("id", conversationId);

  if (error) {
    throw new Error(error.message || "Failed to rename conversation.");
  }
}

export async function deleteCloudConversation(conversationId: string): Promise<void> {
  // Delete messages first so this works cleanly regardless of FK cascade configuration.
  const { error: msgError } = await supabase
    .from("messages")
    .delete()
    .eq("conversation_id", conversationId);

  if (msgError) {
    throw new Error(msgError.message || "Failed to delete conversation messages.");
  }

  const { error } = await supabase
    .from("conversations")
    .delete()
    .eq("id", conversationId);

  if (error) {
    throw new Error(error.message || "Failed to delete conversation.");
  }
}

export async function deleteAllCloudConversations(userId: string): Promise<void> {
  const { data: rows, error: listError } = await supabase
    .from("conversations")
    .select("id")
    .eq("user_id", userId);

  if (listError) {
    throw new Error(listError.message || "Failed to list conversations.");
  }

  const ids = (rows ?? []).map((r: { id: string }) => r.id);
  if (ids.length === 0) return;

  const { error: msgError } = await supabase
    .from("messages")
    .delete()
    .in("conversation_id", ids);

  if (msgError) {
    throw new Error(msgError.message || "Failed to clear conversation messages.");
  }

  const { error } = await supabase
    .from("conversations")
    .delete()
    .eq("user_id", userId);

  if (error) {
    throw new Error(error.message || "Failed to clear conversations.");
  }
}
