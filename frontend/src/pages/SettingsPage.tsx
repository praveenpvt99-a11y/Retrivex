import { useEffect, useState } from "react";
import { motion } from "framer-motion";
import {
  Check,
  CheckCircle2,
  Database,
  KeyRound,
  Loader2,
  LogOut,
  Mail,
  Menu,
  Moon,
  RefreshCw,
  RotateCcw,
  Server,
  Settings,
  ShieldCheck,
  Sun,
  Trash2,
  User as UserIcon,
} from "lucide-react";
import { useNavigate } from "react-router-dom";
import { toast } from "sonner";
import { PasswordInput } from "@/components/auth/PasswordInput";
import { ConfirmDialog } from "@/components/shared/ConfirmDialog";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { useApp } from "@/context/AppContext";
import { useAuth } from "@/hooks/useAuth";
import { API_BASE_URL, getMe } from "@/services/api";
import { formatDateTime } from "@/utils/date";
import { getInitial } from "@/utils/storage";
import { cn } from "@/lib/utils";

export function SettingsPage() {
  const navigate = useNavigate();
  const { user, signOut, updatePassword, sendPasswordReset } = useAuth();
  const {
    settings,
    updateSettings,
    resetSettings,
    health,
    totalDocuments,
    totalChunks,
    documentsLoading,
    conversations,
    clearAllConversations,
    setSidebarCollapsed,
    setRightPanelOpen,
    setMobileSidebarOpen,
  } = useApp();

  const [verifiedEmail, setVerifiedEmail] = useState<string | null>(null);
  const [verifiedUserId, setVerifiedUserId] = useState<string | null>(null);
  const [meLoading, setMeLoading] = useState<boolean>(false);

  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [pwError, setPwError] = useState<string | null>(null);
  const [pwSaving, setPwSaving] = useState(false);
  const [resetSending, setResetSending] = useState(false);

  const [confirmClearHistory, setConfirmClearHistory] = useState(false);
  const [isClearingHistory, setIsClearingHistory] = useState(false);
  const [confirmResetPrefs, setConfirmResetPrefs] = useState(false);

  useEffect(() => {
    if (!user) return;
    const controller = new AbortController();
    setMeLoading(true);
    getMe(controller.signal)
      .then((res) => {
        if (controller.signal.aborted) return;
        setVerifiedEmail(res.email);
        setVerifiedUserId(res.user_id);
      })
      .catch(() => {
        if (controller.signal.aborted) return;
        setVerifiedEmail(null);
        setVerifiedUserId(null);
      })
      .finally(() => {
        if (!controller.signal.aborted) setMeLoading(false);
      });
    return () => controller.abort();
  }, [user]);

  const userEmail = verifiedEmail ?? user?.email ?? "Unknown";
  const displayInitial = getInitial(userEmail);
  const isEmailConfirmed = Boolean(user?.email_confirmed_at);

  const handlePasswordChange = async (e: React.FormEvent) => {
    e.preventDefault();
    setPwError(null);
    if (newPassword.length < 8) {
      setPwError("Password must be at least 8 characters long.");
      return;
    }
    if (newPassword !== confirmPassword) {
      setPwError("Passwords do not match.");
      return;
    }

    setPwSaving(true);
    const result = await updatePassword(newPassword);
    setPwSaving(false);

    if (result.error) {
      setPwError(result.error);
      return;
    }

    setNewPassword("");
    setConfirmPassword("");
    toast.success("Password updated successfully.");
  };

  const handleSendResetEmail = async () => {
    if (!user?.email) return;
    setResetSending(true);
    const res = await sendPasswordReset(user.email);
    setResetSending(false);
    if (res.error) {
      toast.error("Failed to send reset email", { description: res.error });
      return;
    }
    toast.success("Password reset email sent", {
      description: `Check ${user.email} for recovery instructions.`,
    });
  };

  const handleSignOut = async () => {
    const res = await signOut();
    if (res.error) {
      toast.error("Failed to sign out", { description: res.error });
      return;
    }
    toast.success("Signed out.");
    navigate("/login", { replace: true });
  };

  const statusColor =
    health.status === "online"
      ? "bg-emerald-500"
      : health.status === "checking"
        ? "bg-amber-500 animate-pulse"
        : "bg-red-500";

  const statusText =
    health.status === "online"
      ? "Connected (Healthy)"
      : health.status === "checking"
        ? "Checking connection..."
        : "Offline / Unreachable";

  return (
    <div className="flex h-full flex-col overflow-hidden bg-[var(--background)]">
      {/* Header */}
      <header className="flex h-16 shrink-0 items-center gap-3 border-b border-[var(--border)] bg-[var(--surface)]/80 px-4 backdrop-blur-sm sm:px-8">
        <button
          type="button"
          onClick={() => setMobileSidebarOpen(true)}
          className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-[var(--border)] bg-[var(--surface)] lg:hidden"
          aria-label="Open navigation menu"
        >
          <Menu className="h-4 w-4" />
        </button>
        <div className="flex items-center gap-2.5">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl border border-[var(--brand-tint)] bg-[var(--brand-soft)] text-[var(--brand)]">
            <Settings className="h-4.5 w-4.5" strokeWidth={1.85} />
          </div>
          <div>
            <h1 className="text-base font-bold tracking-tight text-[var(--foreground)] sm:text-lg">
              Settings
            </h1>
            <p className="hidden text-xs text-[var(--muted-foreground)] sm:block">
              Account details, security, preferences, and backend status
            </p>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <div className="flex-1 overflow-y-auto px-4 py-6 sm:px-8 scrollbar-thin">
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.25, ease: [0.22, 1, 0.36, 1] }}
          className="mx-auto w-full max-w-3xl space-y-5"
        >
          {/* Account Information */}
          <section className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5 shadow-[var(--shadow-xs)] space-y-4">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
              <div className="flex items-center gap-3.5 min-w-0">
                <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-[var(--brand-tint)] text-lg font-bold text-[var(--brand)]">
                  {displayInitial}
                </div>
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <h2 className="truncate text-sm font-bold text-[var(--foreground)]">
                      {userEmail}
                    </h2>
                    {isEmailConfirmed && (
                      <span className="inline-flex items-center gap-1 rounded-full border border-[var(--brand-tint)] bg-[var(--brand-soft)] px-2 py-0.5 text-[10.5px] font-semibold text-[var(--brand)]">
                        <CheckCircle2 className="h-3 w-3" />
                        Verified
                      </span>
                    )}
                  </div>
                  <p className="mt-0.5 text-xs text-[var(--muted-foreground)]">
                    Authenticated via Supabase Auth
                  </p>
                </div>
              </div>

              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => void handleSignOut()}
                className="shrink-0 text-[var(--danger)] hover:bg-[var(--danger-soft)] hover:text-[var(--danger)]"
              >
                <LogOut className="h-3.5 w-3.5" />
                Sign out
              </Button>
            </div>

            <dl className="grid grid-cols-1 gap-3 border-t border-[var(--border)] pt-4 sm:grid-cols-2">
              <div className="rounded-xl border border-[var(--border)] bg-[var(--sidebar)]/50 p-3">
                <dt className="flex items-center gap-1.5 text-[11px] font-medium text-[var(--muted-foreground)]">
                  <UserIcon className="h-3.5 w-3.5" />
                  User ID
                </dt>
                <dd className="mt-1 break-all font-mono text-[11.5px] text-[var(--foreground)]">
                  {meLoading ? "Checking..." : (verifiedUserId ?? user?.id ?? "—")}
                </dd>
              </div>
              <div className="rounded-xl border border-[var(--border)] bg-[var(--sidebar)]/50 p-3">
                <dt className="flex items-center gap-1.5 text-[11px] font-medium text-[var(--muted-foreground)]">
                  <ShieldCheck className="h-3.5 w-3.5" />
                  API Identity Check (GET /me)
                </dt>
                <dd className="mt-1 text-xs font-semibold text-[var(--foreground)]">
                  {meLoading ? (
                    <span className="inline-flex items-center gap-1.5 text-[var(--muted-foreground)]">
                      <Loader2 className="h-3 w-3 animate-spin" />
                      Verifying token...
                    </span>
                  ) : verifiedUserId ? (
                    <span className="text-[var(--brand)]">Authorized</span>
                  ) : (
                    <span className="text-[var(--muted-foreground)]">Unavailable</span>
                  )}
                </dd>
              </div>
            </dl>
          </section>

          {/* Password Management */}
          <section className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5 shadow-[var(--shadow-xs)] space-y-4">
            <div className="flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between">
              <div>
                <h2 className="flex items-center gap-2 text-sm font-bold text-[var(--foreground)]">
                  <KeyRound className="h-4 w-4 text-[var(--brand)]" />
                  Password Management
                </h2>
                <p className="mt-0.5 text-xs text-[var(--muted-foreground)]">
                  Update your account password or request a recovery email.
                </p>
              </div>
              <Button
                type="button"
                variant="outline"
                size="sm"
                disabled={resetSending || !user?.email}
                onClick={() => void handleSendResetEmail()}
              >
                {resetSending ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                ) : (
                  <Mail className="h-3.5 w-3.5" />
                )}
                Email reset link
              </Button>
            </div>

            <form
              onSubmit={(e) => void handlePasswordChange(e)}
              className="space-y-3 border-t border-[var(--border)] pt-4"
            >
              {pwError && (
                <p className="rounded-lg border border-red-200 bg-[var(--danger-soft)]/60 px-3 py-2 text-xs text-[var(--danger)] dark:border-red-900/60">
                  {pwError}
                </p>
              )}
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div className="space-y-1.5">
                  <label
                    htmlFor="settings-new-pw"
                    className="text-xs font-medium text-[var(--foreground)]"
                  >
                    New password
                  </label>
                  <PasswordInput
                    id="settings-new-pw"
                    autoComplete="new-password"
                    placeholder="At least 8 characters"
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    disabled={pwSaving}
                  />
                </div>
                <div className="space-y-1.5">
                  <label
                    htmlFor="settings-confirm-pw"
                    className="text-xs font-medium text-[var(--foreground)]"
                  >
                    Confirm new password
                  </label>
                  <PasswordInput
                    id="settings-confirm-pw"
                    autoComplete="new-password"
                    placeholder="Re-enter password"
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    disabled={pwSaving}
                  />
                </div>
              </div>
              <div className="flex justify-end">
                <Button
                  type="submit"
                  size="sm"
                  disabled={pwSaving || (!newPassword && !confirmPassword)}
                >
                  {pwSaving ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Check className="h-3.5 w-3.5" />}
                  Update password
                </Button>
              </div>
            </form>
          </section>

          {/* Appearance */}
          <section className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5 shadow-[var(--shadow-xs)]">
            <h2 className="text-sm font-bold text-[var(--foreground)]">Appearance</h2>
            <p className="mt-0.5 text-xs text-[var(--muted-foreground)]">
              Choose your preferred color theme. Light theme is the default.
            </p>

            <div className="mt-4 grid grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() => updateSettings({ theme: "light" })}
                className={cn(
                  "flex items-center gap-3 rounded-xl border p-3.5 text-left transition-all",
                  settings.theme === "light"
                    ? "border-[var(--brand)] bg-[var(--brand-soft)]/70"
                    : "border-[var(--border)] hover:border-[var(--border-strong)]",
                )}
              >
                <div className="flex h-9 w-9 items-center justify-center rounded-lg border border-[var(--border)] bg-white text-zinc-900">
                  <Sun className="h-4 w-4" />
                </div>
                <div>
                  <p className="text-sm font-semibold text-[var(--foreground)]">Light</p>
                  <p className="text-[11px] text-[var(--muted-foreground)]">Default enterprise look</p>
                </div>
              </button>

              <button
                type="button"
                onClick={() => updateSettings({ theme: "dark" })}
                className={cn(
                  "flex items-center gap-3 rounded-xl border p-3.5 text-left transition-all",
                  settings.theme === "dark"
                    ? "border-[var(--brand)] bg-[var(--brand-soft)]/70"
                    : "border-[var(--border)] hover:border-[var(--border-strong)]",
                )}
              >
                <div className="flex h-9 w-9 items-center justify-center rounded-lg border border-zinc-700 bg-zinc-900 text-zinc-100">
                  <Moon className="h-4 w-4" />
                </div>
                <div>
                  <p className="text-sm font-semibold text-[var(--foreground)]">Dark</p>
                  <p className="text-[11px] text-[var(--muted-foreground)]">Low-glare neutral dark</p>
                </div>
              </button>
            </div>
          </section>

          {/* Layout & Sidebar Preferences */}
          <section className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5 shadow-[var(--shadow-xs)] space-y-4">
            <div>
              <h2 className="text-sm font-bold text-[var(--foreground)]">Sidebar & Layout</h2>
              <p className="mt-0.5 text-xs text-[var(--muted-foreground)]">
                Control default panel visibility on desktop screens.
              </p>
            </div>

            <div className="flex items-center justify-between gap-4 border-t border-[var(--border)] pt-4">
              <div>
                <p className="text-sm font-medium text-[var(--foreground)]">
                  Start with sidebar collapsed
                </p>
                <p className="text-xs text-[var(--muted-foreground)]">
                  Keep the left navigation rail compact by default.
                </p>
              </div>
              <Switch
                checked={settings.sidebarDefaultCollapsed}
                onCheckedChange={(checked) => {
                  updateSettings({ sidebarDefaultCollapsed: checked });
                  setSidebarCollapsed(checked);
                }}
              />
            </div>

            <div className="flex items-center justify-between gap-4 border-t border-[var(--border)] pt-4">
              <div>
                <p className="text-sm font-medium text-[var(--foreground)]">
                  Show Knowledge Base panel on Home
                </p>
                <p className="text-xs text-[var(--muted-foreground)]">
                  Display document stats, upload dropzone, and PDF cards on the homepage.
                </p>
              </div>
              <Switch
                checked={settings.showRightPanelOnHome}
                onCheckedChange={(checked) => {
                  updateSettings({ showRightPanelOnHome: checked });
                  setRightPanelOpen(checked);
                }}
              />
            </div>
          </section>

          {/* Backend Connection */}
          <section className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5 shadow-[var(--shadow-xs)] space-y-4">
            <div className="flex items-start justify-between gap-3">
              <div>
                <h2 className="flex items-center gap-2 text-sm font-bold text-[var(--foreground)]">
                  <Server className="h-4 w-4 text-[var(--brand)]" />
                  Backend Connection
                </h2>
                <p className="mt-0.5 text-xs text-[var(--muted-foreground)]">
                  Live status from the FastAPI health endpoint and your indexed documents.
                </p>
              </div>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => void health.checkNow()}
                disabled={health.status === "checking"}
              >
                <RefreshCw
                  className={cn("h-3.5 w-3.5", health.status === "checking" && "animate-spin")}
                />
                Test connection
              </Button>
            </div>

            <dl className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div className="rounded-xl border border-[var(--border)] bg-[var(--sidebar)]/50 p-3">
                <dt className="text-[11px] font-medium text-[var(--muted-foreground)]">Status</dt>
                <dd className="mt-1 flex items-center gap-2 text-sm font-semibold text-[var(--foreground)]">
                  <span className={cn("h-2.5 w-2.5 rounded-full", statusColor)} />
                  <span>{statusText}</span>
                </dd>
              </div>

              <div className="rounded-xl border border-[var(--border)] bg-[var(--sidebar)]/50 p-3">
                <dt className="text-[11px] font-medium text-[var(--muted-foreground)]">
                  Your Indexed Library
                </dt>
                <dd className="mt-1 flex items-center gap-1.5 text-sm font-semibold text-[var(--foreground)]">
                  <Database className="h-3.5 w-3.5 text-[var(--muted-foreground)]" />
                  <span>
                    {documentsLoading
                      ? "Loading..."
                      : `${totalDocuments} ${totalDocuments === 1 ? "doc" : "docs"} • ${totalChunks} ${
                          totalChunks === 1 ? "chunk" : "chunks"
                        }`}
                  </span>
                </dd>
              </div>

              <div className="rounded-xl border border-[var(--border)] bg-[var(--sidebar)]/50 p-3 sm:col-span-2">
                <dt className="text-[11px] font-medium text-[var(--muted-foreground)]">
                  API Base URL (VITE_API_BASE_URL)
                </dt>
                <dd className="mt-1 break-all font-mono text-xs text-[var(--foreground)]">
                  {API_BASE_URL}
                </dd>
                {health.welcomeMessage && (
                  <p className="mt-1.5 text-[11px] text-[var(--muted-foreground)]">
                    Server greeting: “{health.welcomeMessage}”
                  </p>
                )}
                {health.error && (
                  <p className="mt-1.5 text-[11px] text-[var(--danger)]">{health.error}</p>
                )}
                {health.lastCheckedAt && (
                  <p className="mt-1 text-[10.5px] text-[var(--muted-foreground)]">
                    Last checked: {formatDateTime(health.lastCheckedAt)}
                  </p>
                )}
              </div>
            </dl>
          </section>

          {/* Data Management */}
          <section className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5 shadow-[var(--shadow-xs)] space-y-4">
            <div>
              <h2 className="text-sm font-bold text-[var(--foreground)]">Data & Preferences</h2>
              <p className="mt-0.5 text-xs text-[var(--muted-foreground)]">
                Conversation history is stored in your Supabase account. Indexed documents are not
                affected when clearing conversations.
              </p>
            </div>

            <div className="flex flex-col gap-3 border-t border-[var(--border)] pt-4 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <p className="text-sm font-medium text-[var(--foreground)]">
                  Clear conversation history
                </p>
                <p className="text-xs text-[var(--muted-foreground)]">
                  {conversations.length}{" "}
                  {conversations.length === 1 ? "conversation" : "conversations"} in your account.
                </p>
              </div>
              <Button
                type="button"
                variant="outline"
                size="sm"
                disabled={conversations.length === 0}
                onClick={() => setConfirmClearHistory(true)}
                className="text-[var(--danger)] hover:bg-[var(--danger-soft)] hover:text-[var(--danger)]"
              >
                <Trash2 className="h-3.5 w-3.5" />
                Clear history
              </Button>
            </div>

            <div className="flex flex-col gap-3 border-t border-[var(--border)] pt-4 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <p className="text-sm font-medium text-[var(--foreground)]">
                  Reset display preferences
                </p>
                <p className="text-xs text-[var(--muted-foreground)]">
                  Restore light theme and default panel visibility for this browser.
                </p>
              </div>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => setConfirmResetPrefs(true)}
              >
                <RotateCcw className="h-3.5 w-3.5" />
                Reset preferences
              </Button>
            </div>
          </section>
        </motion.div>
      </div>

      <ConfirmDialog
        open={confirmClearHistory}
        onOpenChange={(next) => (!isClearingHistory ? setConfirmClearHistory(next) : undefined)}
        title="Clear conversation history?"
        description="All saved conversations and messages in your Supabase account will be removed permanently. Your indexed PDF documents will remain intact."
        confirmLabel="Clear history"
        destructive
        isLoading={isClearingHistory}
        onConfirm={async () => {
          setIsClearingHistory(true);
          const ok = await clearAllConversations();
          setIsClearingHistory(false);
          if (ok) {
            toast.success("Conversation history cleared.");
            setConfirmClearHistory(false);
          }
        }}
      />

      <ConfirmDialog
        open={confirmResetPrefs}
        onOpenChange={setConfirmResetPrefs}
        title="Reset display preferences?"
        description="Your theme and sidebar panel visibility settings will return to their default values."
        confirmLabel="Reset preferences"
        onConfirm={() => {
          resetSettings();
          setSidebarCollapsed(false);
          setRightPanelOpen(true);
          toast.success("Preferences reset to defaults.");
          setConfirmResetPrefs(false);
        }}
      />
    </div>
  );
}
