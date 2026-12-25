import { useCallback, useEffect, useState } from "react";
import { getHealth, getWelcome } from "@/services/api";

export type BackendStatus = "checking" | "online" | "offline";

export interface BackendHealthState {
  status: BackendStatus;
  welcomeMessage: string | null;
  lastCheckedAt: string | null;
  error: string | null;
  checkNow: () => Promise<void>;
}

const POLL_INTERVAL_MS = 30000;

export function useBackendHealth(): BackendHealthState {
  const [status, setStatus] = useState<BackendStatus>("checking");
  const [welcomeMessage, setWelcomeMessage] = useState<string | null>(null);
  const [lastCheckedAt, setLastCheckedAt] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const checkNow = useCallback(
    async (includeWelcome = false) => {
      try {
        const health = await getHealth();
        const healthy = health.status.toLowerCase() === "healthy";
        setStatus(healthy ? "online" : "offline");
        setError(null);
        setLastCheckedAt(new Date().toISOString());

        if (includeWelcome || welcomeMessage === null) {
          try {
            const welcome = await getWelcome();
            setWelcomeMessage(welcome.message);
          } catch {
            // Optional metadata; ignore if root endpoint fails while health passed
          }
        }
      } catch (err) {
        setStatus("offline");
        setError(err instanceof Error ? err.message : "Backend unreachable.");
        setLastCheckedAt(new Date().toISOString());
      }
    },
    [welcomeMessage],
  );

  useEffect(() => {
    void checkNow(true);
    const interval = window.setInterval(() => {
      void checkNow(false);
    }, POLL_INTERVAL_MS);
    return () => window.clearInterval(interval);
  }, [checkNow]);

  const manualCheck = useCallback(async () => {
    setStatus("checking");
    await checkNow(true);
  }, [checkNow]);

  return {
    status,
    welcomeMessage,
    lastCheckedAt,
    error,
    checkNow: manualCheck,
  };
}
