import { MotionConfig } from "framer-motion";
import { BrowserRouter, Navigate, Route, Routes } from "react-router-dom";
import { Toaster } from "sonner";
import { ProtectedRoute } from "@/components/auth/ProtectedRoute";
import { PublicOnlyRoute } from "@/components/auth/PublicOnlyRoute";
import { TooltipProvider } from "@/components/ui/tooltip";
import { AppProvider } from "@/context/AppContext";
import { AuthProvider } from "@/context/AuthContext";
import { AppShell } from "@/layouts/AppShell";
import { ForgotPasswordPage } from "@/pages/auth/ForgotPasswordPage";
import { LoginPage } from "@/pages/auth/LoginPage";
import { ResetPasswordPage } from "@/pages/auth/ResetPasswordPage";
import { SignUpPage } from "@/pages/auth/SignUpPage";
import { VerifyEmailPage } from "@/pages/auth/VerifyEmailPage";
import { ChatPage } from "@/pages/ChatPage";
import { HistoryPage } from "@/pages/HistoryPage";
import { HomePage } from "@/pages/HomePage";
import { KnowledgeBasePage } from "@/pages/KnowledgeBasePage";
import { SettingsPage } from "@/pages/SettingsPage";

export function App() {
  return (
    <MotionConfig reducedMotion="user">
      <TooltipProvider delayDuration={250}>
        <BrowserRouter>
          <AuthProvider>
            <AppProvider>
              <Routes>
                {/* Public-only auth routes (redirect to / when signed in) */}
                <Route element={<PublicOnlyRoute />}>
                  <Route path="/login" element={<LoginPage />} />
                  <Route path="/signup" element={<SignUpPage />} />
                  <Route path="/forgot-password" element={<ForgotPasswordPage />} />
                </Route>

                {/* Callback routes accessible during session transitions */}
                <Route path="/reset-password" element={<ResetPasswordPage />} />
                <Route path="/verify-email" element={<VerifyEmailPage />} />

                {/* Protected application routes */}
                <Route element={<ProtectedRoute />}>
                  <Route element={<AppShell />}>
                    <Route path="/" element={<HomePage />} />
                    <Route path="/chat/:id" element={<ChatPage />} />
                    <Route path="/knowledge-base" element={<KnowledgeBasePage />} />
                    <Route path="/history" element={<HistoryPage />} />
                    <Route path="/settings" element={<SettingsPage />} />
                  </Route>
                </Route>

                <Route path="*" element={<Navigate to="/" replace />} />
              </Routes>
              <Toaster
                position="bottom-right"
                richColors={false}
                toastOptions={{
                  style: {
                    background: "var(--surface-elevated)",
                    color: "var(--foreground)",
                    border: "1px solid var(--border)",
                    boxShadow: "0 8px 24px rgba(15, 23, 42, 0.08)",
                    fontFamily: "var(--font-sans)",
                  },
                }}
              />
            </AppProvider>
          </AuthProvider>
        </BrowserRouter>
      </TooltipProvider>
    </MotionConfig>
  );
}

export default App;
