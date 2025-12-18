/**
 * Preload-Safe IPC Factory Exports
 *
 * This module provides preload-safe exports for the IPC factory pattern.
 * It ONLY exports code that is safe to import from the preload script,
 * avoiding any main-process-only modules like ipcMain, BrowserWindow, etc.
 *
 * IMPORTANT: Do NOT import from './index.ts' in preload scripts - it contains
 * main process code. Use this module instead.
 *
 * @example
 * ```typescript
 * // In preload.ts
 * import { exposeAllContexts } from "./helpers/ipc/factory/preload";
 *
 * exposeAllContexts();
 * ```
 *
 * @module ipc/factory/preload
 */

import { contextBridge, ipcRenderer } from "electron";

// =============================================================================
// Channel Constants (preload-safe - just strings)
// =============================================================================

/**
 * Theme mode channel names
 */
export const THEME_CHANNELS = {
  CURRENT: "theme-mode:current",
  TOGGLE: "theme-mode:toggle",
  DARK: "theme-mode:dark",
  LIGHT: "theme-mode:light",
  SYSTEM: "theme-mode:system",
} as const;

/**
 * Window control channel names
 */
export const WINDOW_CHANNELS = {
  MINIMIZE: "window:minimize",
  MAXIMIZE: "window:maximize",
  CLOSE: "window:close",
} as const;

/**
 * Debug logging channel names
 */
export const DEBUG_CHANNELS = {
  LOG: "debug:log",
} as const;

/**
 * Updater channel names
 */
export const UPDATER_CHANNELS = {
  // Commands (renderer -> main)
  START_DOWNLOAD: "updater:start-download",
  INSTALL_NOW: "updater:install-now",
  CHECK_FOR_UPDATES: "updater:check-for-updates",
  // DEV-only commands
  SIMULATE_UPDATE: "updater:simulate-update",
  SIMULATE_DOWNLOAD: "updater:simulate-download",
  // Events (main -> renderer)
  CHECKING_FOR_UPDATE: "updater:checking-for-update",
  UPDATE_AVAILABLE: "updater:update-available",
  UPDATE_NOT_AVAILABLE: "updater:update-not-available",
  DOWNLOAD_PROGRESS: "updater:download-progress",
  UPDATE_DOWNLOADED: "updater:update-downloaded",
  UPDATE_ERROR: "updater:update-error",
} as const;

/**
 * All channel constants organized by domain
 */
export const CHANNELS = {
  theme: THEME_CHANNELS,
  window: WINDOW_CHANNELS,
  debug: DEBUG_CHANNELS,
  updater: UPDATER_CHANNELS,
} as const;

// =============================================================================
// Type Definitions (preload-safe)
// =============================================================================

/**
 * Debug log level types
 */
export type DebugLogLevel =
  | "info"
  | "success"
  | "warn"
  | "error"
  | "debug"
  | "route"
  | "ipc"
  | "updater"
  | "perf"
  | "network"
  | "state"
  | "lifecycle";

/**
 * Update information from auto-updater
 */
export interface UpdateInfo {
  version: string;
  releaseNotes: string | null;
  releaseDate: string;
}

/**
 * Download progress information
 */
export interface DownloadProgress {
  bytesPerSecond: number;
  percent: number;
  transferred: number;
  total: number;
}

/**
 * Update not available information
 */
export interface UpdateNotAvailableInfo {
  version: string;
}

// =============================================================================
// API Type Definitions
// =============================================================================

/**
 * Theme mode API exposed to renderer
 */
export interface ThemeModeAPI {
  current: () => Promise<"system" | "light" | "dark">;
  toggle: () => Promise<boolean>;
  dark: () => Promise<void>;
  light: () => Promise<void>;
  system: () => Promise<void>;
}

/**
 * Electron window API exposed to renderer
 */
export interface ElectronWindowAPI {
  minimize: () => Promise<void>;
  maximize: () => Promise<void>;
  close: () => Promise<void>;
}

/**
 * Debug logging API exposed to renderer
 */
export interface DebugAPI {
  log: (level: DebugLogLevel, message: string, ...args: unknown[]) => void;
  info: (message: string, ...args: unknown[]) => void;
  success: (message: string, ...args: unknown[]) => void;
  warn: (message: string, ...args: unknown[]) => void;
  error: (message: string, ...args: unknown[]) => void;
  debug: (message: string, ...args: unknown[]) => void;
  route: (message: string, ...args: unknown[]) => void;
  ipc: (message: string, ...args: unknown[]) => void;
  updater: (message: string, ...args: unknown[]) => void;
  perf: (message: string, ...args: unknown[]) => void;
  network: (message: string, ...args: unknown[]) => void;
  state: (message: string, ...args: unknown[]) => void;
  lifecycle: (message: string, ...args: unknown[]) => void;
}

/**
 * Auto-updater API exposed to renderer
 */
export interface UpdaterAPI {
  // Commands
  startDownload: () => void;
  installNow: () => void;
  checkForUpdates: () => void;
  // DEV-only commands
  _testShowUpdate: () => void;
  _testSimulateDownload: () => void;
  // Event listeners
  onCheckingForUpdate: (callback: () => void) => () => void;
  onUpdateAvailable: (callback: (info: UpdateInfo) => void) => () => void;
  onUpdateNotAvailable: (callback: (info: UpdateNotAvailableInfo) => void) => () => void;
  onDownloadProgress: (callback: (progress: DownloadProgress) => void) => () => void;
  onUpdateDownloaded: (callback: (info: UpdateInfo) => void) => () => void;
  onUpdateError: (callback: (error: string) => void) => () => void;
}

// =============================================================================
// Context Exposure Functions
// =============================================================================

/**
 * Expose theme mode context API to the renderer process
 */
export function exposeThemeContext(): void {
  contextBridge.exposeInMainWorld("themeMode", {
    current: () => ipcRenderer.invoke(THEME_CHANNELS.CURRENT),
    toggle: () => ipcRenderer.invoke(THEME_CHANNELS.TOGGLE),
    dark: () => ipcRenderer.invoke(THEME_CHANNELS.DARK),
    light: () => ipcRenderer.invoke(THEME_CHANNELS.LIGHT),
    system: () => ipcRenderer.invoke(THEME_CHANNELS.SYSTEM),
  } as ThemeModeAPI);
}

/**
 * Expose window control context API to the renderer process
 */
export function exposeWindowContext(): void {
  contextBridge.exposeInMainWorld("electronWindow", {
    minimize: () => ipcRenderer.invoke(WINDOW_CHANNELS.MINIMIZE),
    maximize: () => ipcRenderer.invoke(WINDOW_CHANNELS.MAXIMIZE),
    close: () => ipcRenderer.invoke(WINDOW_CHANNELS.CLOSE),
  } as ElectronWindowAPI);
}

/**
 * Expose debug logging context API to the renderer process
 */
export function exposeDebugContext(): void {
  const sendLog = (level: DebugLogLevel, message: string, args: unknown[]) => {
    ipcRenderer.send(DEBUG_CHANNELS.LOG, { level, message, args });
  };

  contextBridge.exposeInMainWorld("debugAPI", {
    log: (level: DebugLogLevel, message: string, ...args: unknown[]) => {
      sendLog(level, message, args);
    },
    info: (message: string, ...args: unknown[]) => sendLog("info", message, args),
    success: (message: string, ...args: unknown[]) => sendLog("success", message, args),
    warn: (message: string, ...args: unknown[]) => sendLog("warn", message, args),
    error: (message: string, ...args: unknown[]) => sendLog("error", message, args),
    debug: (message: string, ...args: unknown[]) => sendLog("debug", message, args),
    route: (message: string, ...args: unknown[]) => sendLog("route", message, args),
    ipc: (message: string, ...args: unknown[]) => sendLog("ipc", message, args),
    updater: (message: string, ...args: unknown[]) => sendLog("updater", message, args),
    perf: (message: string, ...args: unknown[]) => sendLog("perf", message, args),
    network: (message: string, ...args: unknown[]) => sendLog("network", message, args),
    state: (message: string, ...args: unknown[]) => sendLog("state", message, args),
    lifecycle: (message: string, ...args: unknown[]) => sendLog("lifecycle", message, args),
  } as DebugAPI);
}

/**
 * Expose updater context API to the renderer process
 */
export function exposeUpdaterContext(): void {
  contextBridge.exposeInMainWorld("updaterAPI", {
    // Commands
    startDownload: () => {
      ipcRenderer.send(UPDATER_CHANNELS.START_DOWNLOAD);
    },
    installNow: () => {
      ipcRenderer.send(UPDATER_CHANNELS.INSTALL_NOW);
    },
    checkForUpdates: () => {
      ipcRenderer.send(UPDATER_CHANNELS.CHECK_FOR_UPDATES);
    },

    // DEV ONLY: Test methods for simulating updates
    _testShowUpdate: () => {
      ipcRenderer.send(UPDATER_CHANNELS.SIMULATE_UPDATE);
    },
    _testSimulateDownload: () => {
      ipcRenderer.send(UPDATER_CHANNELS.SIMULATE_DOWNLOAD);
    },

    // Event listeners
    onCheckingForUpdate: (callback: () => void) => {
      const listener = () => callback();
      ipcRenderer.on(UPDATER_CHANNELS.CHECKING_FOR_UPDATE, listener);
      return () => ipcRenderer.removeListener(UPDATER_CHANNELS.CHECKING_FOR_UPDATE, listener);
    },
    onUpdateAvailable: (callback: (info: UpdateInfo) => void) => {
      const listener = (_event: Electron.IpcRendererEvent, info: UpdateInfo) => callback(info);
      ipcRenderer.on(UPDATER_CHANNELS.UPDATE_AVAILABLE, listener);
      return () => ipcRenderer.removeListener(UPDATER_CHANNELS.UPDATE_AVAILABLE, listener);
    },
    onUpdateNotAvailable: (callback: (info: UpdateNotAvailableInfo) => void) => {
      const listener = (_event: Electron.IpcRendererEvent, info: UpdateNotAvailableInfo) => callback(info);
      ipcRenderer.on(UPDATER_CHANNELS.UPDATE_NOT_AVAILABLE, listener);
      return () => ipcRenderer.removeListener(UPDATER_CHANNELS.UPDATE_NOT_AVAILABLE, listener);
    },
    onDownloadProgress: (callback: (progress: DownloadProgress) => void) => {
      const listener = (_event: Electron.IpcRendererEvent, progress: DownloadProgress) => callback(progress);
      ipcRenderer.on(UPDATER_CHANNELS.DOWNLOAD_PROGRESS, listener);
      return () => ipcRenderer.removeListener(UPDATER_CHANNELS.DOWNLOAD_PROGRESS, listener);
    },
    onUpdateDownloaded: (callback: (info: UpdateInfo) => void) => {
      const listener = (_event: Electron.IpcRendererEvent, info: UpdateInfo) => callback(info);
      ipcRenderer.on(UPDATER_CHANNELS.UPDATE_DOWNLOADED, listener);
      return () => ipcRenderer.removeListener(UPDATER_CHANNELS.UPDATE_DOWNLOADED, listener);
    },
    onUpdateError: (callback: (error: string) => void) => {
      const listener = (_event: Electron.IpcRendererEvent, error: string) => callback(error);
      ipcRenderer.on(UPDATER_CHANNELS.UPDATE_ERROR, listener);
      return () => ipcRenderer.removeListener(UPDATER_CHANNELS.UPDATE_ERROR, listener);
    },
  } as UpdaterAPI);
}

// =============================================================================
// Unified Exposure Function
// =============================================================================

/**
 * Options for context exposure
 */
export interface ExposeContextsOptions {
  /**
   * Skip exposing specific contexts by name
   * @example ["debugAPI"] to skip debug context
   */
  skipContexts?: ("themeMode" | "electronWindow" | "debugAPI" | "updaterAPI")[];
}

/**
 * Expose all context APIs to the renderer process
 *
 * This is the primary entry point for preload script context exposure.
 * It exposes all IPC context APIs via contextBridge.exposeInMainWorld.
 *
 * Exposed APIs:
 * - window.themeMode - Theme mode control (current, toggle, dark, light, system)
 * - window.electronWindow - Window controls (minimize, maximize, close)
 * - window.debugAPI - Debug logging (log, info, warn, error, etc.)
 * - window.updaterAPI - Auto-updater (startDownload, installNow, events)
 *
 * @param options - Optional configuration options
 *
 * @example
 * ```typescript
 * // In preload.ts
 * import { exposeAllContexts } from "./helpers/ipc/factory/preload";
 *
 * exposeAllContexts();
 * ```
 *
 * @example
 * ```typescript
 * // Skip specific contexts
 * exposeAllContexts({
 *   skipContexts: ["debugAPI"], // Don't expose debug API
 * });
 * ```
 */
export function exposeAllContexts(options: ExposeContextsOptions = {}): void {
  const { skipContexts = [] } = options;

  console.log("[IPC Factory] Exposing context APIs...");

  if (!skipContexts.includes("electronWindow")) {
    exposeWindowContext();
    console.log("[IPC Factory] Exposed: electronWindow");
  }

  if (!skipContexts.includes("themeMode")) {
    exposeThemeContext();
    console.log("[IPC Factory] Exposed: themeMode");
  }

  if (!skipContexts.includes("debugAPI")) {
    exposeDebugContext();
    console.log("[IPC Factory] Exposed: debugAPI");
  }

  if (!skipContexts.includes("updaterAPI")) {
    exposeUpdaterContext();
    console.log("[IPC Factory] Exposed: updaterAPI");
  }

  console.log("[IPC Factory] All context APIs exposed");
}

// =============================================================================
// Window Type Augmentation
// =============================================================================

/**
 * Window interface augmentation for TypeScript support in renderer
 */
declare global {
  interface Window {
    /** Theme mode control API */
    themeMode: ThemeModeAPI;
    /** Electron window control API */
    electronWindow: ElectronWindowAPI;
    /** Debug logging API */
    debugAPI: DebugAPI;
    /** Auto-updater API */
    updaterAPI: UpdaterAPI;
  }
}
