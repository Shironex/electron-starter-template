/**
 * Updater Handler
 *
 * IPC handlers for auto-updater operations migrated to the factory pattern.
 * This module provides handlers for checking, downloading, and installing updates
 * using electron-updater. It includes both production functionality and
 * development-only simulation methods for testing the update UI.
 *
 * Channels (Renderer -> Main):
 * - updater:start-download - Start downloading an available update
 * - updater:install-now - Install a downloaded update and restart
 * - updater:check-for-updates - Manually check for updates
 * - updater:simulate-update - [DEV] Simulate update available event
 * - updater:simulate-download - [DEV] Simulate download progress
 *
 * Events (Main -> Renderer):
 * - updater:checking-for-update - Emitted when checking for updates starts
 * - updater:update-available - Emitted when an update is available
 * - updater:update-not-available - Emitted when no update is available
 * - updater:download-progress - Emitted during update download with progress info
 * - updater:update-downloaded - Emitted when update has been downloaded
 * - updater:update-error - Emitted when an error occurs
 *
 * @example
 * ```typescript
 * import { updaterHandlerGroup, updaterContextConfig } from "./handlers/updater.handler";
 *
 * // Register with factory
 * ipcFactory.registerGroup(updaterHandlerGroup);
 *
 * // Register context for renderer
 * contextFactory.registerContext(updaterContextConfig);
 * ```
 */

import { BrowserWindow } from "electron";
import { autoUpdater } from "electron-updater";
import { debugLog } from "../../../debug-mode";
import type {
  IPCHandlerGroup,
  IPCSendChannelConfig,
  IPCEventChannelConfig,
  ContextAPIConfig,
  UnsubscribeFunction,
} from "../ipc-types";

// =============================================================================
// Channel Constants
// =============================================================================

/**
 * Updater channel names
 * These are kept consistent with the existing channel names for backward compatibility
 */
export const UPDATER_CHANNELS = {
  // Renderer -> Main commands (send pattern)
  /** Start downloading an available update */
  START_DOWNLOAD: "updater:start-download",
  /** Install a downloaded update and restart the app */
  INSTALL_NOW: "updater:install-now",
  /** Manually trigger a check for updates */
  CHECK_FOR_UPDATES: "updater:check-for-updates",

  // DEV ONLY: Simulation channels for testing
  /** [DEV] Simulate an update being available */
  SIMULATE_UPDATE: "updater:simulate-update",
  /** [DEV] Simulate download progress */
  SIMULATE_DOWNLOAD: "updater:simulate-download",

  // Main -> Renderer events (event pattern)
  /** Emitted when checking for updates starts */
  CHECKING_FOR_UPDATE: "updater:checking-for-update",
  /** Emitted when an update is available */
  UPDATE_AVAILABLE: "updater:update-available",
  /** Emitted when no update is available */
  UPDATE_NOT_AVAILABLE: "updater:update-not-available",
  /** Emitted during update download with progress info */
  DOWNLOAD_PROGRESS: "updater:download-progress",
  /** Emitted when update has been downloaded */
  UPDATE_DOWNLOADED: "updater:update-downloaded",
  /** Emitted when an error occurs */
  UPDATE_ERROR: "updater:update-error",
} as const;

// =============================================================================
// Types
// =============================================================================

/**
 * Information about an available or downloaded update
 */
export interface UpdateInfo {
  /** Version number of the update */
  version: string;
  /** Release notes (can be markdown formatted) */
  releaseNotes: string | null;
  /** ISO date string of when the update was released */
  releaseDate: string;
}

/**
 * Progress information during update download
 */
export interface DownloadProgress {
  /** Download speed in bytes per second */
  bytesPerSecond: number;
  /** Percentage of download completed (0-100) */
  percent: number;
  /** Bytes transferred so far */
  transferred: number;
  /** Total size in bytes */
  total: number;
}

/**
 * Information when no update is available
 */
export interface UpdateNotAvailableInfo {
  /** Current version (latest available) */
  version: string;
}

// =============================================================================
// DEV ONLY: Mock Data for Testing
// =============================================================================

/**
 * Mock update info for testing the update UI in development
 * This simulates what a real update would look like
 */
const mockUpdateInfo: UpdateInfo = {
  version: "99.0.0",
  releaseNotes: `# Example App v99.0.0 - Changelog

## New Features

This is a mock update for testing the update UI.

### What's New?

**Feature 1:**
- Lorem ipsum dolor sit amet
- Consectetur adipiscing elit
- Sed do eiusmod tempor incididunt

**Feature 2:**
- Ut labore et dolore magna aliqua
- Ut enim ad minim veniam
- Quis nostrud exercitation

### Bug Fixes

- Fixed an issue with the thing
- Improved performance of the other thing
- Various stability improvements`,
  releaseDate: new Date().toISOString(),
};

// =============================================================================
// Helper Functions
// =============================================================================

/**
 * Send an updater event to all renderer windows
 * This broadcasts the event to all open windows
 *
 * @param channel - The event channel name
 * @param data - Optional payload data
 */
export function sendUpdaterEvent(channel: string, data?: unknown): void {
  const windows = BrowserWindow.getAllWindows();
  for (const win of windows) {
    if (!win.isDestroyed()) {
      win.webContents.send(channel, data);
    }
  }
}

// =============================================================================
// Handler Implementations
// =============================================================================

/**
 * Handler for starting update download
 * Triggers the download of an available update
 */
const handleStartDownload: IPCSendChannelConfig<void>["handler"] = () => {
  debugLog.updater("Download requested by user");
  autoUpdater.downloadUpdate();
};

/**
 * Handler for installing update now
 * Quits the app and installs the downloaded update
 * Uses setImmediate to ensure proper cleanup before quit
 */
const handleInstallNow: IPCSendChannelConfig<void>["handler"] = () => {
  debugLog.updater("Install now requested by user");
  setImmediate(() => autoUpdater.quitAndInstall());
};

/**
 * Handler for manually checking for updates
 * Triggers a manual update check
 */
const handleCheckForUpdates: IPCSendChannelConfig<void>["handler"] = () => {
  debugLog.updater("Manual update check requested");
  autoUpdater.checkForUpdates();
};

/**
 * DEV ONLY: Handler for simulating update available
 * Sends a fake update-available event for UI testing
 */
const handleSimulateUpdate: IPCSendChannelConfig<void>["handler"] = () => {
  debugLog.updater("[DEV] Simulating update flow");
  sendUpdaterEvent(UPDATER_CHANNELS.UPDATE_AVAILABLE, mockUpdateInfo);
  debugLog.updater("[DEV] Sent UPDATE_AVAILABLE event");
};

/**
 * DEV ONLY: Handler for simulating download progress
 * Simulates a download with progress updates for UI testing
 */
const handleSimulateDownload: IPCSendChannelConfig<void>["handler"] = () => {
  debugLog.updater("[DEV] Simulating download progress");

  let percent = 0;
  const total = 50 * 1024 * 1024; // 50 MB

  const interval = setInterval(() => {
    percent += 5;
    const transferred = (total * percent) / 100;

    sendUpdaterEvent(UPDATER_CHANNELS.DOWNLOAD_PROGRESS, {
      bytesPerSecond: 2 * 1024 * 1024, // 2 MB/s
      percent,
      transferred,
      total,
    } as DownloadProgress);

    if (percent >= 100) {
      clearInterval(interval);
      // Send download complete with same changelog
      sendUpdaterEvent(UPDATER_CHANNELS.UPDATE_DOWNLOADED, mockUpdateInfo);
      debugLog.updater("[DEV] Sent UPDATE_DOWNLOADED event");
    }
  }, 300);
};

// =============================================================================
// Channel Configurations - Commands (Renderer -> Main)
// =============================================================================

/**
 * Start download channel configuration
 * Uses send pattern (fire-and-forget) since download happens asynchronously
 */
const startDownloadChannel: IPCSendChannelConfig<void> = {
  channel: UPDATER_CHANNELS.START_DOWNLOAD,
  pattern: "send",
  description: "Start downloading an available update",
  handler: handleStartDownload,
};

/**
 * Install now channel configuration
 * Uses send pattern since the app will restart
 */
const installNowChannel: IPCSendChannelConfig<void> = {
  channel: UPDATER_CHANNELS.INSTALL_NOW,
  pattern: "send",
  description: "Install a downloaded update and restart the app",
  handler: handleInstallNow,
};

/**
 * Check for updates channel configuration
 * Uses send pattern since results come via events
 */
const checkForUpdatesChannel: IPCSendChannelConfig<void> = {
  channel: UPDATER_CHANNELS.CHECK_FOR_UPDATES,
  pattern: "send",
  description: "Manually trigger a check for updates",
  handler: handleCheckForUpdates,
};

/**
 * DEV ONLY: Simulate update channel configuration
 */
const simulateUpdateChannel: IPCSendChannelConfig<void> = {
  channel: UPDATER_CHANNELS.SIMULATE_UPDATE,
  pattern: "send",
  description: "[DEV] Simulate an update being available for UI testing",
  handler: handleSimulateUpdate,
};

/**
 * DEV ONLY: Simulate download channel configuration
 */
const simulateDownloadChannel: IPCSendChannelConfig<void> = {
  channel: UPDATER_CHANNELS.SIMULATE_DOWNLOAD,
  pattern: "send",
  description: "[DEV] Simulate download progress for UI testing",
  handler: handleSimulateDownload,
};

// =============================================================================
// Channel Configurations - Events (Main -> Renderer)
// =============================================================================

/**
 * Checking for update event channel configuration
 */
const checkingForUpdateEvent: IPCEventChannelConfig<void> = {
  channel: UPDATER_CHANNELS.CHECKING_FOR_UPDATE,
  pattern: "event",
  description: "Emitted when checking for updates starts",
};

/**
 * Update available event channel configuration
 */
const updateAvailableEvent: IPCEventChannelConfig<UpdateInfo> = {
  channel: UPDATER_CHANNELS.UPDATE_AVAILABLE,
  pattern: "event",
  description: "Emitted when an update is available",
};

/**
 * Update not available event channel configuration
 */
const updateNotAvailableEvent: IPCEventChannelConfig<UpdateNotAvailableInfo> = {
  channel: UPDATER_CHANNELS.UPDATE_NOT_AVAILABLE,
  pattern: "event",
  description: "Emitted when no update is available",
};

/**
 * Download progress event channel configuration
 */
const downloadProgressEvent: IPCEventChannelConfig<DownloadProgress> = {
  channel: UPDATER_CHANNELS.DOWNLOAD_PROGRESS,
  pattern: "event",
  description: "Emitted during update download with progress info",
};

/**
 * Update downloaded event channel configuration
 */
const updateDownloadedEvent: IPCEventChannelConfig<UpdateInfo> = {
  channel: UPDATER_CHANNELS.UPDATE_DOWNLOADED,
  pattern: "event",
  description: "Emitted when update has been downloaded",
};

/**
 * Update error event channel configuration
 */
const updateErrorEvent: IPCEventChannelConfig<string> = {
  channel: UPDATER_CHANNELS.UPDATE_ERROR,
  pattern: "event",
  description: "Emitted when an error occurs during update",
};

// =============================================================================
// Handler Group
// =============================================================================

/**
 * Array of all updater channel configurations
 * Includes both command channels (send) and event channels
 */
const updaterChannels = [
  // Commands (Renderer -> Main)
  startDownloadChannel,
  installNowChannel,
  checkForUpdatesChannel,
  simulateUpdateChannel,
  simulateDownloadChannel,
  // Events (Main -> Renderer)
  checkingForUpdateEvent,
  updateAvailableEvent,
  updateNotAvailableEvent,
  downloadProgressEvent,
  updateDownloadedEvent,
  updateErrorEvent,
] as const;

/**
 * Updater handler group for registration with IPCFactory
 *
 * This group contains all updater-related IPC handlers that manage
 * the application auto-update process including checking, downloading,
 * and installing updates.
 *
 * @example
 * ```typescript
 * import { updaterHandlerGroup } from "./handlers/updater.handler";
 * import { ipcFactory } from "../ipc-factory";
 *
 * ipcFactory.registerGroup(updaterHandlerGroup);
 * ipcFactory.initialize();
 * ```
 */
export const updaterHandlerGroup: IPCHandlerGroup = {
  id: "updater",
  name: "Updater Handlers",
  description: "Handlers for auto-update operations (check, download, install)",
  // Cast to the expected type since we know the channels are correctly typed
  channels: updaterChannels as unknown as IPCHandlerGroup["channels"],
  // Updater handlers don't require the main window directly
  // Events are broadcast to all windows
  dependencies: {
    requiresMainWindow: false,
  },
};

// =============================================================================
// Context Configuration
// =============================================================================

/**
 * Updater context API configuration for renderer process
 *
 * This configuration defines the API exposed to the renderer process
 * via contextBridge.exposeInMainWorld as window.updaterAPI
 *
 * The API includes:
 * - Commands: startDownload, installNow, checkForUpdates
 * - DEV commands: _testShowUpdate, _testSimulateDownload
 * - Event subscriptions: onCheckingForUpdate, onUpdateAvailable, etc.
 *
 * @example
 * ```typescript
 * import { updaterContextConfig } from "./handlers/updater.handler";
 * import { contextFactory } from "../context-factory";
 *
 * contextFactory.registerContext(updaterContextConfig);
 * contextFactory.exposeAll();
 *
 * // In renderer:
 * const unsubscribe = window.updaterAPI.onUpdateAvailable((info) => {
 *   console.log("Update available:", info.version);
 * });
 *
 * // Cleanup when component unmounts
 * unsubscribe();
 * ```
 */
export const updaterContextConfig: ContextAPIConfig = {
  exposedName: "updaterAPI",
  description: "Auto-updater API for checking and installing updates",
  methods: [
    // Commands
    {
      name: "startDownload",
      channel: UPDATER_CHANNELS.START_DOWNLOAD,
      pattern: "send",
      description: "Start downloading an available update",
    },
    {
      name: "installNow",
      channel: UPDATER_CHANNELS.INSTALL_NOW,
      pattern: "send",
      description: "Install a downloaded update and restart the app",
    },
    {
      name: "checkForUpdates",
      channel: UPDATER_CHANNELS.CHECK_FOR_UPDATES,
      pattern: "send",
      description: "Manually trigger a check for updates",
    },

    // DEV ONLY: Test methods
    {
      name: "_testShowUpdate",
      channel: UPDATER_CHANNELS.SIMULATE_UPDATE,
      pattern: "send",
      description: "[DEV] Simulate update available for testing",
    },
    {
      name: "_testSimulateDownload",
      channel: UPDATER_CHANNELS.SIMULATE_DOWNLOAD,
      pattern: "send",
      description: "[DEV] Simulate download progress for testing",
    },

    // Event subscriptions
    {
      name: "onCheckingForUpdate",
      channel: UPDATER_CHANNELS.CHECKING_FOR_UPDATE,
      pattern: "event",
      description: "Subscribe to checking-for-update events",
    },
    {
      name: "onUpdateAvailable",
      channel: UPDATER_CHANNELS.UPDATE_AVAILABLE,
      pattern: "event",
      description: "Subscribe to update-available events",
    },
    {
      name: "onUpdateNotAvailable",
      channel: UPDATER_CHANNELS.UPDATE_NOT_AVAILABLE,
      pattern: "event",
      description: "Subscribe to update-not-available events",
    },
    {
      name: "onDownloadProgress",
      channel: UPDATER_CHANNELS.DOWNLOAD_PROGRESS,
      pattern: "event",
      description: "Subscribe to download progress events",
    },
    {
      name: "onUpdateDownloaded",
      channel: UPDATER_CHANNELS.UPDATE_DOWNLOADED,
      pattern: "event",
      description: "Subscribe to update-downloaded events",
    },
    {
      name: "onUpdateError",
      channel: UPDATER_CHANNELS.UPDATE_ERROR,
      pattern: "event",
      description: "Subscribe to update error events",
    },
  ],
};

// =============================================================================
// Type Definitions for Renderer
// =============================================================================

/**
 * Type definition for the updaterAPI exposed to renderer
 *
 * This interface can be used in renderer code for type safety:
 *
 * @example
 * ```typescript
 * declare global {
 *   interface Window {
 *     updaterAPI: UpdaterAPI;
 *   }
 * }
 * ```
 */
export interface UpdaterAPI {
  // Commands
  /** Start downloading an available update */
  startDownload: () => void;
  /** Install a downloaded update and restart the app */
  installNow: () => void;
  /** Manually trigger a check for updates */
  checkForUpdates: () => void;

  // DEV ONLY: Test methods
  /** [DEV] Simulate update available for testing */
  _testShowUpdate: () => void;
  /** [DEV] Simulate download progress for testing */
  _testSimulateDownload: () => void;

  // Event subscriptions (return unsubscribe functions)
  /** Subscribe to checking-for-update events */
  onCheckingForUpdate: (callback: () => void) => UnsubscribeFunction;
  /** Subscribe to update-available events */
  onUpdateAvailable: (callback: (info: UpdateInfo) => void) => UnsubscribeFunction;
  /** Subscribe to update-not-available events */
  onUpdateNotAvailable: (callback: (info: UpdateNotAvailableInfo) => void) => UnsubscribeFunction;
  /** Subscribe to download progress events */
  onDownloadProgress: (callback: (progress: DownloadProgress) => void) => UnsubscribeFunction;
  /** Subscribe to update-downloaded events */
  onUpdateDownloaded: (callback: (info: UpdateInfo) => void) => UnsubscribeFunction;
  /** Subscribe to update error events */
  onUpdateError: (callback: (error: string) => void) => UnsubscribeFunction;
}

// =============================================================================
// Legacy Compatibility
// =============================================================================

/**
 * Legacy function to register updater listeners
 *
 * This function provides backward compatibility with the existing
 * registerUpdaterListeners() function. It registers the updater
 * handler group with the factory.
 *
 * @deprecated Use updaterHandlerGroup with IPCFactory instead
 *
 * @example
 * ```typescript
 * // Old way (deprecated):
 * import { registerUpdaterListeners } from "./updater-listeners";
 * registerUpdaterListeners();
 *
 * // New way:
 * import { updaterHandlerGroup } from "./handlers/updater.handler";
 * import { ipcFactory } from "../ipc-factory";
 * ipcFactory.registerGroup(updaterHandlerGroup);
 * ipcFactory.initialize();
 * ```
 */
export async function registerUpdaterHandlers(): Promise<void> {
  // This is a convenience function for standalone registration
  // In the unified factory pattern, use updaterHandlerGroup directly
  const { ipcFactory } = await import("../ipc-factory");
  ipcFactory.registerGroup(updaterHandlerGroup);
}

// =============================================================================
// Re-exports for convenience
// =============================================================================

export type { UnsubscribeFunction };
