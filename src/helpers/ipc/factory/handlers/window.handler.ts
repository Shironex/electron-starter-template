/**
 * Window Handler
 *
 * IPC handlers for window operations migrated to the factory pattern.
 * This module provides handlers for controlling the main browser window
 * including minimize, maximize, and close operations.
 *
 * Channels:
 * - window:minimize - Minimize the window
 * - window:maximize - Toggle maximize/restore state
 * - window:close - Close the window
 *
 * @example
 * ```typescript
 * import { windowHandlerGroup, windowContextConfig } from "./handlers/window.handler";
 *
 * // Register with factory
 * ipcFactory.registerGroup(windowHandlerGroup);
 *
 * // Initialize with main window dependency
 * ipcFactory.initialize({ mainWindow });
 *
 * // Register context for renderer
 * contextFactory.registerContext(windowContextConfig);
 * ```
 */

import { debugLog } from "../../../debug-mode";
import type {
  IPCHandlerGroup,
  IPCInvokeChannelConfig,
  IPCHandlerContext,
  ContextAPIConfig,
} from "../ipc-types";

// =============================================================================
// Channel Constants
// =============================================================================

/**
 * Window channel names
 * These are kept consistent with the existing channel names for backward compatibility
 */
export const WINDOW_CHANNELS = {
  /** Minimize the window */
  MINIMIZE: "window:minimize",
  /** Toggle maximize/restore state */
  MAXIMIZE: "window:maximize",
  /** Close the window */
  CLOSE: "window:close",
} as const;

// =============================================================================
// Handler Implementations
// =============================================================================

/**
 * Handler for minimizing the window
 * Minimizes the main browser window to the taskbar/dock
 */
const handleWindowMinimize: IPCInvokeChannelConfig<void, void>["handler"] = (
  _event,
  _request,
  context: IPCHandlerContext
) => {
  const { mainWindow } = context;

  if (!mainWindow) {
    debugLog.warn("WIN_MINIMIZE called but mainWindow is not available");
    return;
  }

  debugLog.ipc("IPC: WIN_MINIMIZE called - Minimizing window");
  mainWindow.minimize();
};

/**
 * Handler for toggling maximize state
 * If the window is maximized, restores it; otherwise maximizes it
 */
const handleWindowMaximize: IPCInvokeChannelConfig<void, void>["handler"] = (
  _event,
  _request,
  context: IPCHandlerContext
) => {
  const { mainWindow } = context;

  if (!mainWindow) {
    debugLog.warn("WIN_MAXIMIZE called but mainWindow is not available");
    return;
  }

  if (mainWindow.isMaximized()) {
    debugLog.ipc("IPC: WIN_MAXIMIZE called - Unmaximizing window");
    mainWindow.unmaximize();
  } else {
    debugLog.ipc("IPC: WIN_MAXIMIZE called - Maximizing window");
    mainWindow.maximize();
  }
};

/**
 * Handler for closing the window
 * Closes the main browser window
 */
const handleWindowClose: IPCInvokeChannelConfig<void, void>["handler"] = (
  _event,
  _request,
  context: IPCHandlerContext
) => {
  const { mainWindow } = context;

  if (!mainWindow) {
    debugLog.warn("WIN_CLOSE called but mainWindow is not available");
    return;
  }

  debugLog.ipc("IPC: WIN_CLOSE called - Closing window");
  mainWindow.close();
};

// =============================================================================
// Channel Configurations
// =============================================================================

/**
 * Window minimize channel configuration
 */
const windowMinimizeChannel: IPCInvokeChannelConfig<void, void> = {
  channel: WINDOW_CHANNELS.MINIMIZE,
  pattern: "invoke",
  description: "Minimize the window to the taskbar/dock",
  handler: handleWindowMinimize,
};

/**
 * Window maximize channel configuration
 */
const windowMaximizeChannel: IPCInvokeChannelConfig<void, void> = {
  channel: WINDOW_CHANNELS.MAXIMIZE,
  pattern: "invoke",
  description: "Toggle maximize/restore state of the window",
  handler: handleWindowMaximize,
};

/**
 * Window close channel configuration
 */
const windowCloseChannel: IPCInvokeChannelConfig<void, void> = {
  channel: WINDOW_CHANNELS.CLOSE,
  pattern: "invoke",
  description: "Close the window",
  handler: handleWindowClose,
};

// =============================================================================
// Handler Group
// =============================================================================

/**
 * Array of all window channel configurations
 * Used internally for type-safe channel access
 */
const windowChannels = [
  windowMinimizeChannel,
  windowMaximizeChannel,
  windowCloseChannel,
] as const;

/**
 * Window handler group for registration with IPCFactory
 *
 * This group contains all window-related IPC handlers that manage
 * the main browser window (minimize, maximize, close).
 *
 * IMPORTANT: This handler group requires the mainWindow dependency.
 * Make sure to provide it when initializing the factory:
 * ```typescript
 * ipcFactory.initialize({ mainWindow });
 * ```
 *
 * @example
 * ```typescript
 * import { windowHandlerGroup } from "./handlers/window.handler";
 * import { ipcFactory } from "../ipc-factory";
 *
 * ipcFactory.registerGroup(windowHandlerGroup);
 * ipcFactory.initialize({ mainWindow });
 * ```
 */
export const windowHandlerGroup: IPCHandlerGroup = {
  id: "window",
  name: "Window Handlers",
  description: "Handlers for window operations (minimize, maximize, close)",
  // Cast to the expected type since we know the channels are correctly typed
  channels: windowChannels as unknown as IPCHandlerGroup["channels"],
  // Window handlers require the main window for operations
  dependencies: {
    requiresMainWindow: true,
  },
};

// =============================================================================
// Context Configuration
// =============================================================================

/**
 * Window context API configuration for renderer process
 *
 * This configuration defines the API exposed to the renderer process
 * via contextBridge.exposeInMainWorld as window.electronWindow
 *
 * @example
 * ```typescript
 * import { windowContextConfig } from "./handlers/window.handler";
 * import { contextFactory } from "../context-factory";
 *
 * contextFactory.registerContext(windowContextConfig);
 * contextFactory.exposeAll();
 *
 * // In renderer:
 * await window.electronWindow.minimize();
 * await window.electronWindow.maximize();
 * await window.electronWindow.close();
 * ```
 */
export const windowContextConfig: ContextAPIConfig = {
  exposedName: "electronWindow",
  description: "Window API for controlling the main browser window",
  methods: [
    {
      name: "minimize",
      channel: WINDOW_CHANNELS.MINIMIZE,
      pattern: "invoke",
      description: "Minimize the window to the taskbar/dock",
    },
    {
      name: "maximize",
      channel: WINDOW_CHANNELS.MAXIMIZE,
      pattern: "invoke",
      description: "Toggle maximize/restore state",
    },
    {
      name: "close",
      channel: WINDOW_CHANNELS.CLOSE,
      pattern: "invoke",
      description: "Close the window",
    },
  ],
};

// =============================================================================
// Type Definitions for Renderer
// =============================================================================

/**
 * Type definition for the electronWindow API exposed to renderer
 *
 * This interface can be used in renderer code for type safety:
 *
 * @example
 * ```typescript
 * declare global {
 *   interface Window {
 *     electronWindow: ElectronWindowAPI;
 *   }
 * }
 * ```
 */
export interface ElectronWindowAPI {
  /** Minimize the window to the taskbar/dock */
  minimize: () => Promise<void>;
  /** Toggle maximize/restore state of the window */
  maximize: () => Promise<void>;
  /** Close the window */
  close: () => Promise<void>;
}

// =============================================================================
// Legacy Compatibility
// =============================================================================

/**
 * Legacy function to add window event listeners
 *
 * This function provides backward compatibility with the existing
 * addWindowEventListeners() function. It registers the window
 * handler group with the factory using the provided main window.
 *
 * @deprecated Use windowHandlerGroup with IPCFactory instead
 *
 * @param mainWindow - The main BrowserWindow instance
 *
 * @example
 * ```typescript
 * // Old way (deprecated):
 * import { addWindowEventListeners } from "./window-listeners";
 * addWindowEventListeners(mainWindow);
 *
 * // New way:
 * import { windowHandlerGroup } from "./handlers/window.handler";
 * import { ipcFactory } from "../ipc-factory";
 * ipcFactory.registerGroup(windowHandlerGroup);
 * ipcFactory.initialize({ mainWindow });
 * ```
 */
export async function registerWindowHandlers(): Promise<void> {
  // This is a convenience function for standalone registration
  // In the unified factory pattern, use windowHandlerGroup directly
  // Note: This requires the factory to be initialized with mainWindow
  const { ipcFactory } = await import("../ipc-factory");
  ipcFactory.registerGroup(windowHandlerGroup);
}
