export type ThemePreference = "light" | "dark";

export interface AppSettings {
  workspaceName: string;
  theme: ThemePreference;
  sidebarDefaultCollapsed: boolean;
  showRightPanelOnHome: boolean;
}

export const DEFAULT_SETTINGS: AppSettings = {
  workspaceName: "Local Workspace",
  theme: "light",
  sidebarDefaultCollapsed: false,
  showRightPanelOnHome: true,
};
