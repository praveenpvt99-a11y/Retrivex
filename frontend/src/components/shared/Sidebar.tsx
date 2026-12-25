import {
  ArrowRight,
  ChevronsLeft,
  ChevronsRight,
  Home,
  Layers,
  LogOut,
  MessageSquare,
  Plus,
  Search,
  Settings,
  X,
} from "lucide-react";
import { motion } from "framer-motion";
import { NavLink, useLocation, useNavigate } from "react-router-dom";
import { toast } from "sonner";
import { RetrivexLogo } from "@/components/brand/RetrivexLogo";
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
import { formatRelativeTime } from "@/utils/date";
import { getInitial } from "@/utils/storage";
import { cn } from "@/lib/utils";

interface SidebarContentProps {
  collapsed: boolean;
  mobile?: boolean;
  onCloseMobile?: () => void;
}

function SidebarContent({ collapsed, mobile = false, onCloseMobile }: SidebarContentProps) {
  const { user, signOut } = useAuth();
  const {
    conversations,
    conversationsLoading,
    totalChunks,
    documentsLoading,
    health,
    setSidebarCollapsed,
    setCommandPaletteOpen,
  } = useApp();
  const navigate = useNavigate();
  const location = useLocation();

  const recentConversations = conversations.slice(0, 5);
  const userEmail = user?.email ?? "Authenticated User";
  const displayInitial = getInitial(userEmail);
  const displayName = userEmail.includes("@") ? userEmail.split("@")[0] : userEmail;

  const statusDotClass =
    health.status === "online"
      ? "bg-emerald-500"
      : health.status === "checking"
        ? "bg-amber-500 animate-pulse"
        : "bg-red-500";

  const statusLabel =
    health.status === "online"
      ? "Backend Online"
      : health.status === "checking"
        ? "Connecting..."
        : "Backend Offline";

  const chunksText =
    health.status === "offline"
      ? "Server unreachable"
      : documentsLoading
        ? "Loading index..."
        : `Indexed: ${totalChunks} ${totalChunks === 1 ? "chunk" : "chunks"}`;

  const goTo = (path: string) => {
    navigate(path);
    onCloseMobile?.();
  };

  const handleLogout = async () => {
    const result = await signOut();
    if (result.error) {
      toast.error("Failed to sign out", { description: result.error });
      return;
    }
    toast.success("Signed out.");
    onCloseMobile?.();
    navigate("/login", { replace: true });
  };

  const navItemClass = (isActive: boolean) =>
    cn(
      "group flex items-center gap-2.5 rounded-xl text-sm font-medium transition-colors duration-150",
      collapsed ? "h-10 w-10 justify-center mx-auto px-0" : "h-10 px-3",
      isActive
        ? "bg-[var(--sidebar-active)] text-[var(--brand)] font-semibold"
        : "text-[var(--foreground)] hover:bg-[var(--sidebar-hover)]",
    );

  return (
    <div className="flex h-full flex-col bg-[var(--sidebar)]">
      {/* Header */}
      <div
        className={cn(
          "flex items-center shrink-0 pt-4 pb-3",
          collapsed ? "flex-col gap-3 px-2" : "justify-between gap-2 px-4",
        )}
      >
        <button
          type="button"
          onClick={() => goTo("/")}
          className={cn(
            "flex items-center text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--brand)]/50 rounded-lg",
            collapsed ? "justify-center" : "gap-2.5 min-w-0",
          )}
          aria-label="Retrivex Home"
        >
          <RetrivexLogo className="h-8 w-8" />
          {!collapsed && (
            <div className="min-w-0">
              <div className="text-[19px] font-bold leading-none tracking-[-0.02em] text-[var(--foreground)]">
                Retrivex
              </div>
              <div className="mt-1 truncate text-[10.5px] font-medium text-[var(--muted-foreground)]">
                Enterprise AI Knowledge Assistant
              </div>
            </div>
          )}
        </button>

        {mobile ? (
          <button
            type="button"
            onClick={onCloseMobile}
            className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-[var(--border)] bg-[var(--surface)] text-[var(--muted-foreground)] hover:text-[var(--foreground)]"
            aria-label="Close navigation menu"
          >
            <X className="h-4 w-4" />
          </button>
        ) : (
          <Tooltip>
            <TooltipTrigger asChild>
              <button
                type="button"
                onClick={() => setSidebarCollapsed(!collapsed)}
                className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border border-[var(--border)] bg-[var(--surface)] text-[var(--muted-foreground)] shadow-[var(--shadow-xs)] transition-colors hover:bg-[var(--sidebar-hover)] hover:text-[var(--foreground)]"
                aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
              >
                {collapsed ? (
                  <ChevronsRight className="h-3.5 w-3.5" />
                ) : (
                  <ChevronsLeft className="h-3.5 w-3.5" />
                )}
              </button>
            </TooltipTrigger>
            <TooltipContent side="right">
              {collapsed ? "Expand sidebar" : "Collapse sidebar"}
            </TooltipContent>
          </Tooltip>
        )}
      </div>

      {/* New Conversation Button */}
      <div className={cn("shrink-0 pt-2 pb-4", collapsed ? "px-2" : "px-4")}>
        {collapsed ? (
          <Tooltip>
            <TooltipTrigger asChild>
              <button
                type="button"
                onClick={() => goTo("/")}
                className="mx-auto flex h-10 w-10 items-center justify-center rounded-xl bg-[var(--brand)] text-white shadow-[var(--shadow-xs)] transition-colors hover:bg-[var(--brand-hover)]"
                aria-label="New conversation"
              >
                <Plus className="h-4 w-4" strokeWidth={2.25} />
              </button>
            </TooltipTrigger>
            <TooltipContent side="right">New Conversation</TooltipContent>
          </Tooltip>
        ) : (
          <button
            type="button"
            onClick={() => goTo("/")}
            className="flex h-10 w-full items-center justify-between rounded-xl bg-[var(--brand)] px-3.5 text-sm font-medium text-white shadow-[var(--shadow-xs)] transition-colors duration-150 hover:bg-[var(--brand-hover)] active:scale-[0.99]"
          >
            <span className="flex items-center gap-2">
              <Plus className="h-4 w-4" strokeWidth={2.25} />
              <span>New Conversation</span>
            </span>
            <kbd className="rounded-md border border-white/20 bg-white/12 px-1.5 py-0.5 text-[10.5px] font-medium tracking-wide text-white/95">
              Ctrl K
            </kbd>
          </button>
        )}
      </div>

      {/* Primary Navigation */}
      <nav
        className={cn("shrink-0 space-y-1", collapsed ? "px-2" : "px-3")}
        aria-label="Main navigation"
      >
        {collapsed ? (
          <>
            <Tooltip>
              <TooltipTrigger asChild>
                <NavLink to="/" end className={({ isActive }) => navItemClass(isActive)}>
                  <Home className="h-[18px] w-[18px]" strokeWidth={1.85} />
                </NavLink>
              </TooltipTrigger>
              <TooltipContent side="right">Home</TooltipContent>
            </Tooltip>
            <Tooltip>
              <TooltipTrigger asChild>
                <NavLink to="/knowledge-base" className={({ isActive }) => navItemClass(isActive)}>
                  <Layers className="h-[18px] w-[18px]" strokeWidth={1.85} />
                </NavLink>
              </TooltipTrigger>
              <TooltipContent side="right">Knowledge Base</TooltipContent>
            </Tooltip>
            <Tooltip>
              <TooltipTrigger asChild>
                <button
                  type="button"
                  onClick={() => {
                    setCommandPaletteOpen(true);
                    onCloseMobile?.();
                  }}
                  className={navItemClass(false)}
                  aria-label="Search Conversations"
                >
                  <Search className="h-[18px] w-[18px]" strokeWidth={1.85} />
                </button>
              </TooltipTrigger>
              <TooltipContent side="right">Search Conversations (Ctrl K)</TooltipContent>
            </Tooltip>
          </>
        ) : (
          <>
            <NavLink
              to="/"
              end
              onClick={() => onCloseMobile?.()}
              className={({ isActive }) => navItemClass(isActive)}
            >
              {({ isActive }) => (
                <>
                  <Home
                    className={cn(
                      "h-[18px] w-[18px]",
                      isActive ? "text-[var(--brand)]" : "text-[var(--foreground)]",
                    )}
                    strokeWidth={1.85}
                  />
                  <span>Home</span>
                </>
              )}
            </NavLink>

            <NavLink
              to="/knowledge-base"
              onClick={() => onCloseMobile?.()}
              className={({ isActive }) => navItemClass(isActive)}
            >
              {({ isActive }) => (
                <>
                  <Layers
                    className={cn(
                      "h-[18px] w-[18px]",
                      isActive ? "text-[var(--brand)]" : "text-[var(--foreground)]",
                    )}
                    strokeWidth={1.85}
                  />
                  <span>Knowledge Base</span>
                </>
              )}
            </NavLink>

            <button
              type="button"
              onClick={() => {
                setCommandPaletteOpen(true);
                onCloseMobile?.();
              }}
              className={cn(navItemClass(false), "w-full text-left")}
            >
              <Search className="h-[18px] w-[18px] text-[var(--foreground)]" strokeWidth={1.85} />
              <span>Search Conversations</span>
            </button>
          </>
        )}
      </nav>

      {/* Recent Conversations */}
      {!collapsed ? (
        <div className="mt-5 flex min-h-0 flex-1 flex-col overflow-hidden px-3">
          <div className="border-t border-[var(--border)] pt-4">
            <h2 className="px-2 text-[12.5px] font-semibold text-[var(--foreground)]">
              Recent Conversations
            </h2>
          </div>

          <div className="mt-2.5 flex-1 overflow-y-auto scrollbar-thin pr-0.5">
            {conversationsLoading ? (
              <div className="space-y-2 px-2 py-2">
                <div className="h-7 animate-pulse rounded-lg bg-zinc-200/70 dark:bg-zinc-800/80" />
                <div className="h-7 animate-pulse rounded-lg bg-zinc-200/70 dark:bg-zinc-800/80" />
              </div>
            ) : recentConversations.length === 0 ? (
              <p className="px-2 py-3 text-xs leading-relaxed text-[var(--muted-foreground)]">
                No conversations yet. Ask a question to start exploring your documents.
              </p>
            ) : (
              <ul className="space-y-0.5">
                {recentConversations.map((conv) => {
                  const active = location.pathname === `/chat/${conv.id}`;
                  return (
                    <li key={conv.id}>
                      <button
                        type="button"
                        onClick={() => goTo(`/chat/${conv.id}`)}
                        className={cn(
                          "group flex w-full items-center gap-2 rounded-lg px-2 py-2 text-left transition-colors",
                          active
                            ? "bg-[var(--sidebar-active)] text-[var(--brand)]"
                            : "text-[var(--foreground)] hover:bg-[var(--sidebar-hover)]",
                        )}
                      >
                        <MessageSquare
                          className={cn(
                            "h-3.5 w-3.5 shrink-0",
                            active ? "text-[var(--brand)]" : "text-[var(--muted-foreground)]",
                          )}
                          strokeWidth={1.8}
                        />
                        <span className="min-w-0 flex-1 truncate text-[12.5px] font-medium">
                          {conv.title}
                        </span>
                        <span className="shrink-0 text-[10.5px] text-[var(--muted-foreground)]">
                          {formatRelativeTime(conv.updatedAt)}
                        </span>
                      </button>
                    </li>
                  );
                })}
              </ul>
            )}

            <button
              type="button"
              onClick={() => goTo("/history")}
              className="mt-2.5 flex w-full items-center justify-center gap-1 rounded-lg py-2 text-[12.5px] font-medium text-[var(--brand)] transition-colors hover:bg-[var(--brand-soft)]"
            >
              <span>View All Conversations</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      ) : (
        <div className="flex-1" />
      )}

      {/* Footer: Backend Status + Authenticated User Profile */}
      <div className={cn("shrink-0 space-y-3 pb-4 pt-3", collapsed ? "px-2" : "px-3")}>
        {collapsed ? (
          <Tooltip>
            <TooltipTrigger asChild>
              <button
                type="button"
                onClick={() => void health.checkNow()}
                className="mx-auto flex h-10 w-10 items-center justify-center rounded-xl border border-[var(--border)] bg-[var(--surface)]"
                aria-label={`${statusLabel} — ${chunksText}`}
              >
                <span className={cn("h-2.5 w-2.5 rounded-full", statusDotClass)} />
              </button>
            </TooltipTrigger>
            <TooltipContent side="right">
              {statusLabel} • {chunksText}
            </TooltipContent>
          </Tooltip>
        ) : (
          <button
            type="button"
            onClick={() => void health.checkNow()}
            className="flex w-full items-start gap-2.5 rounded-xl border border-[var(--border)] bg-[var(--surface)] px-3.5 py-2.5 text-left shadow-[var(--shadow-xs)] transition-colors hover:border-[var(--border-strong)]"
            title="Click to refresh backend connection status"
          >
            <span className={cn("mt-1.5 h-2.5 w-2.5 shrink-0 rounded-full", statusDotClass)} />
            <div className="min-w-0 flex-1">
              <div className="text-[12.5px] font-semibold leading-tight text-[var(--foreground)]">
                {statusLabel}
              </div>
              <div className="mt-0.5 text-[11.5px] text-[var(--muted-foreground)]">{chunksText}</div>
            </div>
          </button>
        )}

        {/* User Account Menu + Settings */}
        <div
          className={cn(
            "flex items-center",
            collapsed ? "flex-col gap-2" : "justify-between gap-2 px-1",
          )}
        >
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <button
                type="button"
                className={cn(
                  "flex items-center text-left rounded-xl p-1 transition-colors hover:bg-[var(--sidebar-hover)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--brand)]/50",
                  collapsed ? "justify-center" : "gap-2.5 min-w-0 flex-1",
                )}
                aria-label="Account menu"
              >
                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[var(--brand-tint)] text-sm font-semibold text-[var(--brand)]">
                  {displayInitial}
                </div>
                {!collapsed && (
                  <div className="min-w-0">
                    <div className="truncate text-[13px] font-semibold leading-tight text-[var(--foreground)]">
                      {displayName}
                    </div>
                    <div className="truncate text-[11px] text-[var(--muted-foreground)]" title={userEmail}>
                      {userEmail}
                    </div>
                  </div>
                )}
              </button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align={collapsed ? "center" : "start"} side="top" className="w-60">
              <div className="px-2.5 py-2">
                <p className="truncate text-xs font-semibold text-[var(--foreground)]">{displayName}</p>
                <p className="truncate text-[11px] text-[var(--muted-foreground)]">{userEmail}</p>
              </div>
              <DropdownMenuSeparator />
              <DropdownMenuItem onClick={() => goTo("/settings")}>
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

          <Tooltip>
            <TooltipTrigger asChild>
              <button
                type="button"
                onClick={() => goTo("/settings")}
                className={cn(
                  "flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-[var(--foreground)] transition-colors hover:bg-[var(--sidebar-hover)]",
                  location.pathname === "/settings" && "bg-[var(--sidebar-active)] text-[var(--brand)]",
                )}
                aria-label="Settings"
              >
                <Settings className="h-[18px] w-[18px]" strokeWidth={1.75} />
              </button>
            </TooltipTrigger>
            <TooltipContent side="right">Settings</TooltipContent>
          </Tooltip>
        </div>
      </div>
    </div>
  );
}

export function Sidebar() {
  const { sidebarCollapsed, mobileSidebarOpen, setMobileSidebarOpen } = useApp();

  return (
    <>
      {/* Desktop Collapsible Sidebar */}
      <motion.aside
        initial={false}
        animate={{ width: sidebarCollapsed ? 68 : 268 }}
        transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
        className="relative hidden h-full shrink-0 border-r border-[var(--border)] lg:block overflow-hidden"
      >
        <SidebarContent collapsed={sidebarCollapsed} />
      </motion.aside>

      {/* Mobile Drawer Sidebar */}
      {mobileSidebarOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-black/35 backdrop-blur-[1px]"
            onClick={() => setMobileSidebarOpen(false)}
          />
          <motion.aside
            initial={{ x: "-100%" }}
            animate={{ x: 0 }}
            exit={{ x: "-100%" }}
            transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
            className="relative z-10 h-full w-[280px] max-w-[85vw] border-r border-[var(--border)] shadow-xl"
          >
            <SidebarContent
              collapsed={false}
              mobile
              onCloseMobile={() => setMobileSidebarOpen(false)}
            />
          </motion.aside>
        </div>
      )}
    </>
  );
}
