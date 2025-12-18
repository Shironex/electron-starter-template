/**
 * Unified IPC Factory Entry Point
 *
 * This module serves as the unified initialization entry point for IPC communication,
 * replacing the legacy `listeners-register.ts` and `context-exposer.ts` files.
 *
 * It provides:
 * - Centralized registration of all IPC handlers for the main process
 * - Centralized exposure of all context APIs for the renderer process
 * - Re-exports of all handler groups and context configurations
 * - Type definitions for Window augmentation
 *
 * ## Main Process Usage (main.ts)
 *
 * ```typescript
 * import { registerAllHandlers } from "./helpers/ipc/factory";
 *
 * function createWindow() {
 *   const mainWindow = new BrowserWindow({ ... });
 *   registerAllHandlers(mainWindow);
 * }
 * ```
 *
 * ## Renderer Process Usage (preload.ts)
 *
 * ```typescript
 * import { exposeAllContexts } from "./helpers/ipc/factory";
 *
 * exposeAllContexts();
 * ```
 *
 * ## Custom Registration
 *
 * For selective registration or custom configurations:
 *
 * ```typescript
 * import {
 *   ipcFactory,
 *   contextFactory,
 *   themeHandlerGroup,
 *   windowHandlerGroup,
 *   themeContextConfig,
 *   windowContextConfig,
 * } from "./helpers/ipc/factory";
 *
 * // Main process - register only specific handlers
 * ipcFactory.registerGroup(themeHandlerGroup);
 * ipcFactory.registerGroup(windowHandlerGroup);
 * ipcFactory.initialize({ mainWindow });
 *
 * // Preload - expose only specific contexts
 * contextFactory.registerContext(themeContextConfig);
 * contextFactory.registerContext(windowContextConfig);
 * contextFactory.exposeAll();
 * ```
 *
 * @module ipc/factory
 */

import type { BrowserWindow } from "electron";
import { autoUpdater } from "electron-updater";
import { debugLog } from "../../debug-mode";

// =============================================================================
// Factory Imports
// =============================================================================

import { IPCFactory, ipcFactory, createIPCFactory } from "./ipc-factory";
import { ContextFactory, contextFactory, createContextFactory } from "./context-factory";

// =============================================================================
// Handler Group Imports
// =============================================================================

import {
  themeHandlerGroup,
  themeContextConfig,
  THEME_CHANNELS,
  type ThemeModeAPI,
} from "./handlers/theme.handler";

import {
  windowHandlerGroup,
  windowContextConfig,
  WINDOW_CHANNELS,
  type ElectronWindowAPI,
} from "./handlers/window.handler";

import {
  debugHandlerGroup,
  debugContextConfig,
  DEBUG_CHANNELS,
  createDebugContextAPI,
  type DebugAPI,
} from "./handlers/debug.handler";

import {
  updaterHandlerGroup,
  updaterContextConfig,
  UPDATER_CHANNELS,
  sendUpdaterEvent,
  type UpdaterAPI,
  type UpdateInfo,
  type DownloadProgress,
  type UpdateNotAvailableInfo,
} from "./handlers/updater.handler";

// =============================================================================
// Type Re-exports
// =============================================================================

export type {
  // Handler types
  IPCHandlerGroup,
  IPCHandlerContext,
  IPCChannelConfig,
  IPCInvokeChannelConfig,
  IPCSendChannelConfig,
  IPCEventChannelConfig,
  IPCFactoryInitOptions,
  ChannelValidationResult,
  // Context types
  ContextAPIConfig,
  ContextMethodConfig,
  UnsubscribeFunction,
  // Communication patterns
  IPCCommunicationPattern,
  // Error types
  DuplicateChannelError,
  MissingDependencyError,
  // Theme types
  ThemeMode,
  DebugLogLevel,
} from "./ipc-types";

// =============================================================================
// Factory Re-exports
// =============================================================================

export {
  // Main process factory
  IPCFactory,
  ipcFactory,
  createIPCFactory,
  // Renderer context factory
  ContextFactory,
  contextFactory,
  createContextFactory,
};

// =============================================================================
// Handler Group Re-exports
// =============================================================================

export {
  // Theme
  themeHandlerGroup,
  themeContextConfig,
  THEME_CHANNELS,
  // Window
  windowHandlerGroup,
  windowContextConfig,
  WINDOW_CHANNELS,
  // Debug
  debugHandlerGroup,
  debugContextConfig,
  DEBUG_CHANNELS,
  createDebugContextAPI,
  // Updater
  updaterHandlerGroup,
  updaterContextConfig,
  UPDATER_CHANNELS,
  sendUpdaterEvent,
};

// =============================================================================
// API Type Re-exports
// =============================================================================

export type {
  ThemeModeAPI,
  ElectronWindowAPI,
  DebugAPI,
  UpdaterAPI,
  UpdateInfo,
  DownloadProgress,
  UpdateNotAvailableInfo,
};

// =============================================================================
// Aggregated Collections
// =============================================================================

/**
 * All handler groups that should be registered with the IPC factory
 *
 * This array contains all the built-in handler groups in registration order.
 * Window handlers are first since they may be needed by others.
 */
export const allHandlerGroups = [
  windowHandlerGroup,
  themeHandlerGroup,
  debugHandlerGroup,
  updaterHandlerGroup,
] as const;

/**
 * All context configurations that should be exposed via contextBridge
 *
 * This array contains all the built-in context configurations in the
 * order they will be exposed.
 */
export const allContextConfigs = [
  windowContextConfig,
  themeContextConfig,
  debugContextConfig,
  updaterContextConfig,
] as const;

/**
 * All channel constants aggregated by domain
 *
 * Useful for referencing channel names across the application.
 */
export const CHANNELS = {
  theme: THEME_CHANNELS,
  window: WINDOW_CHANNELS,
  debug: DEBUG_CHANNELS,
  updater: UPDATER_CHANNELS,
} as const;

// =============================================================================
// Main Process Initialization
// =============================================================================

/**
 * Options for main process initialization
 */
export interface RegisterHandlersOptions {
  /**
   * The main BrowserWindow instance
   * Required for window handlers to function
   */
  mainWindow: BrowserWindow;

  /**
   * Enable debug logging for IPC operations
   * @default process.env.NODE_ENV === "development"
   */
  debug?: boolean;

  /**
   * Custom dependencies to inject into handlers
   */
  customDependencies?: Record<string, unknown>;

  /**
   * Skip registering specific handler groups by ID
   * @example ["updater"] to skip updater handlers
   */
  skipGroups?: string[];

  /**
   * Setup auto-updater event forwarding to renderer
   * Set to false if you're using initializeAutoUpdater() from auto-updater.ts
   * which already sets up event forwarding.
   * @default false
   */
  setupUpdaterEvents?: boolean;
}

/**
 * Register all IPC handlers for the main process
 *
 * This is the primary entry point for main process IPC initialization.
 * It replaces the legacy `registerListeners()` function from `listeners-register.ts`.
 *
 * Features:
 * - Registers all handler groups with the IPC factory
 * - Initializes the factory with the main window
 * - Sets up auto-updater event forwarding
 * - Provides validation and debug logging
 *
 * @param options - Configuration options including the main window
 *
 * @example
 * ```typescript
 * // In main.ts
 * import { registerAllHandlers } from "./helpers/ipc/factory";
 *
 * function createWindow() {
 *   const mainWindow = new BrowserWindow({ ... });
 *
 *   // Register all IPC handlers
 *   registerAllHandlers({ mainWindow });
 *
 *   // ... rest of window setup
 * }
 * ```
 *
 * @example
 * ```typescript
 * // Skip specific handler groups
 * registerAllHandlers({
 *   mainWindow,
 *   skipGroups: ["debug"], // Don't register debug handlers
 * });
 * ```
 */
export function registerAllHandlers(options: RegisterHandlersOptions): void {
  const {
    mainWindow,
    debug,
    customDependencies,
    skipGroups = [],
    setupUpdaterEvents = false,
  } = options;

  debugLog.ipc("Registering all IPC handlers via factory...");

  // Use existing singleton or create with debug setting
  const factory = ipcFactory;

  // Register all handler groups
  for (const group of allHandlerGroups) {
    if (skipGroups.includes(group.id)) {
      debugLog.ipc(`Skipping handler group: ${group.id}`);
      continue;
    }

    try {
      factory.registerGroup(group);
      debugLog.ipc(`Registered handler group: ${group.id}`);
    } catch (error) {
      debugLog.error(`Failed to register handler group "${group.id}":`, error);
      throw error;
    }
  }

  // Initialize the factory with dependencies
  factory.initialize({
    mainWindow,
    customDependencies,
  });

  // Set up auto-updater event forwarding to renderer (optional)
  // Skip if using initializeAutoUpdater() which sets up its own events
  if (setupUpdaterEvents) {
    setupAutoUpdaterEventForwarding();
  }

  // Validate registration
  const validation = factory.validate();
  if (!validation.valid) {
    debugLog.error("IPC factory validation errors:", validation.errors);
  }
  if (validation.warnings.length > 0) {
    debugLog.warn("IPC factory validation warnings:", validation.warnings);
  }

  debugLog.success(
    `IPC handlers registered: ${factory.getChannels().length} channels in ${factory.getGroups().length} groups`
  );
}

/**
 * Set up auto-updater event forwarding to renderer windows
 *
 * This connects electron-updater events to the IPC event channels
 * so renderer windows can receive update notifications.
 *
 * Note: This is optional and disabled by default since
 * initializeAutoUpdater() from auto-updater.ts already sets up
 * event forwarding. Only enable this if you're not using that module.
 */
function setupAutoUpdaterEventForwarding(): void {
  debugLog.ipc("Setting up auto-updater event forwarding...");

  autoUpdater.on("checking-for-update", () => {
    debugLog.updater("Checking for updates...");
    sendUpdaterEvent(UPDATER_CHANNELS.CHECKING_FOR_UPDATE);
  });

  autoUpdater.on("update-available", (info) => {
    debugLog.updater(`Update available: ${info.version}`);
    sendUpdaterEvent(UPDATER_CHANNELS.UPDATE_AVAILABLE, {
      version: info.version,
      releaseNotes: info.releaseNotes,
      releaseDate: info.releaseDate,
    } as UpdateInfo);
  });

  autoUpdater.on("update-not-available", (info) => {
    debugLog.updater(`No update available (current: ${info.version})`);
    sendUpdaterEvent(UPDATER_CHANNELS.UPDATE_NOT_AVAILABLE, {
      version: info.version,
    } as UpdateNotAvailableInfo);
  });

  autoUpdater.on("download-progress", (progress) => {
    debugLog.updater(`Download progress: ${progress.percent.toFixed(1)}%`);
    sendUpdaterEvent(UPDATER_CHANNELS.DOWNLOAD_PROGRESS, {
      bytesPerSecond: progress.bytesPerSecond,
      percent: progress.percent,
      transferred: progress.transferred,
      total: progress.total,
    } as DownloadProgress);
  });

  autoUpdater.on("update-downloaded", (info) => {
    debugLog.updater(`Update downloaded: ${info.version}`);
    sendUpdaterEvent(UPDATER_CHANNELS.UPDATE_DOWNLOADED, {
      version: info.version,
      releaseNotes: info.releaseNotes,
      releaseDate: info.releaseDate,
    } as UpdateInfo);
  });

  autoUpdater.on("error", (error) => {
    debugLog.error("Auto-updater error:", error);
    sendUpdaterEvent(UPDATER_CHANNELS.UPDATE_ERROR, error.message);
  });

  debugLog.ipc("Auto-updater event forwarding configured");
}

// =============================================================================
// Renderer Process Initialization
// =============================================================================

/**
 * Options for renderer context exposure
 */
export interface ExposeContextsOptions {
  /**
   * Enable debug logging for context operations
   * @default process.env.NODE_ENV === "development"
   */
  debug?: boolean;

  /**
   * Skip exposing specific contexts by name
   * @example ["debugAPI"] to skip debug context
   */
  skipContexts?: string[];

  /**
   * Use custom debug API implementation
   * If false, uses the standard factory-generated API
   * If true, uses createDebugContextAPI for full functionality
   * @default true
   */
  useCustomDebugAPI?: boolean;
}

/**
 * Expose all context APIs for the renderer process
 *
 * This is the primary entry point for preload script context exposure.
 * It replaces the legacy `exposeContexts()` function from `context-exposer.ts`.
 *
 * Features:
 * - Registers all context configurations with the context factory
 * - Exposes them via contextBridge.exposeInMainWorld
 * - Handles special cases like custom debug API
 * - Provides validation and debug logging
 *
 * @param options - Optional configuration options
 *
 * @example
 * ```typescript
 * // In preload.ts
 * import { exposeAllContexts } from "./helpers/ipc/factory";
 *
 * exposeAllContexts();
 *
 * // This exposes:
 * // - window.electronWindow (minimize, maximize, close)
 * // - window.themeMode (current, toggle, dark, light, system)
 * // - window.debugAPI (log, info, warn, error, etc.)
 * // - window.updaterAPI (startDownload, installNow, events, etc.)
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
  const { skipContexts = [], useCustomDebugAPI = true } = options;

  console.log("[IPC Factory] Exposing all context APIs...");

  // Use existing singleton
  const factory = contextFactory;

  // Register all context configs
  for (const config of allContextConfigs) {
    if (skipContexts.includes(config.exposedName)) {
      console.log(`[IPC Factory] Skipping context: ${config.exposedName}`);
      continue;
    }

    // Handle debug API specially if custom implementation is desired
    if (config.exposedName === "debugAPI" && useCustomDebugAPI) {
      // Debug API is handled separately below
      continue;
    }

    try {
      factory.registerContext(config);
      console.log(`[IPC Factory] Registered context: ${config.exposedName}`);
    } catch (error) {
      console.error(
        `[IPC Factory] Failed to register context "${config.exposedName}":`,
        error
      );
      throw error;
    }
  }

  // Expose all registered contexts
  factory.exposeAll();

  // Handle custom debug API if not skipped
  if (!skipContexts.includes("debugAPI") && useCustomDebugAPI) {
    exposeCustomDebugAPI();
  }

  console.log(
    `[IPC Factory] Context APIs exposed: ${factory.getContextNames().length} contexts`
  );
}

/**
 * Expose the custom debug API with all convenience methods
 *
 * The debug API requires special handling because it provides
 * convenience methods (info, warn, error, etc.) that all use
 * the same underlying IPC channel with different log levels.
 */
function exposeCustomDebugAPI(): void {
  // Dynamic import to avoid issues in non-preload contexts
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  const { contextBridge, ipcRenderer } = require("electron");

  const debugAPI = createDebugContextAPI((channel, data) => {
    ipcRenderer.send(channel, data);
  });

  contextBridge.exposeInMainWorld("debugAPI", debugAPI);
  console.log("[IPC Factory] Custom debug API exposed");
}

// =============================================================================
// Legacy Compatibility
// =============================================================================

/**
 * Legacy function signature for backward compatibility
 *
 * This function maintains API compatibility with the old `registerListeners()`
 * function while using the new factory pattern internally.
 *
 * @deprecated Use `registerAllHandlers({ mainWindow })` instead
 *
 * @param mainWindow - The main BrowserWindow instance
 *
 * @example
 * ```typescript
 * // Old way (deprecated):
 * import registerListeners from "./helpers/ipc/listeners-register";
 * registerListeners(mainWindow);
 *
 * // New way:
 * import { registerAllHandlers } from "./helpers/ipc/factory";
 * registerAllHandlers({ mainWindow });
 * ```
 */
export function registerListeners(mainWindow: BrowserWindow): void {
  console.warn(
    "[DEPRECATED] registerListeners() is deprecated. Use registerAllHandlers({ mainWindow }) instead."
  );
  registerAllHandlers({ mainWindow });
}

/**
 * Legacy function signature for backward compatibility
 *
 * This function maintains API compatibility with the old `exposeContexts()`
 * function while using the new factory pattern internally.
 *
 * @deprecated Use `exposeAllContexts()` instead
 *
 * @example
 * ```typescript
 * // Old way (deprecated):
 * import exposeContexts from "./helpers/ipc/context-exposer";
 * exposeContexts();
 *
 * // New way:
 * import { exposeAllContexts } from "./helpers/ipc/factory";
 * exposeAllContexts();
 * ```
 */
export function exposeContexts(): void {
  console.warn(
    "[DEPRECATED] exposeContexts() is deprecated. Use exposeAllContexts() instead."
  );
  exposeAllContexts();
}

// =============================================================================
// Default Export for Drop-in Replacement
// =============================================================================

/**
 * Default export providing both registration functions
 *
 * This allows for drop-in replacement of the old modules:
 *
 * ```typescript
 * // Old:
 * import registerListeners from "./helpers/ipc/listeners-register";
 *
 * // New (drop-in replacement):
 * import { registerListeners } from "./helpers/ipc/factory";
 * // or
 * import ipcFactory from "./helpers/ipc/factory";
 * ipcFactory.registerListeners(mainWindow);
 * ```
 */
export default {
  // Main process functions
  registerListeners,
  registerAllHandlers,

  // Renderer process functions
  exposeContexts,
  exposeAllContexts,

  // Factories
  ipcFactory,
  contextFactory,

  // Handler groups
  allHandlerGroups,
  allContextConfigs,

  // Channel constants
  CHANNELS,
};

// =============================================================================
// Window Type Augmentation
// =============================================================================

/**
 * Window interface augmentation for TypeScript support in renderer
 *
 * Add this to your renderer types file or use directly:
 *
 * ```typescript
 * declare global {
 *   interface Window {
 *     themeMode: ThemeModeAPI;
 *     electronWindow: ElectronWindowAPI;
 *     debugAPI: DebugAPI;
 *     updaterAPI: UpdaterAPI;
 *   }
 * }
 * ```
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
