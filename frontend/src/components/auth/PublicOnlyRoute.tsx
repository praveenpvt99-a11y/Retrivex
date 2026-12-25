import { Navigate, Outlet } from "react-router-dom";
import { AuthLoadingScreen } from "@/components/auth/ProtectedRoute";
import { useAuth } from "@/hooks/useAuth";

export function PublicOnlyRoute() {
  const { user, isLoading, isRecoveryMode } = useAuth();

  if (isLoading) {
    return <AuthLoadingScreen />;
  }

  if (isRecoveryMode) {
    return <Navigate to="/reset-password" replace />;
  }

  if (user) {
    return <Navigate to="/" replace />;
  }

  return <Outlet />;
}
