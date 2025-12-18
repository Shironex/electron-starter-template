/**
 * Theme Handler
 *
 * IPC handlers for theme mode operations migrated to the factory pattern.
 * This module provides handlers for getting and setting the application theme
 * (dark, light, or system) using Electron's nativeTheme API.
 *
 * Channels:
 * - theme-mode:current - Get the current theme source
 * - theme-mode:toggle - Toggle between dark and light themes
 * - theme-mode:dark - Switch to dark mode
 * - theme-mode:light - Switch to light mode
 * - theme-mode:system - Switch to system theme
 *
 * @example
 * ```typescript
 * import { themeHandlerGroup, themeContextConfig } from "./handlers/theme.handler";
 *
 * // Register with factory
 * ipcFactory.registerGroup(themeHandlerGroup);
 *
 * // Register context for renderer
 * contextFactory.registerContext(themeContextConfig);
 * ```
 */

import { nativeTheme } from "electron";
import { debugLog } from "../../../debug-mode";
import type {
  IPCHandlerGroup,
  IPCInvokeChannelConfig,
  ThemeMode,
} from "../ipc-types";
import type { ContextAPIConfig } from "../ipc-types";

// =============================================================================
// Channel Constants
// =============================================================================

/**
 * Theme mode channel names
 * These are kept consistent with the existing channel names for backward compatibility
 */
export const THEME_CHANNELS = {
  /** Get the current theme mode */
  CURRENT: "theme-mode:current",
  /** Toggle between dark and light themes */
  TOGGLE: "theme-mode:toggle",
  /** Switch to dark mode */
  DARK: "theme-mode:dark",
  /** Switch to light mode */
  LIGHT: "theme-mode:light",
  /** Switch to system theme */
  SYSTEM: "theme-mode:system",
} as const;

// =============================================================================
// Handler Implementations
// =============================================================================

/**
 * Handler for getting the current theme mode
 * Returns the current theme source from nativeTheme
 */
const handleThemeCurrent: IPCInvokeChannelConfig<void, ThemeMode>["handler"] = () => {
  debugLog.ipc(`THEME_CURRENT called - Current theme: ${nativeTheme.themeSource}`);
  return nativeTheme.themeSource as ThemeMode;
};

/**
 * Handler for toggling the theme
 * Switches between dark and light modes and returns whether dark mode is active
 */
const handleThemeToggle: IPCInvokeChannelConfig<void, boolean>["handler"] = () => {
  const oldTheme = nativeTheme.shouldUseDarkColors ? "dark" : "light";
  if (nativeTheme.shouldUseDarkColors) {
    nativeTheme.themeSource = "light";
  } else {
    nativeTheme.themeSource = "dark";
  }
  const newTheme = nativeTheme.shouldUseDarkColors ? "dark" : "light";
  debugLog.ipc(`THEME_TOGGLE called - Changed from ${oldTheme} to ${newTheme}`);
  return nativeTheme.shouldUseDarkColors;
};

/**
 * Handler for switching to dark mode
 */
const handleThemeDark: IPCInvokeChannelConfig<void, void>["handler"] = () => {
  debugLog.ipc("THEME_DARK called - Switching to dark mode");
  nativeTheme.themeSource = "dark";
};

/**
 * Handler for switching to light mode
 */
const handleThemeLight: IPCInvokeChannelConfig<void, void>["handler"] = () => {
  debugLog.ipc("THEME_LIGHT called - Switching to light mode");
  nativeTheme.themeSource = "light";
};

/**
 * Handler for switching to system theme
 * Returns whether the system is currently using dark mode
 */
const handleThemeSystem: IPCInvokeChannelConfig<void, boolean>["handler"] = () => {
  debugLog.ipc("THEME_SYSTEM called - Switching to system theme");
  nativeTheme.themeSource = "system";
  const isDark = nativeTheme.shouldUseDarkColors;
  debugLog.ipc(`THEME_SYSTEM - System is using ${isDark ? "dark" : "light"} mode`);
  return isDark;
};

// =============================================================================
// Channel Configurations
// =============================================================================

/**
 * Theme current channel configuration
 */
const themeCurrentChannel: IPCInvokeChannelConfig<void, ThemeMode> = {
  channel: THEME_CHANNELS.CURRENT,
  pattern: "invoke",
  description: "Get the current theme mode (dark, light, or system)",
  handler: handleThemeCurrent,
};

/**
 * Theme toggle channel configuration
 */
const themeToggleChannel: IPCInvokeChannelConfig<void, boolean> = {
  channel: THEME_CHANNELS.TOGGLE,
  pattern: "invoke",
  description: "Toggle between dark and light themes",
  handler: handleThemeToggle,
};

/**
 * Theme dark channel configuration
 */
const themeDarkChannel: IPCInvokeChannelConfig<void, void> = {
  channel: THEME_CHANNELS.DARK,
  pattern: "invoke",
  description: "Switch to dark mode",
  handler: handleThemeDark,
};

/**
 * Theme light channel configuration
 */
const themeLightChannel: IPCInvokeChannelConfig<void, void> = {
  channel: THEME_CHANNELS.LIGHT,
  pattern: "invoke",
  description: "Switch to light mode",
  handler: handleThemeLight,
};

/**
 * Theme system channel configuration
 */
const themeSystemChannel: IPCInvokeChannelConfig<void, boolean> = {
  channel: THEME_CHANNELS.SYSTEM,
  pattern: "invoke",
  description: "Switch to system theme",
  handler: handleThemeSystem,
};

// =============================================================================
// Handler Group
// =============================================================================

/**
 * Array of all theme channel configurations
 * Used internally for type-safe channel access
 */
const themeChannels = [
  themeCurrentChannel,
  themeToggleChannel,
  themeDarkChannel,
  themeLightChannel,
  themeSystemChannel,
] as const;

/**
 * Theme handler group for registration with IPCFactory
 *
 * This group contains all theme-related IPC handlers that manage
 * the application's theme mode (dark, light, system).
 *
 * @example
 * ```typescript
 * import { themeHandlerGroup } from "./handlers/theme.handler";
 * import { ipcFactory } from "../ipc-factory";
 *
 * ipcFactory.registerGroup(themeHandlerGroup);
 * ipcFactory.initialize();
 * ```
 */
export const themeHandlerGroup: IPCHandlerGroup = {
  id: "theme",
  name: "Theme Handlers",
  description: "Handlers for theme mode operations (dark, light, system)",
  // Cast to the expected type since we know the channels are correctly typed
  channels: themeChannels as unknown as IPCHandlerGroup["channels"],
  // Theme handlers don't require the main window
  dependencies: {
    requiresMainWindow: false,
  },
};

// =============================================================================
// Context Configuration
// =============================================================================

/**
 * Theme context API configuration for renderer process
 *
 * This configuration defines the API exposed to the renderer process
 * via contextBridge.exposeInMainWorld as window.themeMode
 *
 * @example
 * ```typescript
 * import { themeContextConfig } from "./handlers/theme.handler";
 * import { contextFactory } from "../context-factory";
 *
 * contextFactory.registerContext(themeContextConfig);
 * contextFactory.exposeAll();
 *
 * // In renderer:
 * const currentTheme = await window.themeMode.current();
 * await window.themeMode.toggle();
 * ```
 */
export const themeContextConfig: ContextAPIConfig = {
  exposedName: "themeMode",
  description: "Theme mode API for controlling application theme",
  methods: [
    {
      name: "current",
      channel: THEME_CHANNELS.CURRENT,
      pattern: "invoke",
      description: "Get the current theme mode",
    },
    {
      name: "toggle",
      channel: THEME_CHANNELS.TOGGLE,
      pattern: "invoke",
      description: "Toggle between dark and light themes",
    },
    {
      name: "dark",
      channel: THEME_CHANNELS.DARK,
      pattern: "invoke",
      description: "Switch to dark mode",
    },
    {
      name: "light",
      channel: THEME_CHANNELS.LIGHT,
      pattern: "invoke",
      description: "Switch to light mode",
    },
    {
      name: "system",
      channel: THEME_CHANNELS.SYSTEM,
      pattern: "invoke",
      description: "Switch to system theme",
    },
  ],
};

// =============================================================================
// Type Definitions for Renderer
// =============================================================================

/**
 * Type definition for the themeMode API exposed to renderer
 *
 * This interface can be used in renderer code for type safety:
 *
 * @example
 * ```typescript
 * declare global {
 *   interface Window {
 *     themeMode: ThemeModeAPI;
 *   }
 * }
 * ```
 */
export interface ThemeModeAPI {
  /** Get the current theme mode */
  current: () => Promise<ThemeMode>;
  /** Toggle between dark and light themes */
  toggle: () => Promise<boolean>;
  /** Switch to dark mode */
  dark: () => Promise<void>;
  /** Switch to light mode */
  light: () => Promise<void>;
  /** Switch to system theme, returns whether system is using dark mode */
  system: () => Promise<boolean>;
}

// =============================================================================
// Legacy Compatibility
// =============================================================================

/**
 * Legacy function to add theme event listeners
 *
 * This function provides backward compatibility with the existing
 * addThemeEventListeners() function. It simply registers the theme
 * handler group with the provided factory.
 *
 * @deprecated Use themeHandlerGroup with IPCFactory instead
 *
 * @example
 * ```typescript
 * // Old way (deprecated):
 * import { addThemeEventListeners } from "./theme-listeners";
 * addThemeEventListeners();
 *
 * // New way:
 * import { themeHandlerGroup } from "./handlers/theme.handler";
 * import { ipcFactory } from "../ipc-factory";
 * ipcFactory.registerGroup(themeHandlerGroup);
 * ipcFactory.initialize();
 * ```
 */
export async function registerThemeHandlers(): Promise<void> {
  // This is a convenience function for standalone registration
  // In the unified factory pattern, use themeHandlerGroup directly
  const { ipcFactory } = await import("../ipc-factory");
  ipcFactory.registerGroup(themeHandlerGroup);
}
