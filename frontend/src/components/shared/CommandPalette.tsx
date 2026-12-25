import { Command } from "cmdk";
import {
  FileText,
  History,
  Home,
  Layers,
  MessageSquare,
  Plus,
  Search,
  Settings,
} from "lucide-react";
import { useNavigate } from "react-router-dom";
import { Dialog, DialogContent, DialogTitle } from "@/components/ui/dialog";
import { useApp } from "@/context/AppContext";
import { formatRelativeTime } from "@/utils/date";

export function CommandPalette() {
  const {
    commandPaletteOpen,
    setCommandPaletteOpen,
    conversations,
    documents,
    setMobileSidebarOpen,
  } = useApp();
  const navigate = useNavigate();

  const runAction = (action: () => void) => {
    setCommandPaletteOpen(false);
    setMobileSidebarOpen(false);
    action();
  };

  return (
    <Dialog open={commandPaletteOpen} onOpenChange={setCommandPaletteOpen}>
      <DialogContent hideClose className="max-w-xl gap-0 overflow-hidden p-0">
        <DialogTitle className="sr-only">Command palette</DialogTitle>
        <Command
          label="Retrivex command menu"
          className="flex flex-col bg-[var(--surface-elevated)] text-[var(--foreground)]"
        >
          <div className="flex items-center gap-2.5 border-b border-[var(--border)] px-4 py-3">
            <Search className="h-4 w-4 shrink-0 text-[var(--muted-foreground)]" />
            <Command.Input
              placeholder="Search conversations, documents, or jump to a page..."
              className="w-full bg-transparent text-sm text-[var(--foreground)] placeholder:text-[var(--muted-foreground)] focus:outline-none"
            />
            <kbd className="hidden rounded border border-[var(--border)] bg-[var(--sidebar)] px-1.5 py-0.5 text-[10px] font-medium text-[var(--muted-foreground)] sm:inline-block">
              ESC
            </kbd>
          </div>

          <Command.List className="max-h-[380px] overflow-y-auto p-2 scrollbar-thin">
            <Command.Empty className="py-10 text-center text-sm text-[var(--muted-foreground)]">
              No matching conversations, documents, or commands.
            </Command.Empty>

            <Command.Group
              heading="Quick Actions"
              className="[&_[cmdk-group-heading]]:px-2.5 [&_[cmdk-group-heading]]:py-1.5 [&_[cmdk-group-heading]]:text-[11px] [&_[cmdk-group-heading]]:font-semibold [&_[cmdk-group-heading]]:uppercase [&_[cmdk-group-heading]]:tracking-wide [&_[cmdk-group-heading]]:text-[var(--muted-foreground)]"
            >
              <CommandItem onSelect={() => runAction(() => navigate("/"))}>
                <Plus className="h-4 w-4 text-[var(--brand)]" />
                <span>New Conversation</span>
              </CommandItem>
              <CommandItem onSelect={() => runAction(() => navigate("/"))}>
                <Home className="h-4 w-4 text-[var(--muted-foreground)]" />
                <span>Go to Home</span>
              </CommandItem>
              <CommandItem onSelect={() => runAction(() => navigate("/knowledge-base"))}>
                <Layers className="h-4 w-4 text-[var(--muted-foreground)]" />
                <span>Open Knowledge Base</span>
              </CommandItem>
              <CommandItem onSelect={() => runAction(() => navigate("/history"))}>
                <History className="h-4 w-4 text-[var(--muted-foreground)]" />
                <span>View All Conversations</span>
              </CommandItem>
              <CommandItem onSelect={() => runAction(() => navigate("/settings"))}>
                <Settings className="h-4 w-4 text-[var(--muted-foreground)]" />
                <span>Open Settings</span>
              </CommandItem>
            </Command.Group>

            {conversations.length > 0 && (
              <Command.Group
                heading="Conversations"
                className="mt-2 [&_[cmdk-group-heading]]:px-2.5 [&_[cmdk-group-heading]]:py-1.5 [&_[cmdk-group-heading]]:text-[11px] [&_[cmdk-group-heading]]:font-semibold [&_[cmdk-group-heading]]:uppercase [&_[cmdk-group-heading]]:tracking-wide [&_[cmdk-group-heading]]:text-[var(--muted-foreground)]"
              >
                {conversations.slice(0, 10).map((conv) => (
                  <CommandItem
                    key={conv.id}
                    value={`conversation ${conv.title}`}
                    onSelect={() => runAction(() => navigate(`/chat/${conv.id}`))}
                  >
                    <MessageSquare className="h-4 w-4 shrink-0 text-[var(--muted-foreground)]" />
                    <span className="truncate flex-1">{conv.title}</span>
                    <span className="shrink-0 text-xs text-[var(--muted-foreground)]">
                      {formatRelativeTime(conv.updatedAt)}
                    </span>
                  </CommandItem>
                ))}
              </Command.Group>
            )}

            {documents.length > 0 && (
              <Command.Group
                heading="Indexed Documents"
                className="mt-2 [&_[cmdk-group-heading]]:px-2.5 [&_[cmdk-group-heading]]:py-1.5 [&_[cmdk-group-heading]]:text-[11px] [&_[cmdk-group-heading]]:font-semibold [&_[cmdk-group-heading]]:uppercase [&_[cmdk-group-heading]]:tracking-wide [&_[cmdk-group-heading]]:text-[var(--muted-foreground)]"
              >
                {documents.map((doc) => (
                  <CommandItem
                    key={doc.document_id}
                    value={`document ${doc.filename}`}
                    onSelect={() => runAction(() => navigate("/knowledge-base"))}
                  >
                    <FileText className="h-4 w-4 shrink-0 text-[var(--danger)]" />
                    <span className="truncate flex-1">{doc.filename}</span>
                    <span className="shrink-0 text-xs text-[var(--muted-foreground)]">
                      {doc.pages}p • {doc.chunks}c
                    </span>
                  </CommandItem>
                ))}
              </Command.Group>
            )}
          </Command.List>
        </Command>
      </DialogContent>
    </Dialog>
  );
}

function CommandItem({
  children,
  onSelect,
  value,
}: {
  children: React.ReactNode;
  onSelect: () => void;
  value?: string;
}) {
  return (
    <Command.Item
      value={value}
      onSelect={onSelect}
      className="flex cursor-pointer items-center gap-2.5 rounded-lg px-2.5 py-2 text-sm transition-colors data-[selected=true]:bg-[var(--brand-soft)] data-[selected=true]:text-[var(--brand)]"
    >
      {children}
    </Command.Item>
  );
}
