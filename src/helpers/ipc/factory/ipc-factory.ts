/**
 * IPC Factory
 *
 * A unified factory class for IPC channel registration, dependency injection,
 * and validation. This factory provides a centralized way to manage IPC
 * communication between main and renderer processes.
 *
 * Features:
 * - Channel registration with duplicate detection
 * - Dependency injection for handlers (BrowserWindow, custom deps)
 * - Support for all communication patterns (invoke, send, event)
 * - Validation with detailed error messages
 * - Debug logging integration
 *
 * @example
 * ```typescript
 * const factory = new IPCFactory({ debug: true });
 *
 * factory.registerGroup({
 *   id: "theme",
 *   name: "Theme Handlers",
 *   channels: [
 *     {
 *       channel: "theme:toggle",
 *       pattern: "invoke",
 *       handler: (event, request, context) => {
 *         // Handle theme toggle
 *       }
 *     }
 *   ]
 * });
 *
 * factory.initialize({ mainWindow });
 * ```
 */

import { BrowserWindow, ipcMain } from "electron";
import { debugLog } from "../../debug-mode";
import type {
  IPCHandlerGroup,
  IPCHandlerContext,
  IPCFactoryInitOptions,
  IPCChannelConfig,
  IPCInvokeChannelConfig,
  IPCSendChannelConfig,
  IPCEventChannelConfig,
  ChannelValidationResult,
} from "./ipc-types";
import { DuplicateChannelError, MissingDependencyError } from "./ipc-types";

// =============================================================================
// Factory Configuration
// =============================================================================

/**
 * Configuration options for the IPC factory
 */
export interface IPCFactoryOptions {
  /** Enable debug logging for IPC operations */
  debug?: boolean;
}

// =============================================================================
// Channel Registry Entry
// =============================================================================

/**
 * Internal registry entry for tracking registered channels
 */
interface ChannelRegistryEntry {
  /** The channel configuration */
  config: IPCChannelConfig<unknown, unknown>;
  /** The handler group this channel belongs to */
  groupId: string;
  /** Whether the channel has been initialized */
  initialized: boolean;
}

// =============================================================================
// IPC Factory Class
// =============================================================================

/**
 * Factory class for unified IPC channel management
 *
 * This class provides a centralized way to:
 * - Register IPC channels with handlers
 * - Inject dependencies into handlers
 * - Validate channel configurations
 * - Initialize all channels with a single call
 */
export class IPCFactory {
  /** Factory configuration options */
  private readonly options: Required<IPCFactoryOptions>;

  /** Registry of all registered channels */
  private readonly channelRegistry: Map<string, ChannelRegistryEntry> =
    new Map();

  /** Registry of handler groups */
  private readonly groupRegistry: Map<string, IPCHandlerGroup> = new Map();

  /** Handler context for dependency injection */
  private handlerContext: IPCHandlerContext | null = null;

  /** Whether the factory has been initialized */
  private initialized = false;

  /** List of registered event channels (for cleanup) */
  private readonly eventChannels: Set<string> = new Set();

  /**
   * Create a new IPC factory instance
   *
   * @param options - Factory configuration options
   */
  constructor(options: IPCFactoryOptions = {}) {
    this.options = {
      debug: options.debug ?? false,
    };

    this.log("IPC Factory created");
  }

  // ===========================================================================
  // Public API - Registration
  // ===========================================================================

  /**
   * Register a handler group with the factory
   *
   * @param group - The handler group configuration
   * @throws {DuplicateChannelError} If a channel is already registered
   *
   * @example
   * ```typescript
   * factory.registerGroup({
   *   id: "theme",
   *   name: "Theme Handlers",
   *   channels: [
   *     { channel: "theme:toggle", pattern: "invoke", handler: handleToggle }
   *   ]
   * });
   * ```
   */
  registerGroup(group: IPCHandlerGroup): void {
    this.log(`Registering handler group: ${group.id}`);

    // Check for duplicate group
    if (this.groupRegistry.has(group.id)) {
      this.warn(
        `Handler group "${group.id}" is already registered, it will be replaced`
      );
    }

    // Validate and register each channel
    for (const channelConfig of group.channels) {
      this.registerChannel(channelConfig, group.id);
    }

    // Store the group
    this.groupRegistry.set(group.id, group);

    this.log(
      `Handler group "${group.id}" registered with ${group.channels.length} channels`
    );
  }

  /**
   * Register a single channel with the factory
   *
   * @param config - The channel configuration
   * @param groupId - The ID of the group this channel belongs to
   * @throws {DuplicateChannelError} If the channel is already registered
   */
  registerChannel(
    config: IPCChannelConfig<unknown, unknown>,
    groupId: string
  ): void {
    const existingEntry = this.channelRegistry.get(config.channel);

    if (existingEntry) {
      throw new DuplicateChannelError(
        config.channel,
        existingEntry.groupId,
        groupId
      );
    }

    this.channelRegistry.set(config.channel, {
      config,
      groupId,
      initialized: false,
    });

    // Track event channels for later use
    if (config.pattern === "event") {
      this.eventChannels.add(config.channel);
    }

    this.log(`Registered channel: ${config.channel} (${config.pattern})`);
  }

  // ===========================================================================
  // Public API - Initialization
  // ===========================================================================

  /**
   * Initialize the factory and register all IPC handlers
   *
   * This method should be called once after all handler groups have been
   * registered. It sets up the handler context and registers all channel
   * handlers with ipcMain.
   *
   * @param options - Initialization options including dependencies
   * @throws {MissingDependencyError} If a required dependency is not provided
   *
   * @example
   * ```typescript
   * factory.initialize({
   *   mainWindow: browserWindow,
   *   customDependencies: { db: databaseConnection }
   * });
   * ```
   */
  initialize(options: IPCFactoryInitOptions = {}): void {
    if (this.initialized) {
      this.warn("Factory is already initialized, skipping re-initialization");
      return;
    }

    this.log("Initializing IPC Factory...");

    // Create handler context with dependencies
    this.handlerContext = this.createHandlerContext(options);

    // Validate dependencies for all groups
    this.validateDependencies(options);

    // Initialize all registered channels
    for (const [channel, entry] of this.channelRegistry) {
      if (!entry.initialized) {
        this.initializeChannel(channel, entry);
      }
    }

    this.initialized = true;
    this.log(
      `IPC Factory initialized with ${this.channelRegistry.size} channels`
    );
  }

  /**
   * Update the main window reference after initialization
   *
   * This is useful when the main window is recreated (e.g., on macOS
   * when the dock icon is clicked after all windows are closed).
   *
   * @param mainWindow - The new main window instance
   */
  updateMainWindow(mainWindow: BrowserWindow): void {
    if (!this.handlerContext) {
      this.warn("Cannot update main window: factory not initialized");
      return;
    }

    this.handlerContext.mainWindow = mainWindow;
    this.log("Main window reference updated");
  }

  // ===========================================================================
  // Public API - Validation
  // ===========================================================================

  /**
   * Validate all registered channels and return validation results
   *
   * @returns Validation result with errors and warnings
   */
  validate(): ChannelValidationResult {
    const errors: string[] = [];
    const warnings: string[] = [];

    // Check for empty registry
    if (this.channelRegistry.size === 0) {
      warnings.push("No channels registered");
    }

    // Validate each channel
    for (const [channel, entry] of this.channelRegistry) {
      const channelErrors = this.validateChannelConfig(channel, entry.config);
      errors.push(...channelErrors);
    }

    // Check for orphan event channels (events without send/invoke counterparts)
    for (const eventChannel of this.eventChannels) {
      const baseName = eventChannel.replace(/:event$/, "");
      const hasInvoke = this.channelRegistry.has(baseName);
      const hasInvokeAlt = this.channelRegistry.has(`${baseName}:invoke`);

      if (!hasInvoke && !hasInvokeAlt) {
        warnings.push(
          `Event channel "${eventChannel}" has no corresponding invoke channel`
        );
      }
    }

    return {
      valid: errors.length === 0,
      errors,
      warnings,
    };
  }

  /**
   * Check if a channel is registered
   *
   * @param channel - The channel name to check
   * @returns True if the channel is registered
   */
  hasChannel(channel: string): boolean {
    return this.channelRegistry.has(channel);
  }

  /**
   * Get all registered channel names
   *
   * @returns Array of registered channel names
   */
  getChannels(): string[] {
    return Array.from(this.channelRegistry.keys());
  }

  /**
   * Get all registered handler group IDs
   *
   * @returns Array of registered group IDs
   */
  getGroups(): string[] {
    return Array.from(this.groupRegistry.keys());
  }

  /**
   * Get all event channel names (for context exposure)
   *
   * @returns Array of event channel names
   */
  getEventChannels(): string[] {
    return Array.from(this.eventChannels);
  }

  /**
   * Check if the factory has been initialized
   *
   * @returns True if initialize() has been called
   */
  isInitialized(): boolean {
    return this.initialized;
  }

  // ===========================================================================
  // Public API - Cleanup
  // ===========================================================================

  /**
   * Remove all registered handlers and reset the factory
   *
   * This should be called during application cleanup or when
   * needing to re-register handlers (e.g., for testing).
   */
  dispose(): void {
    this.log("Disposing IPC Factory...");

    // Remove all handlers from ipcMain
    for (const channel of this.channelRegistry.keys()) {
      ipcMain.removeHandler(channel);
      ipcMain.removeAllListeners(channel);
    }

    // Clear registries
    this.channelRegistry.clear();
    this.groupRegistry.clear();
    this.eventChannels.clear();

    // Reset state
    this.handlerContext = null;
    this.initialized = false;

    this.log("IPC Factory disposed");
  }

  // ===========================================================================
  // Private Methods - Channel Initialization
  // ===========================================================================

  /**
   * Initialize a single channel with its handler
   */
  private initializeChannel(channel: string, entry: ChannelRegistryEntry): void {
    const { config, groupId } = entry;

    switch (config.pattern) {
      case "invoke":
        this.initializeInvokeChannel(
          channel,
          config as IPCInvokeChannelConfig<unknown, unknown>
        );
        break;

      case "send":
        this.initializeSendChannel(
          channel,
          config as IPCSendChannelConfig<unknown>
        );
        break;

      case "event":
        // Event channels don't need main process handlers
        // They are triggered by calling sendEvent()
        this.log(`Event channel "${channel}" ready for emission`);
        break;

      default:
        this.warn(
          `Unknown pattern for channel "${channel}" in group "${groupId}"`
        );
    }

    entry.initialized = true;
  }

  /**
   * Initialize an invoke pattern channel
   */
  private initializeInvokeChannel(
    channel: string,
    config: IPCInvokeChannelConfig<unknown, unknown>
  ): void {
    if (!this.handlerContext) {
      throw new Error("Handler context not initialized");
    }

    const context = this.handlerContext;

    ipcMain.handle(channel, async (event, request) => {
      this.log(`Invoke: ${channel}`);

      try {
        const result = await config.handler(event, request, context);
        return result;
      } catch (error) {
        this.error(`Error in handler for "${channel}":`, error);
        throw error;
      }
    });

    this.log(`Invoke handler registered: ${channel}`);
  }

  /**
   * Initialize a send pattern channel
   */
  private initializeSendChannel(
    channel: string,
    config: IPCSendChannelConfig<unknown>
  ): void {
    if (!this.handlerContext) {
      throw new Error("Handler context not initialized");
    }

    const context = this.handlerContext;

    ipcMain.on(channel, (event, request) => {
      this.log(`Send: ${channel}`);

      try {
        config.handler(event, request, context);
      } catch (error) {
        this.error(`Error in handler for "${channel}":`, error);
        // Don't rethrow for send pattern - it's fire-and-forget
      }
    });

    this.log(`Send handler registered: ${channel}`);
  }

  // ===========================================================================
  // Private Methods - Context and Dependencies
  // ===========================================================================

  /**
   * Create the handler context with injected dependencies
   */
  private createHandlerContext(
    options: IPCFactoryInitOptions
  ): IPCHandlerContext {
    return {
      mainWindow: options.mainWindow,
      getAllWindows: () => BrowserWindow.getAllWindows(),
    };
  }

  /**
   * Validate that all required dependencies are provided
   */
  private validateDependencies(options: IPCFactoryInitOptions): void {
    for (const [groupId, group] of this.groupRegistry) {
      const deps = group.dependencies;

      if (deps?.requiresMainWindow && !options.mainWindow) {
        throw new MissingDependencyError("mainWindow", groupId);
      }

      // Validate custom dependencies
      if (deps?.custom) {
        for (const depKey of Object.keys(deps.custom)) {
          if (
            deps.custom[depKey] === true &&
            !options.customDependencies?.[depKey]
          ) {
            throw new MissingDependencyError(depKey, groupId);
          }
        }
      }
    }
  }

  // ===========================================================================
  // Private Methods - Validation
  // ===========================================================================

  /**
   * Validate a single channel configuration
   */
  private validateChannelConfig(
    channel: string,
    config: IPCChannelConfig<unknown, unknown>
  ): string[] {
    const errors: string[] = [];

    // Check channel name format
    // Allow alphanumeric characters and hyphens in channel names
    // Examples: "theme:toggle", "theme-mode:current", "updater:check-for-updates"
    if (!channel || typeof channel !== "string") {
      errors.push("Channel name must be a non-empty string");
    } else if (!/^[a-z][a-z0-9-]*(?::[a-z][a-z0-9-]*)+$/i.test(channel)) {
      errors.push(
        `Channel "${channel}" should follow the format "namespace:action" (e.g., "theme:toggle", "theme-mode:current")`
      );
    }

    // Check pattern
    if (!["invoke", "send", "event"].includes(config.pattern)) {
      errors.push(
        `Invalid pattern "${config.pattern}" for channel "${channel}"`
      );
    }

    // Check handler for non-event patterns
    if (config.pattern !== "event") {
      const handlerConfig = config as
        | IPCInvokeChannelConfig<unknown, unknown>
        | IPCSendChannelConfig<unknown>;
      if (typeof handlerConfig.handler !== "function") {
        errors.push(`Channel "${channel}" requires a handler function`);
      }
    }

    return errors;
  }

  // ===========================================================================
  // Private Methods - Logging
  // ===========================================================================

  /**
   * Log a debug message if debug mode is enabled
   */
  private log(message: string): void {
    if (this.options.debug) {
      debugLog.ipc(`[IPCFactory] ${message}`);
    }
  }

  /**
   * Log a warning message
   */
  private warn(message: string): void {
    if (this.options.debug) {
      debugLog.warn(`[IPCFactory] ${message}`);
    }
  }

  /**
   * Log an error message
   */
  private error(message: string, error?: unknown): void {
    debugLog.error(`[IPCFactory] ${message}`, error);
  }
}

// =============================================================================
// Factory Instance (Singleton)
// =============================================================================

/**
 * Default IPC factory instance
 *
 * This singleton instance can be used throughout the application
 * for consistent IPC management. For testing or special cases,
 * create a new IPCFactory instance directly.
 *
 * @example
 * ```typescript
 * import { ipcFactory } from "./ipc-factory";
 *
 * ipcFactory.registerGroup(myHandlerGroup);
 * ipcFactory.initialize({ mainWindow });
 * ```
 */
export const ipcFactory = new IPCFactory({
  debug: process.env.NODE_ENV === "development",
});

// =============================================================================
// Helper Functions
// =============================================================================

/**
 * Create a new IPC factory instance with custom options
 *
 * @param options - Factory configuration options
 * @returns A new IPCFactory instance
 *
 * @example
 * ```typescript
 * const testFactory = createIPCFactory({ debug: true });
 * ```
 */
export function createIPCFactory(options?: IPCFactoryOptions): IPCFactory {
  return new IPCFactory(options);
}

/**
 * Type guard to check if a config is an invoke channel config
 */
export function isInvokeConfig(
  config: IPCChannelConfig<unknown, unknown>
): config is IPCInvokeChannelConfig<unknown, unknown> {
  return config.pattern === "invoke";
}

/**
 * Type guard to check if a config is a send channel config
 */
export function isSendConfig(
  config: IPCChannelConfig<unknown, unknown>
): config is IPCSendChannelConfig<unknown> {
  return config.pattern === "send";
}

/**
 * Type guard to check if a config is an event channel config
 */
export function isEventConfig(
  config: IPCChannelConfig<unknown, unknown>
): config is IPCEventChannelConfig<unknown> {
  return config.pattern === "event";
}
