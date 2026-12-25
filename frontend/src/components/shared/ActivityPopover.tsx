import { Bell, CheckCircle2, FileWarning, Info, Trash2, RefreshCw } from "lucide-react";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Button } from "@/components/ui/button";
import { useApp } from "@/context/AppContext";
import { formatRelativeTime } from "@/utils/date";
import { cn } from "@/lib/utils";

export function ActivityPopover() {
  const { activities, clearActivities, health, totalChunks, documentsLoading } = useApp();

  const statusColor =
    health.status === "online"
      ? "bg-emerald-500"
      : health.status === "checking"
        ? "bg-amber-500"
        : "bg-red-500";

  const statusLabel =
    health.status === "online"
      ? "Backend Online"
      : health.status === "checking"
        ? "Checking Backend..."
        : "Backend Offline";

  return (
    <Popover>
      <PopoverTrigger asChild>
        <button
          type="button"
          className="relative flex h-9 w-9 items-center justify-center rounded-full text-[var(--foreground)] transition-colors hover:bg-[var(--sidebar)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--brand)]/50"
          aria-label="Notifications and backend status"
        >
          <Bell className="h-[18px] w-[18px]" strokeWidth={1.75} />
          {activities.length > 0 && (
            <span className="absolute right-2 top-2 h-1.5 w-1.5 rounded-full bg-[var(--brand)]" />
          )}
        </button>
      </PopoverTrigger>
      <PopoverContent className="w-80 p-0 overflow-hidden" align="end">
        <div className="flex items-center justify-between border-b border-[var(--border)] px-3.5 py-2.5">
          <div>
            <p className="text-sm font-semibold">Status & Activity</p>
            <div className="mt-0.5 flex items-center gap-1.5 text-xs text-[var(--muted-foreground)]">
              <span className={cn("h-2 w-2 rounded-full", statusColor)} />
              <span>{statusLabel}</span>
              {health.status === "online" && !documentsLoading && (
                <span>• {totalChunks} {totalChunks === 1 ? "chunk" : "chunks"}</span>
              )}
            </div>
          </div>
          <Button
            type="button"
            variant="ghost"
            size="icon-xs"
            onClick={() => void health.checkNow()}
            aria-label="Refresh backend status"
          >
            <RefreshCw className={cn("h-3.5 w-3.5", health.status === "checking" && "animate-spin")} />
          </Button>
        </div>

        <div className="max-h-72 overflow-y-auto scrollbar-thin">
          {activities.length === 0 ? (
            <div className="px-4 py-8 text-center">
              <p className="text-xs font-medium text-[var(--foreground)]">No recent events</p>
              <p className="mt-1 text-xs text-[var(--muted-foreground)]">
                Uploads, duplicate checks, and deletions in this session will appear here.
              </p>
            </div>
          ) : (
            <ul className="divide-y divide-[var(--border)]">
              {activities.map((item) => {
                const Icon =
                  item.type === "upload"
                    ? CheckCircle2
                    : item.type === "delete"
                      ? Trash2
                      : item.type === "error"
                        ? FileWarning
                        : Info;
                const iconClass =
                  item.type === "upload"
                    ? "text-[var(--brand)]"
                    : item.type === "delete" || item.type === "error"
                      ? "text-[var(--danger)]"
                      : "text-[var(--muted-foreground)]";
                return (
                  <li key={item.id} className="flex items-start gap-2.5 px-3.5 py-2.5">
                    <Icon className={cn("mt-0.5 h-4 w-4 shrink-0", iconClass)} strokeWidth={1.85} />
                    <div className="min-w-0 flex-1">
                      <div className="flex items-baseline justify-between gap-2">
                        <p className="truncate text-xs font-medium text-[var(--foreground)]">
                          {item.title}
                        </p>
                        <span className="shrink-0 text-[10px] text-[var(--muted-foreground)]">
                          {formatRelativeTime(item.timestamp)}
                        </span>
                      </div>
                      <p className="mt-0.5 break-words text-xs text-[var(--muted-foreground)]">
                        {item.description}
                      </p>
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </div>

        {activities.length > 0 && (
          <div className="border-t border-[var(--border)] px-3.5 py-2 text-right">
            <button
              type="button"
              onClick={clearActivities}
              className="text-xs font-medium text-[var(--muted-foreground)] hover:text-[var(--foreground)]"
            >
              Clear session log
            </button>
          </div>
        )}
      </PopoverContent>
    </Popover>
  );
}
