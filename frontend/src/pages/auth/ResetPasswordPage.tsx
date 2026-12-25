import { useMemo, useState } from "react";
import { AlertCircle, CheckCircle2, KeyRound, Loader2 } from "lucide-react";
import { Link, useNavigate } from "react-router-dom";
import { toast } from "sonner";
import { AuthLayout } from "@/components/auth/AuthLayout";
import { PasswordInput } from "@/components/auth/PasswordInput";
import { AuthLoadingScreen } from "@/components/auth/ProtectedRoute";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/hooks/useAuth";

export function ResetPasswordPage() {
  const { session, isLoading, isRecoveryMode, updatePassword, clearRecoveryMode } = useAuth();
  const navigate = useNavigate();

  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const urlError = useMemo(() => {
    const hashParams = new URLSearchParams(window.location.hash.replace(/^#/, ""));
    const searchParams = new URLSearchParams(window.location.search);
    return (
      hashParams.get("error_description") ||
      searchParams.get("error_description") ||
      hashParams.get("error") ||
      searchParams.get("error")
    );
  }, []);

  if (isLoading) {
    return <AuthLoadingScreen />;
  }

  const canReset = Boolean(session) || isRecoveryMode;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (newPassword.length < 8) {
      setError("Password must be at least 8 characters long.");
      return;
    }
    if (newPassword !== confirmPassword) {
      setError("Passwords do not match.");
      return;
    }

    setIsSubmitting(true);
    const result = await updatePassword(newPassword);
    setIsSubmitting(false);

    if (result.error) {
      setError(result.error);
      return;
    }

    setDone(true);
    toast.success("Password updated successfully.");
  };

  return (
    <AuthLayout
      title={done ? "Password updated" : "Set a new password"}
      subtitle={
        done
          ? "Your account password has been changed securely."
          : "Choose a strong new password for your Retrivex account."
      }
      footer={
        <Link
          to={session ? "/" : "/login"}
          onClick={() => clearRecoveryMode()}
          className="font-medium text-[var(--brand)] hover:underline"
        >
          {session ? "Continue to Retrivex" : "Back to sign in"}
        </Link>
      }
    >
      {done ? (
        <div className="space-y-5 text-center">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl border border-[var(--brand-tint)] bg-[var(--brand-soft)] text-[var(--brand)]">
            <CheckCircle2 className="h-6 w-6" />
          </div>
          <Button
            type="button"
            className="h-10 w-full rounded-xl"
            onClick={() => {
              clearRecoveryMode();
              navigate(session ? "/" : "/login", { replace: true });
            }}
          >
            {session ? "Go to Workspace" : "Sign in"}
          </Button>
        </div>
      ) : urlError || !canReset ? (
        <div className="space-y-4 text-center">
          <div className="flex items-start gap-2 rounded-xl border border-red-200 bg-[var(--danger-soft)]/60 p-3 text-left text-xs text-[var(--danger)] dark:border-red-900/60">
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
            <span className="leading-relaxed">
              {urlError ||
                "This password reset link is invalid or has expired. Please request a new recovery link."}
            </span>
          </div>
          <Button asChild variant="outline" className="h-10 w-full rounded-xl">
            <Link to="/forgot-password">Request new reset link</Link>
          </Button>
        </div>
      ) : (
        <form onSubmit={(e) => void handleSubmit(e)} className="space-y-4" noValidate>
          {error && (
            <div className="flex items-start gap-2 rounded-xl border border-red-200 bg-[var(--danger-soft)]/60 p-3 text-xs text-[var(--danger)] dark:border-red-900/60">
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
              <span className="leading-relaxed">{error}</span>
            </div>
          )}

          <div className="space-y-1.5">
            <label
              htmlFor="reset-password"
              className="text-xs font-semibold text-[var(--foreground)]"
            >
              New password
            </label>
            <PasswordInput
              id="reset-password"
              autoComplete="new-password"
              placeholder="At least 8 characters"
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              disabled={isSubmitting}
              className="h-10"
              required
            />
          </div>

          <div className="space-y-1.5">
            <label
              htmlFor="reset-confirm"
              className="text-xs font-semibold text-[var(--foreground)]"
            >
              Confirm new password
            </label>
            <PasswordInput
              id="reset-confirm"
              autoComplete="new-password"
              placeholder="Re-enter your new password"
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              disabled={isSubmitting}
              className="h-10"
              required
            />
          </div>

          <Button type="submit" disabled={isSubmitting} className="h-10 w-full rounded-xl">
            {isSubmitting ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                Updating password...
              </>
            ) : (
              <>
                <KeyRound className="h-4 w-4" />
                Update password
              </>
            )}
          </Button>
        </form>
      )}
    </AuthLayout>
  );
}
