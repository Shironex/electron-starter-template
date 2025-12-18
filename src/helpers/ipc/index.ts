/**
 * IPC Module - Barrel Export
 *
 * This is the main entry point for all IPC-related functionality.
 * It consolidates exports from the new factory pattern and provides
 * backward compatibility with the legacy file structure.
 *
 * ## Migration Guide
 *
 * The IPC infrastructure has been migrated to a unified factory pattern.
 * The new approach provides:
 * - Centralized channel registration
 * - Type-safe handler configuration
 * - Reduced boilerplate for adding new channels
 * - Better documentation and validation
 *
 * ### Old Structure (Deprecated)
 *
 * ```
 * src/helpers/ipc/
 * ├── listeners-register.ts    -> Use factory/index.ts registerAllHandlers()
 * ├── context-exposer.ts       -> Use factory/index.ts exposeAllContexts()
 * ├── theme/
 * │   ├── theme-channels.ts    -> Use factory/handlers/theme.handler.ts THEME_CHANNELS
 * │   ├── theme-listeners.ts   -> Use factory/handlers/theme.handler.ts themeHandlerGroup
 * │   └── theme-context.ts     -> Use factory/handlers/theme.handler.ts themeContextConfig
 * ├── window/
 * │   ├── window-channels.ts   -> Use factory/handlers/window.handler.ts WINDOW_CHANNELS
 * │   ├── window-listeners.ts  -> Use factory/handlers/window.handler.ts windowHandlerGroup
 * │   └── window-context.ts    -> Use factory/handlers/window.handler.ts windowContextConfig
 * ├── debug/
 * │   ├── debug-channels.ts    -> Use factory/handlers/debug.handler.ts DEBUG_CHANNELS
 * │   ├── debug-listeners.ts   -> Use factory/handlers/debug.handler.ts debugHandlerGroup
 * │   └── debug-context.ts     -> Use factory/handlers/debug.handler.ts debugContextConfig
 * └── updater/
 *     ├── updater-channels.ts  -> Use factory/handlers/updater.handler.ts UPDATER_CHANNELS
 *     ├── updater-listeners.ts -> Use factory/handlers/updater.handler.ts updaterHandlerGroup
 *     └── updater-context.ts   -> Use factory/handlers/updater.handler.ts updaterContextConfig
 * ```
 *
 * ### New Structure
 *
 * ```
 * src/helpers/ipc/
 * ├── index.ts                 <- You are here (barrel export)
 * └── factory/
 *     ├── index.ts             <- Main entry point (registerAllHandlers, exposeAllContexts)
 *     ├── ipc-types.ts         <- Type definitions
 *     ├── ipc-factory.ts       <- Main process factory
 *     ├── context-factory.ts   <- Renderer context factory
 *     └── handlers/
 *         ├── theme.handler.ts
 *         ├── window.handler.ts
 *         ├── debug.handler.ts
 *         └── updater.handler.ts
 * ```
 *
 * ### Quick Migration Examples
 *
 * ```typescript
 * // Main process (main.ts)
 * // Old:
 * import registerListeners from "./helpers/ipc/listeners-register";
 * registerListeners(mainWindow);
 *
 * // New:
 * import { registerAllHandlers } from "./helpers/ipc";
 * registerAllHandlers({ mainWindow });
 *
 * // Preload (preload.ts)
 * // Old:
 * import exposeContexts from "./helpers/ipc/context-exposer";
 * exposeContexts();
 *
 * // New:
 * import { exposeAllContexts } from "./helpers/ipc";
 * exposeAllContexts();
 * ```
 *
 * @module ipc
 */

// =============================================================================
// Primary Exports from Factory
// =============================================================================

// Main entry point functions
export {
  // Main process initialization
  registerAllHandlers,
  // Renderer process initialization
  exposeAllContexts,
  // Factory singletons
  ipcFactory,
  contextFactory,
  // Factory classes (for advanced usage)
  IPCFactory,
  ContextFactory,
  // Factory creators (for testing)
  createIPCFactory,
  createContextFactory,
  // Aggregated collections
  allHandlerGroups,
  allContextConfigs,
  CHANNELS,
  // Legacy compatibility functions (deprecated)
  registerListeners,
  exposeContexts,
} from "./factory";

// =============================================================================
// Type Exports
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
  // Shared types
  ThemeMode,
  DebugLogLevel,
  // API types for renderer
  ThemeModeAPI,
  ElectronWindowAPI,
  DebugAPI,
  UpdaterAPI,
  UpdateInfo,
  DownloadProgress,
  UpdateNotAvailableInfo,
  // Options types
  RegisterHandlersOptions,
  ExposeContextsOptions,
} from "./factory";

// =============================================================================
// Handler Group Exports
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
} from "./factory";

// =============================================================================
// Legacy Channel Constants (Deprecated)
// =============================================================================

/**
 * @deprecated Use THEME_CHANNELS.CURRENT from factory instead
 * @example
 * ```typescript
 * // Old:
 * import { THEME_MODE_CURRENT_CHANNEL } from "./helpers/ipc";
 *
 * // New:
 * import { THEME_CHANNELS } from "./helpers/ipc";
 * const channel = THEME_CHANNELS.CURRENT;
 * ```
 */
export const THEME_MODE_CURRENT_CHANNEL = "theme-mode:current";

/**
 * @deprecated Use THEME_CHANNELS.TOGGLE from factory instead
 */
export const THEME_MODE_TOGGLE_CHANNEL = "theme-mode:toggle";

/**
 * @deprecated Use THEME_CHANNELS.DARK from factory instead
 */
export const THEME_MODE_DARK_CHANNEL = "theme-mode:dark";

/**
 * @deprecated Use THEME_CHANNELS.LIGHT from factory instead
 */
export const THEME_MODE_LIGHT_CHANNEL = "theme-mode:light";

/**
 * @deprecated Use THEME_CHANNELS.SYSTEM from factory instead
 */
export const THEME_MODE_SYSTEM_CHANNEL = "theme-mode:system";

/**
 * @deprecated Use WINDOW_CHANNELS.MINIMIZE from factory instead
 * @example
 * ```typescript
 * // Old:
 * import { WIN_MINIMIZE_CHANNEL } from "./helpers/ipc";
 *
 * // New:
 * import { WINDOW_CHANNELS } from "./helpers/ipc";
 * const channel = WINDOW_CHANNELS.MINIMIZE;
 * ```
 */
export const WIN_MINIMIZE_CHANNEL = "window:minimize";

/**
 * @deprecated Use WINDOW_CHANNELS.MAXIMIZE from factory instead
 */
export const WIN_MAXIMIZE_CHANNEL = "window:maximize";

/**
 * @deprecated Use WINDOW_CHANNELS.CLOSE from factory instead
 */
export const WIN_CLOSE_CHANNEL = "window:close";

// =============================================================================
// Re-export from ipc-schema (existing type-safe utilities)
// =============================================================================

export {
  typedInvoke,
  typedSend,
  typedInvokeWithTimeout,
  cancellableInvoke,
} from "./ipc-schema";

export type {
  IPCSchema,
  IPCChannel,
  IPCRequest,
  IPCResponse,
} from "./ipc-schema";

// =============================================================================
// Legacy Re-exports (Deprecated - for backward compatibility)
// =============================================================================

/**
 * Re-export legacy theme channel constants
 * @deprecated Import from "./helpers/ipc" or use THEME_CHANNELS from factory
 */
export * from "./theme/theme-channels";

/**
 * Re-export legacy window channel constants
 * @deprecated Import from "./helpers/ipc" or use WINDOW_CHANNELS from factory
 */
export * from "./window/window-channels";

// Note: We don't re-export the listener/context functions from old files
// to encourage migration to the factory pattern. The old files still exist
// and can be imported directly if needed, but should show deprecation warnings.

// =============================================================================
// Default Export (for drop-in replacement)
// =============================================================================

import {
  registerListeners,
  registerAllHandlers,
  exposeContexts,
  exposeAllContexts,
  ipcFactory,
  contextFactory,
  allHandlerGroups,
  allContextConfigs,
  CHANNELS,
} from "./factory";

/**
 * Default export providing all main IPC functions
 *
 * This allows for easy drop-in replacement of existing imports:
 *
 * @example
 * ```typescript
 * import ipc from "./helpers/ipc";
 *
 * // Main process
 * ipc.registerAllHandlers({ mainWindow });
 *
 * // Preload
 * ipc.exposeAllContexts();
 *
 * // Access channels
 * ipc.CHANNELS.theme.CURRENT;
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
