import { useMemo, useState } from "react";
import { AlertCircle, CheckCircle2, Loader2, MailCheck } from "lucide-react";
import { Link, useLocation } from "react-router-dom";
import { toast } from "sonner";
import { AuthLayout } from "@/components/auth/AuthLayout";
import { AuthLoadingScreen } from "@/components/auth/ProtectedRoute";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useAuth } from "@/hooks/useAuth";

interface VerifyState {
  email?: string;
  status?: "pending";
}

export function VerifyEmailPage() {
  const { user, isLoading, resendVerificationEmail } = useAuth();
  const location = useLocation();
  const state = (location.state as VerifyState | null) ?? null;

  const [emailInput, setEmailInput] = useState(state?.email ?? "");
  const [resending, setResending] = useState(false);
  const [resendError, setResendError] = useState<string | null>(null);

  const callbackError = useMemo(() => {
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

  const isVerified = Boolean(user?.email_confirmed_at);

  const handleResend = async (e: React.FormEvent) => {
    e.preventDefault();
    setResendError(null);
    const trimmed = emailInput.trim();
    if (!trimmed || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmed)) {
      setResendError("Please enter a valid email address.");
      return;
    }

    setResending(true);
    const result = await resendVerificationEmail(trimmed);
    setResending(false);

    if (result.error) {
      setResendError(result.error);
      return;
    }
    toast.success("Verification email resent. Please check your inbox.");
  };

  if (callbackError) {
    return (
      <AuthLayout
        title="Verification failed"
        subtitle="We could not verify your email with this link."
        footer={
          <Link to="/login" className="font-medium text-[var(--brand)] hover:underline">
            Back to sign in
          </Link>
        }
      >
        <div className="space-y-4">
          <div className="flex items-start gap-2 rounded-xl border border-red-200 bg-[var(--danger-soft)]/60 p-3 text-xs text-[var(--danger)] dark:border-red-900/60">
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
            <span className="leading-relaxed">{callbackError}</span>
          </div>

          <form onSubmit={(e) => void handleResend(e)} className="space-y-3">
            <Input
              type="email"
              placeholder="Enter your email to resend"
              value={emailInput}
              onChange={(e) => setEmailInput(e.target.value)}
              className="h-10"
            />
            {resendError && <p className="text-xs text-[var(--danger)]">{resendError}</p>}
            <Button type="submit" disabled={resending} className="h-10 w-full rounded-xl">
              {resending ? <Loader2 className="h-4 w-4 animate-spin" /> : <MailCheck className="h-4 w-4" />}
              Resend verification email
            </Button>
          </form>
        </div>
      </AuthLayout>
    );
  }

  if (isVerified) {
    return (
      <AuthLayout
        title="Email verified"
        subtitle="Your Retrivex account is confirmed and ready to use."
      >
        <div className="space-y-5 text-center">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl border border-[var(--brand-tint)] bg-[var(--brand-soft)] text-[var(--brand)]">
            <CheckCircle2 className="h-6 w-6" />
          </div>
          {user?.email && (
            <p className="text-xs text-[var(--muted-foreground)]">
              Signed in as <span className="font-semibold text-[var(--foreground)]">{user.email}</span>
            </p>
          )}
          <Button asChild className="h-10 w-full rounded-xl">
            <Link to="/">Continue to Retrivex</Link>
          </Button>
        </div>
      </AuthLayout>
    );
  }

  return (
    <AuthLayout
      title="Verify your email"
      subtitle={
        state?.email
          ? `We sent a confirmation link to ${state.email}.`
          : "Open the verification link in your inbox to activate your account."
      }
      footer={
        <Link to="/login" className="font-medium text-[var(--brand)] hover:underline">
          Back to sign in
        </Link>
      }
    >
      <div className="space-y-5 text-center">
        <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl border border-[var(--brand-tint)] bg-[var(--brand-soft)] text-[var(--brand)]">
          <MailCheck className="h-6 w-6" />
        </div>
        <p className="text-xs leading-relaxed text-[var(--muted-foreground)]">
          Click the link inside your confirmation email to verify your address. If it doesn&apos;t
          appear within a minute, check your spam folder or resend it below.
        </p>

        <form onSubmit={(e) => void handleResend(e)} className="space-y-3 text-left">
          <Input
            type="email"
            placeholder="you@company.com"
            value={emailInput}
            onChange={(e) => setEmailInput(e.target.value)}
            className="h-10"
            aria-label="Email address"
          />
          {resendError && <p className="text-xs text-[var(--danger)]">{resendError}</p>}
          <Button
            type="submit"
            variant="outline"
            disabled={resending}
            className="h-10 w-full rounded-xl"
          >
            {resending ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
            Resend verification email
          </Button>
        </form>
      </div>
    </AuthLayout>
  );
}
