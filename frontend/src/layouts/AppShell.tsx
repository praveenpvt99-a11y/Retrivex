import { Outlet } from "react-router-dom";
import { CommandPalette } from "@/components/shared/CommandPalette";
import { Sidebar } from "@/components/shared/Sidebar";

export function AppShell() {
  return (
    <div className="flex h-screen w-full overflow-hidden bg-[var(--background)] text-[var(--foreground)]">
      <Sidebar />
      <main className="relative flex min-w-0 flex-1 flex-col overflow-hidden bg-[var(--background)]">
        <Outlet />
      </main>
      <CommandPalette />
    </div>
  );
}
