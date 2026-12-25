import { motion } from "framer-motion";
import { AlertCircle } from "lucide-react";
import { RetrivexLogo } from "@/components/brand/RetrivexLogo";
import { WaveDecoration } from "@/components/shared/WaveDecoration";
import { useAuth } from "@/hooks/useAuth";

interface AuthLayoutProps {
  title: string;
  subtitle: string;
  children: React.ReactNode;
  footer?: React.ReactNode;
}

export function AuthLayout({ title, subtitle, children, footer }: AuthLayoutProps) {
  const { isConfigured } = useAuth();

  return (
    <div className="relative flex min-h-screen w-full flex-col items-center justify-center overflow-hidden bg-[var(--background)] px-4 py-10 sm:px-6">
      <div className="relative z-10 w-full max-w-[430px]">
        {/* Brand Header */}
        <div className="mb-7 flex flex-col items-center text-center">
          <div className="mb-3 flex items-center gap-2.5">
            <RetrivexLogo className="h-9 w-9" />
            <div className="text-left">
              <div className="text-[22px] font-bold leading-none tracking-[-0.025em] text-[var(--foreground)]">
                Retrivex
              </div>
              <div className="mt-1 text-[11px] font-medium text-[var(--muted-foreground)]">
                Enterprise AI Knowledge Assistant
              </div>
            </div>
          </div>
        </div>

        {/* Auth Card */}
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
          className="rounded-2xl border border-[var(--border)] bg-[var(--surface)]/95 p-6 shadow-[var(--shadow-composer)] backdrop-blur-[2px] sm:p-8"
        >
          <div className="mb-6 text-center">
            <h1 className="text-[22px] font-bold tracking-[-0.025em] text-[var(--foreground)]">
              {title}
            </h1>
            <p className="mt-1.5 text-sm leading-relaxed text-[var(--muted-foreground)]">
              {subtitle}
            </p>
          </div>

          {!isConfigured && (
            <div className="mb-5 flex items-start gap-2.5 rounded-xl border border-red-200 bg-[var(--danger-soft)]/60 p-3 text-xs text-[var(--danger)] dark:border-red-900/60">
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
              <p className="leading-relaxed">
                Supabase is not configured. Ensure <code className="font-mono">VITE_SUPABASE_URL</code>{" "}
                and <code className="font-mono">VITE_SUPABASE_PUBLISHABLE_KEY</code> are set in{" "}
                <code className="font-mono">frontend/.env</code>.
              </p>
            </div>
          )}

          {children}
        </motion.div>

        {footer && <div className="mt-5 text-center text-sm text-[var(--muted-foreground)]">{footer}</div>}
      </div>

      <WaveDecoration />
    </div>
  );
}
