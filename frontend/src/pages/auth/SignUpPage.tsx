import { useState } from "react";
import { AlertCircle, CheckCircle2, Loader2, UserPlus } from "lucide-react";
import { Link, useNavigate } from "react-router-dom";
import { toast } from "sonner";
import { AuthLayout } from "@/components/auth/AuthLayout";
import { PasswordInput } from "@/components/auth/PasswordInput";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useAuth } from "@/hooks/useAuth";

export function SignUpPage() {
  const { signUp, isConfigured } = useAuth();
  const navigate = useNavigate();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    const trimmedEmail = email.trim();
    if (!trimmedEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedEmail)) {
      setError("Please enter a valid email address.");
      return;
    }
    if (password.length < 8) {
      setError("Password must be at least 8 characters long.");
      return;
    }
    if (password !== confirmPassword) {
      setError("Passwords do not match.");
      return;
    }

    setIsSubmitting(true);
    const result = await signUp(trimmedEmail, password);
    setIsSubmitting(false);

    if (result.error) {
      setError(result.error);
      return;
    }

    if (result.requiresEmailVerification) {
      toast.success("Account created! Please verify your email address.");
      navigate("/verify-email", { state: { email: trimmedEmail, status: "pending" } });
    } else {
      toast.success("Account created! Welcome to Retrivex.");
      navigate("/", { replace: true });
    }
  };

  const meetsLength = password.length >= 8;
  const matchesConfirm = confirmPassword.length > 0 && password === confirmPassword;

  return (
    <AuthLayout
      title="Create your account"
      subtitle="Start indexing private PDFs and asking cited questions in seconds."
      footer={
        <>
          Already have an account?{" "}
          <Link to="/login" className="font-semibold text-[var(--brand)] hover:underline">
            Sign in
          </Link>
        </>
      }
    >
      <form onSubmit={(e) => void handleSubmit(e)} className="space-y-4" noValidate>
        {error && (
          <div className="flex items-start gap-2 rounded-xl border border-red-200 bg-[var(--danger-soft)]/60 p-3 text-xs text-[var(--danger)] dark:border-red-900/60">
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
            <span className="leading-relaxed">{error}</span>
          </div>
        )}

        <div className="space-y-1.5">
          <label htmlFor="signup-email" className="text-xs font-semibold text-[var(--foreground)]">
            Work email
          </label>
          <Input
            id="signup-email"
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

        <div className="space-y-1.5">
          <label
            htmlFor="signup-password"
            className="text-xs font-semibold text-[var(--foreground)]"
          >
            Password
          </label>
          <PasswordInput
            id="signup-password"
            autoComplete="new-password"
            placeholder="At least 8 characters"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            disabled={isSubmitting}
            className="h-10"
            required
          />
        </div>

        <div className="space-y-1.5">
          <label
            htmlFor="signup-confirm"
            className="text-xs font-semibold text-[var(--foreground)]"
          >
            Confirm password
          </label>
          <PasswordInput
            id="signup-confirm"
            autoComplete="new-password"
            placeholder="Re-enter your password"
            value={confirmPassword}
            onChange={(e) => setConfirmPassword(e.target.value)}
            disabled={isSubmitting}
            className="h-10"
            required
          />
        </div>

        {/* Subtle password checklist */}
        {(password.length > 0 || confirmPassword.length > 0) && (
          <div className="space-y-1 rounded-xl border border-[var(--border)] bg-[var(--sidebar)]/60 px-3 py-2.5 text-[11.5px]">
            <div
              className={
                meetsLength
                  ? "flex items-center gap-1.5 text-[var(--brand)] font-medium"
                  : "flex items-center gap-1.5 text-[var(--muted-foreground)]"
              }
            >
              <CheckCircle2 className="h-3.5 w-3.5" />
              <span>At least 8 characters</span>
            </div>
            <div
              className={
                matchesConfirm
                  ? "flex items-center gap-1.5 text-[var(--brand)] font-medium"
                  : "flex items-center gap-1.5 text-[var(--muted-foreground)]"
              }
            >
              <CheckCircle2 className="h-3.5 w-3.5" />
              <span>Passwords match</span>
            </div>
          </div>
        )}

        <Button
          type="submit"
          size="lg"
          disabled={isSubmitting || !isConfigured}
          className="mt-2 h-10 w-full rounded-xl"
        >
          {isSubmitting ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin" />
              Creating account...
            </>
          ) : (
            <>
              <UserPlus className="h-4 w-4" />
              Create account
            </>
          )}
        </Button>
      </form>
    </AuthLayout>
  );
}
