import { useCallback, useEffect, useState } from "react";
import { DEFAULT_SETTINGS, type AppSettings } from "@/types/settings";
import { safeGetItem, safeRemoveItem, safeSetItem } from "@/utils/storage";

const SETTINGS_KEY = "retrivex.settings.v1";

function loadInitialSettings(): AppSettings {
  const stored = safeGetItem<Partial<AppSettings>>(SETTINGS_KEY, {});
  return {
    workspaceName:
      typeof stored.workspaceName === "string" && stored.workspaceName.trim()
        ? stored.workspaceName
        : DEFAULT_SETTINGS.workspaceName,
    theme: stored.theme === "dark" ? "dark" : "light",
    sidebarDefaultCollapsed: Boolean(stored.sidebarDefaultCollapsed),
    showRightPanelOnHome:
      typeof stored.showRightPanelOnHome === "boolean"
        ? stored.showRightPanelOnHome
        : DEFAULT_SETTINGS.showRightPanelOnHome,
  };
}

export function useSettings() {
  const [settings, setSettings] = useState<AppSettings>(loadInitialSettings);

  useEffect(() => {
    const root = document.documentElement;
    if (settings.theme === "dark") {
      root.classList.add("dark");
    } else {
      root.classList.remove("dark");
    }
    safeSetItem(SETTINGS_KEY, settings);
  }, [settings]);

  const updateSettings = useCallback((partial: Partial<AppSettings>) => {
    setSettings((prev) => ({ ...prev, ...partial }));
  }, []);

  const resetSettings = useCallback(() => {
    safeRemoveItem(SETTINGS_KEY);
    setSettings(DEFAULT_SETTINGS);
  }, []);

  return { settings, updateSettings, resetSettings };
}
