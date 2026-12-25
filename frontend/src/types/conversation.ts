import type { SourceCitation } from "@/types/api";

export interface ChatMessage {
  id: string;
  role: "user" | "assistant";
  content: string;
  createdAt: string;
  sources?: SourceCitation[];
  /** Original question associated with an assistant answer or failed attempt. */
  questionRef?: string;
  status?: "complete" | "error";
  errorMessage?: string;
}

export interface Conversation {
  id: string;
  title: string;
  createdAt: string;
  updatedAt: string;
  messages: ChatMessage[];
}

export interface ActivityEvent {
  id: string;
  type: "upload" | "duplicate" | "delete" | "error" | "info";
  title: string;
  description: string;
  timestamp: string;
}
