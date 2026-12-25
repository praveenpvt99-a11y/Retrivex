import { useEffect } from "react";

interface ShortcutOptions {
  onOpenCommandPalette: () => void;
  onNewConversation?: () => void;
}

export function useKeyboardShortcuts({
  onOpenCommandPalette,
  onNewConversation,
}: ShortcutOptions) {
  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      const isMod = event.ctrlKey || event.metaKey;
      if (isMod && event.key.toLowerCase() === "k") {
        event.preventDefault();
        onOpenCommandPalette();
        return;
      }
      if (isMod && event.shiftKey && event.key.toLowerCase() === "o" && onNewConversation) {
        event.preventDefault();
        onNewConversation();
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [onOpenCommandPalette, onNewConversation]);
}
