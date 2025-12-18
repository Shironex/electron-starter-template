/**
 * Debug Handler
 *
 * IPC handlers for debug logging operations migrated to the factory pattern.
 * This module provides handlers for receiving debug log messages from the renderer
 * process and routing them to the main process logger and debug console.
 *
 * Channels:
 * - debug:log - Receive debug log messages from renderer (fire-and-forget)
 *
 * @example
 * ```typescript
 * import { debugHandlerGroup, debugContextConfig } from "./handlers/debug.handler";
 *
 * // Register with factory
 * ipcFactory.registerGroup(debugHandlerGroup);
 *
 * // Register context for renderer
 * contextFactory.registerContext(debugContextConfig);
 * ```
 */

import { BrowserWindow } from "electron";
import log from "electron-log";
import { sendToDebugConsole, isDebugEnabled } from "../../../debug-mode";
import type {
  IPCHandlerGroup,
  IPCSendChannelConfig,
  ContextAPIConfig,
  DebugLogLevel,
} from "../ipc-types";

// =============================================================================
// Channel Constants
// =============================================================================

/**
 * Debug channel names
 * These are kept consistent with the existing channel names for backward compatibility
 */
export const DEBUG_CHANNELS = {
  /** Receive log messages from renderer */
  LOG: "debug:log",
} as const;

// =============================================================================
// Types
// =============================================================================

/**
 * Payload structure for debug log messages from renderer
 */
interface DebugLogPayload {
  level: DebugLogLevel;
  message: string;
  args: unknown[];
}

// =============================================================================
// Emoji Prefixes
// =============================================================================

/**
 * Emoji prefixes for each log level
 * Used to format log messages consistently with debug-mode.ts
 */
const LEVEL_PREFIXES: Record<DebugLogLevel, string> = {
  info: "ℹ️ ",
  success: "✅",
  warn: "⚠️ ",
  error: "❌",
  debug: "🔍",
  route: "🧭 [ROUTE]",
  ipc: "📡 [IPC]",
  updater: "🔄 [UPDATER]",
  perf: "⚡ [PERF]",
  network: "🌐 [NETWORK]",
  state: "📊 [STATE]",
  lifecycle: "🔃 [LIFECYCLE]",
};

// =============================================================================
// Handler Implementations
// =============================================================================

/**
 * Handler for receiving debug log messages from renderer
 * Logs to electron-log and sends to debug console with window info
 *
 * This is a fire-and-forget handler (send pattern) that receives log
 * messages from the renderer process and routes them appropriately.
 */
const handleDebugLog: IPCSendChannelConfig<DebugLogPayload>["handler"] = (
  event,
  data
) => {
  // Skip if debug mode is not enabled
  if (!isDebugEnabled()) return;

  const { level, message, args } = data;

  // Get window ID from the sender for window identification
  const windowId = BrowserWindow.fromWebContents(event.sender)?.id;

  const prefix = LEVEL_PREFIXES[level];
  const formattedMessage = `${prefix} [RENDERER] ${message}`;

  // Log to electron-log based on level
  switch (level) {
    case "error":
      log.error(formattedMessage, ...args);
      break;
    case "warn":
      log.warn(formattedMessage, ...args);
      break;
    case "debug":
    case "ipc":
    case "perf":
    case "network":
    case "state":
      log.debug(formattedMessage, ...args);
      break;
    default:
      log.info(formattedMessage, ...args);
      break;
  }

  // Send to debug console with window info
  sendToDebugConsole(level, message, args, windowId);
};

// =============================================================================
// Channel Configurations
// =============================================================================

/**
 * Debug log channel configuration
 * Uses the send pattern (fire-and-forget) since no response is needed
 */
const debugLogChannel: IPCSendChannelConfig<DebugLogPayload> = {
  channel: DEBUG_CHANNELS.LOG,
  pattern: "send",
  description: "Receive debug log messages from renderer process",
  handler: handleDebugLog,
};

// =============================================================================
// Handler Group
// =============================================================================

/**
 * Array of all debug channel configurations
 * Used internally for type-safe channel access
 */
const debugChannels = [debugLogChannel] as const;

/**
 * Debug handler group for registration with IPCFactory
 *
 * This group contains all debug-related IPC handlers that receive
 * log messages from the renderer process and route them to the
 * main process logger and debug console.
 *
 * @example
 * ```typescript
 * import { debugHandlerGroup } from "./handlers/debug.handler";
 * import { ipcFactory } from "../ipc-factory";
 *
 * ipcFactory.registerGroup(debugHandlerGroup);
 * ipcFactory.initialize();
 * ```
 */
export const debugHandlerGroup: IPCHandlerGroup = {
  id: "debug",
  name: "Debug Handlers",
  description: "Handlers for receiving debug log messages from renderer",
  // Cast to the expected type since we know the channels are correctly typed
  channels: debugChannels as unknown as IPCHandlerGroup["channels"],
  // Debug handlers don't require the main window
  dependencies: {
    requiresMainWindow: false,
  },
};

// =============================================================================
// Context Configuration
// =============================================================================

/**
 * Debug context API configuration for renderer process
 *
 * This configuration defines the API exposed to the renderer process
 * via contextBridge.exposeInMainWorld as window.debugAPI
 *
 * Note: The debug context exposes multiple convenience methods (info, warn, error, etc.)
 * that all use the same underlying channel but with different log levels.
 * Since these methods have custom logic beyond simple IPC calls, they require
 * a custom context implementation rather than the standard factory generation.
 *
 * @example
 * ```typescript
 * import { debugContextConfig } from "./handlers/debug.handler";
 * import { contextFactory } from "../context-factory";
 *
 * contextFactory.registerContext(debugContextConfig);
 * contextFactory.exposeAll();
 *
 * // In renderer:
 * window.debugAPI.log("info", "Message", arg1, arg2);
 * window.debugAPI.info("Info message");
 * window.debugAPI.error("Error message");
 * ```
 */
export const debugContextConfig: ContextAPIConfig = {
  exposedName: "debugAPI",
  description: "Debug logging API for sending log messages to main process",
  methods: [
    {
      name: "log",
      channel: DEBUG_CHANNELS.LOG,
      pattern: "send",
      description: "Send a log message with specified level",
    },
  ],
};

// =============================================================================
// Custom Context Generator
// =============================================================================

/**
 * Creates the debug API object for renderer context
 *
 * This function generates the full debug API with all convenience methods.
 * It's used by the context factory when exposing the debugAPI to the renderer.
 *
 * @param sendFn - Function to send IPC messages (typically ipcRenderer.send)
 * @returns Debug API object with all log methods
 */
export function createDebugContextAPI(
  sendFn: (channel: string, data: DebugLogPayload) => void
): DebugAPI {
  const createLogger = (level: DebugLogLevel) => {
    return (message: string, ...args: unknown[]) => {
      sendFn(DEBUG_CHANNELS.LOG, { level, message, args });
    };
  };

  return {
    log: (level: DebugLogLevel, message: string, ...args: unknown[]) => {
      sendFn(DEBUG_CHANNELS.LOG, { level, message, args });
    },
    info: createLogger("info"),
    success: createLogger("success"),
    warn: createLogger("warn"),
    error: createLogger("error"),
    debug: createLogger("debug"),
    route: createLogger("route"),
    ipc: createLogger("ipc"),
    updater: createLogger("updater"),
    perf: createLogger("perf"),
    network: createLogger("network"),
    state: createLogger("state"),
    lifecycle: createLogger("lifecycle"),
  };
}

// =============================================================================
// Type Definitions for Renderer
// =============================================================================

/**
 * Type definition for the debugAPI exposed to renderer
 *
 * This interface can be used in renderer code for type safety:
 *
 * @example
 * ```typescript
 * declare global {
 *   interface Window {
 *     debugAPI: DebugAPI;
 *   }
 * }
 * ```
 */
export interface DebugAPI {
  /** Send a log message with specified level */
  log: (level: DebugLogLevel, message: string, ...args: unknown[]) => void;
  /** Log an info message */
  info: (message: string, ...args: unknown[]) => void;
  /** Log a success message */
  success: (message: string, ...args: unknown[]) => void;
  /** Log a warning message */
  warn: (message: string, ...args: unknown[]) => void;
  /** Log an error message */
  error: (message: string, ...args: unknown[]) => void;
  /** Log a debug message */
  debug: (message: string, ...args: unknown[]) => void;
  /** Log a route navigation message */
  route: (message: string, ...args: unknown[]) => void;
  /** Log an IPC message */
  ipc: (message: string, ...args: unknown[]) => void;
  /** Log an updater message */
  updater: (message: string, ...args: unknown[]) => void;
  /** Log a performance message */
  perf: (message: string, ...args: unknown[]) => void;
  /** Log a network message */
  network: (message: string, ...args: unknown[]) => void;
  /** Log a state change message */
  state: (message: string, ...args: unknown[]) => void;
  /** Log a lifecycle event message */
  lifecycle: (message: string, ...args: unknown[]) => void;
}

// =============================================================================
// Legacy Compatibility
// =============================================================================

/**
 * Legacy function to add debug event listeners
 *
 * This function provides backward compatibility with the existing
 * registerDebugListeners() function. It simply registers the debug
 * handler group with the provided factory.
 *
 * @deprecated Use debugHandlerGroup with IPCFactory instead
 *
 * @example
 * ```typescript
 * // Old way (deprecated):
 * import { registerDebugListeners } from "./debug-listeners";
 * registerDebugListeners(mainWindow);
 *
 * // New way:
 * import { debugHandlerGroup } from "./handlers/debug.handler";
 * import { ipcFactory } from "../ipc-factory";
 * ipcFactory.registerGroup(debugHandlerGroup);
 * ipcFactory.initialize();
 * ```
 */
export async function registerDebugHandlers(): Promise<void> {
  // This is a convenience function for standalone registration
  // In the unified factory pattern, use debugHandlerGroup directly
  const { ipcFactory } = await import("../ipc-factory");
  ipcFactory.registerGroup(debugHandlerGroup);
}
