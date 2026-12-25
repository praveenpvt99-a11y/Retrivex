import type { Conversation } from "@/types/conversation";

export function formatRelativeTime(isoDate: string): string {
  const now = Date.now();
  const then = new Date(isoDate).getTime();
  if (Number.isNaN(then)) return "";

  const diffSeconds = Math.floor((now - then) / 1000);
  if (diffSeconds < 45) return "Just now";
  const diffMinutes = Math.floor(diffSeconds / 60);
  if (diffMinutes < 60) return `${diffMinutes}m ago`;
  const diffHours = Math.floor(diffMinutes / 60);
  if (diffHours < 24) {
    const startOfToday = new Date();
    startOfToday.setHours(0, 0, 0, 0);
    if (then >= startOfToday.getTime()) return `${diffHours}h ago`;
    return "Yesterday";
  }

  const startOfToday = new Date();
  startOfToday.setHours(0, 0, 0, 0);
  const startOfYesterday = startOfToday.getTime() - 24 * 60 * 60 * 1000;
  if (then >= startOfYesterday) return "Yesterday";

  const diffDays = Math.floor((startOfToday.getTime() - then) / (24 * 60 * 60 * 1000));
  if (diffDays < 7) return `${diffDays}d ago`;

  return new Date(isoDate).toLocaleDateString(undefined, {
    month: "short",
    day: "numeric",
  });
}

export function formatDateTime(isoDate: string): string {
  const date = new Date(isoDate);
  if (Number.isNaN(date.getTime())) return "";
  return date.toLocaleString(undefined, {
    month: "short",
    day: "numeric",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
  });
}

export type DateGroupLabel = "Today" | "Yesterday" | "Previous 7 Days" | "Older";

export interface ConversationGroup {
  label: DateGroupLabel;
  items: Conversation[];
}

export function groupConversationsByDate(conversations: Conversation[]): ConversationGroup[] {
  const startOfToday = new Date();
  startOfToday.setHours(0, 0, 0, 0);
  const todayMs = startOfToday.getTime();
  const yesterdayMs = todayMs - 24 * 60 * 60 * 1000;
  const sevenDaysMs = todayMs - 7 * 24 * 60 * 60 * 1000;

  const buckets: Record<DateGroupLabel, Conversation[]> = {
    Today: [],
    Yesterday: [],
    "Previous 7 Days": [],
    Older: [],
  };

  for (const conv of conversations) {
    const time = new Date(conv.updatedAt).getTime();
    if (time >= todayMs) {
      buckets.Today.push(conv);
    } else if (time >= yesterdayMs) {
      buckets.Yesterday.push(conv);
    } else if (time >= sevenDaysMs) {
      buckets["Previous 7 Days"].push(conv);
    } else {
      buckets.Older.push(conv);
    }
  }

  const order: DateGroupLabel[] = ["Today", "Yesterday", "Previous 7 Days", "Older"];
  return order
    .filter((label) => buckets[label].length > 0)
    .map((label) => ({ label, items: buckets[label] }));
}
