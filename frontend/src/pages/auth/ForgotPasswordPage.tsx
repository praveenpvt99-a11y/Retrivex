import { useState } from "react";
import { AlertCircle, ArrowLeft, CheckCircle2, Loader2, Mail } from "lucide-react";
import { Link } from "react-router-dom";
import { toast } from "sonner";
import { AuthLayout } from "@/components/auth/AuthLayout";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useAuth } from "@/hooks/useAuth";

export function ForgotPasswordPage() {
  const { sendPasswordReset, isConfigured } = useAuth();

  const [email, setEmail] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [sent, setSent] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    const trimmedEmail = email.trim();
    if (!trimmedEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedEmail)) {
      setError("Please enter a valid email address.");
      return;
    }

    setIsSubmitting(true);
    const result = await sendPasswordReset(trimmedEmail);
    setIsSubmitting(false);

    if (result.error) {
      setError(result.error);
      return;
    }

    setSent(true);
    toast.success("Password reset link sent.");
  };

  return (
    <AuthLayout
      title={sent ? "Check your inbox" : "Reset your password"}
      subtitle={
        sent
          ? `We sent password recovery instructions to ${email.trim()}.`
          : "Enter your account email and we'll send you a secure reset link."
      }
      footer={
        <Link
          to="/login"
          className="inline-flex items-center gap-1.5 font-medium text-[var(--brand)] hover:underline"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Back to sign in
        </Link>
      }
    >
      {sent ? (
        <div className="space-y-5 text-center">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl border border-[var(--brand-tint)] bg-[var(--brand-soft)] text-[var(--brand)]">
            <CheckCircle2 className="h-6 w-6" />
          </div>
          <p className="text-xs leading-relaxed text-[var(--muted-foreground)]">
            Didn&apos;t receive the email? Check your spam folder or request another link below.
          </p>
          <div className="flex flex-col gap-2">
            <Button
              type="button"
              variant="outline"
              onClick={() => void handleSubmit({ preventDefault: () => {} } as React.FormEvent)}
              disabled={isSubmitting}
              className="h-10 w-full rounded-xl"
            >
              {isSubmitting ? <Loader2 className="h-4 w-4 animate-spin" /> : <Mail className="h-4 w-4" />}
              Resend reset link
            </Button>
          </div>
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
            <label htmlFor="forgot-email" className="text-xs font-semibold text-[var(--foreground)]">
              Email address
            </label>
            <Input
              id="forgot-email"
              type="email"
              autoComplete="email"
              placeholder="you@company.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              disabled={isSubmitting}
              className="h-10"
              required
            />
          </div>

          <Button
            type="submit"
            size="lg"
            disabled={isSubmitting || !isConfigured}
            className="h-10 w-full rounded-xl"
          >
            {isSubmitting ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                Sending link...
              </>
            ) : (
              <>
                <Mail className="h-4 w-4" />
                Send reset link
              </>
            )}
          </Button>
        </form>
      )}
    </AuthLayout>
  );
}
