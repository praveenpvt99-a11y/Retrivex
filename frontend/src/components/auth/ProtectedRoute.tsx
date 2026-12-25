import { Loader2 } from "lucide-react";
import { Navigate, Outlet, useLocation } from "react-router-dom";
import { RetrivexLogo } from "@/components/brand/RetrivexLogo";
import { useAuth } from "@/hooks/useAuth";

export function AuthLoadingScreen() {
  return (
    <div className="flex h-screen w-full flex-col items-center justify-center gap-3 bg-[var(--background)]">
      <RetrivexLogo className="h-10 w-10" />
      <div className="flex items-center gap-2 text-sm text-[var(--muted-foreground)]">
        <Loader2 className="h-4 w-4 animate-spin text-[var(--brand)]" />
        <span>Verifying session...</span>
      </div>
    </div>
  );
}

export function ProtectedRoute() {
  const { user, isLoading, isRecoveryMode } = useAuth();
  const location = useLocation();

  if (isLoading) {
    return <AuthLoadingScreen />;
  }

  if (isRecoveryMode && location.pathname !== "/reset-password") {
    return <Navigate to="/reset-password" replace />;
  }

  if (!user) {
    return <Navigate to="/login" state={{ from: location }} replace />;
  }

  return <Outlet />;
}
