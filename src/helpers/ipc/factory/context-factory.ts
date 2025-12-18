/**
 * Context Factory
 *
 * A factory for generating type-safe renderer context APIs that are exposed
 * via contextBridge.exposeInMainWorld. This factory provides a unified way to
 * create context APIs for IPC communication from the renderer process.
 *
 * Features:
 * - Type-safe context API generation
 * - Support for all communication patterns (invoke, send, event)
 * - Automatic cleanup functions for event subscriptions
 * - Consistent patterns across all exposed APIs
 *
 * @example
 * ```typescript
 * const factory = new ContextFactory();
 *
 * factory.registerContext({
 *   exposedName: "themeMode",
 *   methods: [
 *     { name: "toggle", channel: "theme:toggle", pattern: "invoke" },
 *     { name: "current", channel: "theme:current", pattern: "invoke" }
 *   ]
 * });
 *
 * factory.exposeAll(); // Exposes window.themeMode
 * ```
 */

import { contextBridge, ipcRenderer } from "electron";
import type {
  ContextAPIConfig,
  ContextMethodConfig,
  IPCCommunicationPattern,
  UnsubscribeFunction,
} from "./ipc-types";

// =============================================================================
// Context Method Types
// =============================================================================

/**
 * Function signature for invoke pattern methods
 * Returns a promise with the response
 */
type InvokeMethod<TRequest = void, TResponse = void> = TRequest extends void
  ? () => Promise<TResponse>
  : (request: TRequest) => Promise<TResponse>;

/**
 * Function signature for send pattern methods
 * Fire-and-forget, returns void
 */
type SendMethod<TRequest = void> = TRequest extends void
  ? () => void
  : (request: TRequest) => void;

/**
 * Function signature for event subscription methods
 * Returns an unsubscribe function for cleanup
 */
type EventListenerMethod<TPayload = void> = (
  callback: TPayload extends void ? () => void : (payload: TPayload) => void
) => UnsubscribeFunction;

/**
 * Union type for all context method types
 */
type ContextMethod =
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  | ((request?: any) => Promise<any>)
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  | ((request?: any) => void)
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  | ((callback: (payload: any) => void) => UnsubscribeFunction);

// =============================================================================
// Extended Configuration Types
// =============================================================================

/**
 * Extended method configuration with type information
 */
export interface TypedContextMethodConfig<
  TRequest = void,
  TResponse = void,
> extends ContextMethodConfig {
  /** Phantom type for request - used for type inference */
  _requestType?: TRequest;
  /** Phantom type for response - used for type inference */
  _responseType?: TResponse;
}

/**
 * Extended context API configuration with typed methods
 */
export interface TypedContextAPIConfig<T extends Record<string, unknown> = Record<string, unknown>>
  extends ContextAPIConfig {
  /** Phantom type for the generated API - used for type inference */
  _apiType?: T;
}

// =============================================================================
// Context Registry Entry
// =============================================================================

/**
 * Internal registry entry for tracking registered contexts
 */
interface ContextRegistryEntry {
  /** The context configuration */
  config: ContextAPIConfig;
  /** Whether the context has been exposed */
  exposed: boolean;
  /** The generated API object (after exposure) */
  api?: Record<string, unknown>;
}

// =============================================================================
// Factory Options
// =============================================================================

/**
 * Configuration options for the context factory
 */
export interface ContextFactoryOptions {
  /** Enable debug logging */
  debug?: boolean;
}

// =============================================================================
// Context Factory Class
// =============================================================================

/**
 * Factory class for generating and exposing renderer context APIs
 *
 * This class provides a centralized way to:
 * - Register context API configurations
 * - Generate type-safe API objects from configurations
 * - Expose APIs via contextBridge.exposeInMainWorld
 * - Manage event subscription cleanup
 */
export class ContextFactory {
  /** Factory configuration options */
  private readonly options: Required<ContextFactoryOptions>;

  /** Registry of all registered contexts */
  private readonly contextRegistry: Map<string, ContextRegistryEntry> = new Map();

  /** Whether contexts have been exposed */
  private exposed = false;

  /**
   * Create a new context factory instance
   *
   * @param options - Factory configuration options
   */
  constructor(options: ContextFactoryOptions = {}) {
    this.options = {
      debug: options.debug ?? false,
    };

    this.log("Context Factory created");
  }

  // ===========================================================================
  // Public API - Registration
  // ===========================================================================

  /**
   * Register a context API configuration
   *
   * @param config - The context API configuration
   * @throws {Error} If a context with the same name is already registered
   *
   * @example
   * ```typescript
   * factory.registerContext({
   *   exposedName: "themeMode",
   *   description: "Theme mode API",
   *   methods: [
   *     { name: "toggle", channel: "theme:toggle", pattern: "invoke" },
   *     { name: "current", channel: "theme:current", pattern: "invoke" }
   *   ]
   * });
   * ```
   */
  registerContext(config: ContextAPIConfig): void {
    this.log(`Registering context: ${config.exposedName}`);

    if (this.contextRegistry.has(config.exposedName)) {
      throw new Error(
        `Context "${config.exposedName}" is already registered`
      );
    }

    if (this.exposed) {
      throw new Error(
        `Cannot register context "${config.exposedName}" after contexts have been exposed`
      );
    }

    // Validate the configuration
    this.validateContextConfig(config);

    this.contextRegistry.set(config.exposedName, {
      config,
      exposed: false,
    });

    this.log(
      `Context "${config.exposedName}" registered with ${config.methods.length} methods`
    );
  }

  /**
   * Register multiple context API configurations
   *
   * @param configs - Array of context API configurations
   */
  registerContexts(configs: ContextAPIConfig[]): void {
    for (const config of configs) {
      this.registerContext(config);
    }
  }

  // ===========================================================================
  // Public API - Exposure
  // ===========================================================================

  /**
   * Expose all registered contexts via contextBridge
   *
   * This method generates API objects from configurations and exposes them
   * via contextBridge.exposeInMainWorld. It should be called once from the
   * preload script.
   *
   * @example
   * ```typescript
   * factory.registerContext(themeConfig);
   * factory.registerContext(windowConfig);
   * factory.exposeAll(); // Exposes window.themeMode and window.electronWindow
   * ```
   */
  exposeAll(): void {
    if (this.exposed) {
      this.warn("Contexts have already been exposed");
      return;
    }

    this.log("Exposing all registered contexts...");

    this.contextRegistry.forEach((entry, name) => {
      this.exposeContext(name, entry);
    });

    this.exposed = true;
    this.log(`Exposed ${this.contextRegistry.size} contexts`);
  }

  /**
   * Expose a single context by name
   *
   * @param name - The exposed name of the context
   */
  expose(name: string): void {
    const entry = this.contextRegistry.get(name);

    if (!entry) {
      throw new Error(`Context "${name}" is not registered`);
    }

    if (entry.exposed) {
      this.warn(`Context "${name}" has already been exposed`);
      return;
    }

    this.exposeContext(name, entry);
  }

  // ===========================================================================
  // Public API - Query Methods
  // ===========================================================================

  /**
   * Check if a context is registered
   *
   * @param name - The exposed name of the context
   * @returns True if the context is registered
   */
  hasContext(name: string): boolean {
    return this.contextRegistry.has(name);
  }

  /**
   * Get all registered context names
   *
   * @returns Array of registered context names
   */
  getContextNames(): string[] {
    return Array.from(this.contextRegistry.keys());
  }

  /**
   * Get the configuration for a registered context
   *
   * @param name - The exposed name of the context
   * @returns The context configuration or undefined if not found
   */
  getContextConfig(name: string): ContextAPIConfig | undefined {
    return this.contextRegistry.get(name)?.config;
  }

  /**
   * Check if contexts have been exposed
   *
   * @returns True if exposeAll() has been called
   */
  isExposed(): boolean {
    return this.exposed;
  }

  // ===========================================================================
  // Private Methods - Context Exposure
  // ===========================================================================

  /**
   * Expose a single context via contextBridge
   */
  private exposeContext(name: string, entry: ContextRegistryEntry): void {
    const { config } = entry;

    // Generate the API object
    const api = this.generateAPI(config);

    // Expose via contextBridge
    contextBridge.exposeInMainWorld(name, api);

    // Update registry entry
    entry.api = api;
    entry.exposed = true;

    this.log(`Exposed context: ${name}`);
  }

  /**
   * Generate an API object from a context configuration
   */
  private generateAPI(config: ContextAPIConfig): Record<string, unknown> {
    const api: Record<string, unknown> = {};

    for (const method of config.methods) {
      api[method.name] = this.createMethod(method);
    }

    return api;
  }

  /**
   * Create a method function based on the communication pattern
   */
  private createMethod(config: ContextMethodConfig): ContextMethod {
    switch (config.pattern) {
      case "invoke":
        return this.createInvokeMethod(config.channel);

      case "send":
        return this.createSendMethod(config.channel);

      case "event":
        return this.createEventMethod(config.channel);

      default:
        throw new Error(`Unknown pattern: ${config.pattern}`);
    }
  }

  /**
   * Create an invoke pattern method
   * Returns a function that invokes the channel and returns a promise
   */
  private createInvokeMethod(channel: string): InvokeMethod<unknown, unknown> {
    return (request?: unknown) => ipcRenderer.invoke(channel, request);
  }

  /**
   * Create a send pattern method
   * Returns a function that sends a message without waiting for response
   */
  private createSendMethod(channel: string): SendMethod<unknown> {
    return (request?: unknown) => {
      ipcRenderer.send(channel, request);
    };
  }

  /**
   * Create an event subscription method
   * Returns a function that subscribes to events and returns an unsubscribe function
   */
  private createEventMethod(channel: string): EventListenerMethod<unknown> {
    return (callback: (payload: unknown) => void): UnsubscribeFunction => {
      const listener = (_event: Electron.IpcRendererEvent, payload: unknown) => {
        callback(payload);
      };

      ipcRenderer.on(channel, listener);

      // Return cleanup function
      return () => {
        ipcRenderer.removeListener(channel, listener);
      };
    };
  }

  // ===========================================================================
  // Private Methods - Validation
  // ===========================================================================

  /**
   * Validate a context API configuration
   */
  private validateContextConfig(config: ContextAPIConfig): void {
    // Validate exposed name
    if (!config.exposedName || typeof config.exposedName !== "string") {
      throw new Error("Context exposedName must be a non-empty string");
    }

    // Validate exposed name format (should be a valid JavaScript identifier)
    if (!/^[a-zA-Z_$][a-zA-Z0-9_$]*$/.test(config.exposedName)) {
      throw new Error(
        `Context exposedName "${config.exposedName}" must be a valid JavaScript identifier`
      );
    }

    // Validate methods array
    if (!Array.isArray(config.methods) || config.methods.length === 0) {
      throw new Error(
        `Context "${config.exposedName}" must have at least one method`
      );
    }

    // Validate each method
    const methodNames = new Set<string>();
    for (const method of config.methods) {
      this.validateMethodConfig(config.exposedName, method, methodNames);
    }
  }

  /**
   * Validate a single method configuration
   */
  private validateMethodConfig(
    contextName: string,
    method: ContextMethodConfig,
    existingNames: Set<string>
  ): void {
    // Validate method name
    if (!method.name || typeof method.name !== "string") {
      throw new Error(
        `Method in context "${contextName}" must have a name`
      );
    }

    // Check for duplicate method names
    if (existingNames.has(method.name)) {
      throw new Error(
        `Duplicate method name "${method.name}" in context "${contextName}"`
      );
    }
    existingNames.add(method.name);

    // Validate method name format
    if (!/^[a-zA-Z_$][a-zA-Z0-9_$]*$/.test(method.name)) {
      throw new Error(
        `Method name "${method.name}" in context "${contextName}" must be a valid JavaScript identifier`
      );
    }

    // Validate channel
    if (!method.channel || typeof method.channel !== "string") {
      throw new Error(
        `Method "${method.name}" in context "${contextName}" must have a channel`
      );
    }

    // Validate pattern
    const validPatterns: IPCCommunicationPattern[] = ["invoke", "send", "event"];
    if (!validPatterns.includes(method.pattern)) {
      throw new Error(
        `Method "${method.name}" in context "${contextName}" has invalid pattern "${method.pattern}"`
      );
    }
  }

  // ===========================================================================
  // Private Methods - Logging
  // ===========================================================================

  /**
   * Log a debug message if debug mode is enabled
   */
  private log(message: string): void {
    if (this.options.debug) {
      console.log(`[ContextFactory] ${message}`);
    }
  }

  /**
   * Log a warning message
   */
  private warn(message: string): void {
    console.warn(`[ContextFactory] ${message}`);
  }
}

// =============================================================================
// Factory Instance (Singleton)
// =============================================================================

/**
 * Default context factory instance
 *
 * This singleton instance can be used throughout the preload script
 * for consistent context management. For testing or special cases,
 * create a new ContextFactory instance directly.
 *
 * @example
 * ```typescript
 * import { contextFactory } from "./context-factory";
 *
 * contextFactory.registerContext(themeContextConfig);
 * contextFactory.exposeAll();
 * ```
 */
export const contextFactory = new ContextFactory({
  debug: process.env.NODE_ENV === "development",
});

// =============================================================================
// Helper Functions
// =============================================================================

/**
 * Create a new context factory instance with custom options
 *
 * @param options - Factory configuration options
 * @returns A new ContextFactory instance
 *
 * @example
 * ```typescript
 * const testFactory = createContextFactory({ debug: true });
 * ```
 */
export function createContextFactory(options?: ContextFactoryOptions): ContextFactory {
  return new ContextFactory(options);
}

// =============================================================================
// Context Configuration Builders
// =============================================================================

/**
 * Helper function to create an invoke method configuration
 *
 * @param name - The method name
 * @param channel - The IPC channel
 * @param description - Optional description
 * @returns A context method configuration for invoke pattern
 *
 * @example
 * ```typescript
 * const toggleMethod = invokeMethod("toggle", "theme:toggle", "Toggle theme");
 * ```
 */
export function invokeMethod(
  name: string,
  channel: string,
  description?: string
): ContextMethodConfig {
  return {
    name,
    channel,
    pattern: "invoke",
    description,
  };
}

/**
 * Helper function to create a send method configuration
 *
 * @param name - The method name
 * @param channel - The IPC channel
 * @param description - Optional description
 * @returns A context method configuration for send pattern
 *
 * @example
 * ```typescript
 * const logMethod = sendMethod("log", "debug:log", "Send log message");
 * ```
 */
export function sendMethod(
  name: string,
  channel: string,
  description?: string
): ContextMethodConfig {
  return {
    name,
    channel,
    pattern: "send",
    description,
  };
}

/**
 * Helper function to create an event listener method configuration
 *
 * @param name - The method name (typically starts with "on")
 * @param channel - The IPC channel to listen to
 * @param description - Optional description
 * @returns A context method configuration for event pattern
 *
 * @example
 * ```typescript
 * const onUpdateMethod = eventMethod("onUpdateAvailable", "updater:available", "Called when update is available");
 * ```
 */
export function eventMethod(
  name: string,
  channel: string,
  description?: string
): ContextMethodConfig {
  return {
    name,
    channel,
    pattern: "event",
    description,
  };
}

/**
 * Helper function to create a context API configuration
 *
 * @param exposedName - The name to expose in window object
 * @param methods - Array of method configurations
 * @param description - Optional description
 * @returns A context API configuration
 *
 * @example
 * ```typescript
 * const themeContext = defineContext("themeMode", [
 *   invokeMethod("toggle", "theme:toggle"),
 *   invokeMethod("current", "theme:current"),
 * ], "Theme mode API");
 * ```
 */
export function defineContext(
  exposedName: string,
  methods: ContextMethodConfig[],
  description?: string
): ContextAPIConfig {
  return {
    exposedName,
    methods,
    description,
  };
}

// =============================================================================
// Type-Safe Context Builder
// =============================================================================

/**
 * Builder for creating type-safe context configurations
 *
 * This builder provides a fluent API for creating context configurations
 * with full type safety.
 *
 * @example
 * ```typescript
 * interface ThemeModeAPI {
 *   toggle: () => Promise<ThemeMode>;
 *   current: () => Promise<ThemeMode>;
 * }
 *
 * const themeContext = new ContextBuilder<ThemeModeAPI>("themeMode")
 *   .invoke("toggle", "theme:toggle")
 *   .invoke("current", "theme:current")
 *   .build();
 * ```
 */
export class ContextBuilder<T extends Record<string, unknown> = Record<string, unknown>> {
  private readonly exposedName: string;
  private readonly methods: ContextMethodConfig[] = [];
  private description?: string;

  /**
   * Create a new context builder
   *
   * @param exposedName - The name to expose in window object
   */
  constructor(exposedName: string) {
    this.exposedName = exposedName;
  }

  /**
   * Set the description for this context
   *
   * @param description - Human-readable description
   * @returns The builder instance for chaining
   */
  describe(description: string): this {
    this.description = description;
    return this;
  }

  /**
   * Add an invoke method to the context
   *
   * @param name - The method name (must be a key of T)
   * @param channel - The IPC channel
   * @param description - Optional description
   * @returns The builder instance for chaining
   */
  invoke<K extends keyof T & string>(
    name: K,
    channel: string,
    description?: string
  ): this {
    this.methods.push({
      name,
      channel,
      pattern: "invoke",
      description,
    });
    return this;
  }

  /**
   * Add a send method to the context
   *
   * @param name - The method name (must be a key of T)
   * @param channel - The IPC channel
   * @param description - Optional description
   * @returns The builder instance for chaining
   */
  send<K extends keyof T & string>(
    name: K,
    channel: string,
    description?: string
  ): this {
    this.methods.push({
      name,
      channel,
      pattern: "send",
      description,
    });
    return this;
  }

  /**
   * Add an event listener method to the context
   *
   * @param name - The method name (must be a key of T)
   * @param channel - The IPC channel to listen to
   * @param description - Optional description
   * @returns The builder instance for chaining
   */
  on<K extends keyof T & string>(
    name: K,
    channel: string,
    description?: string
  ): this {
    this.methods.push({
      name,
      channel,
      pattern: "event",
      description,
    });
    return this;
  }

  /**
   * Build the context configuration
   *
   * @returns The context API configuration
   */
  build(): TypedContextAPIConfig<T> {
    return {
      exposedName: this.exposedName,
      methods: this.methods,
      description: this.description,
    };
  }
}

/**
 * Create a new context builder with type safety
 *
 * @param exposedName - The name to expose in window object
 * @returns A new ContextBuilder instance
 *
 * @example
 * ```typescript
 * interface WindowAPI {
 *   minimize: () => Promise<void>;
 *   maximize: () => Promise<void>;
 *   close: () => Promise<void>;
 * }
 *
 * const windowContext = createTypedContext<WindowAPI>("electronWindow")
 *   .invoke("minimize", "window:minimize")
 *   .invoke("maximize", "window:maximize")
 *   .invoke("close", "window:close")
 *   .build();
 * ```
 */
export function createTypedContext<T extends Record<string, unknown>>(
  exposedName: string
): ContextBuilder<T> {
  return new ContextBuilder<T>(exposedName);
}
