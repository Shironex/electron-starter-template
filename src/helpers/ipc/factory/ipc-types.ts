/**
 * IPC Factory Types
 *
 * This file defines all types for the unified IPC factory pattern including:
 * - Handler types for main process
 * - Config interfaces for channel registration
 * - Communication pattern types (invoke/handle, send/on, events)
 * - Context API types for renderer process
 */

import type { BrowserWindow, IpcMainEvent, IpcMainInvokeEvent } from "electron";

// =============================================================================
// Debug Log Levels (shared across main and renderer)
// =============================================================================

/**
 * Log levels for debug IPC channel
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

// =============================================================================
// Communication Patterns
// =============================================================================

/**
 * IPC communication patterns supported by the factory
 *
 * - `invoke`: Request-response pattern (renderer invokes, main handles and returns)
 * - `send`: Fire-and-forget pattern (renderer sends, main receives without response)
 * - `event`: Main-to-renderer push pattern (main sends events to renderer)
 */
export type IPCCommunicationPattern = "invoke" | "send" | "event";

// =============================================================================
// Handler Types
// =============================================================================

/**
 * Context for IPC handlers, providing access to dependencies
 */
export interface IPCHandlerContext {
  /** The main BrowserWindow instance (if available) */
  mainWindow?: BrowserWindow;
  /** Get all browser windows */
  getAllWindows: () => BrowserWindow[];
}

/**
 * Handler function for invoke pattern (request-response)
 * Uses ipcMain.handle() under the hood
 *
 * @template TRequest - Type of the request payload
 * @template TResponse - Type of the response
 */
export type IPCInvokeHandler<TRequest = void, TResponse = void> = (
  event: IpcMainInvokeEvent,
  request: TRequest,
  context: IPCHandlerContext
) => TResponse | Promise<TResponse>;

/**
 * Handler function for send pattern (fire-and-forget)
 * Uses ipcMain.on() under the hood
 *
 * @template TRequest - Type of the request payload
 */
export type IPCSendHandler<TRequest = void> = (
  event: IpcMainEvent,
  request: TRequest,
  context: IPCHandlerContext
) => void;

/**
 * Union type for all handler types
 */
export type IPCHandler<TRequest = void, TResponse = void> =
  | IPCInvokeHandler<TRequest, TResponse>
  | IPCSendHandler<TRequest>;

// =============================================================================
// Channel Configuration Types
// =============================================================================

/**
 * Base configuration for all IPC channels
 */
export interface IPCChannelConfigBase {
  /** Unique channel name (e.g., "theme:toggle", "window:minimize") */
  channel: string;
  /** Human-readable description for documentation */
  description?: string;
}

/**
 * Configuration for invoke pattern channels (request-response)
 *
 * @template TRequest - Type of the request payload
 * @template TResponse - Type of the response
 */
export interface IPCInvokeChannelConfig<TRequest = void, TResponse = void>
  extends IPCChannelConfigBase {
  /** Communication pattern */
  pattern: "invoke";
  /** Handler function for this channel */
  handler: IPCInvokeHandler<TRequest, TResponse>;
}

/**
 * Configuration for send pattern channels (fire-and-forget)
 *
 * @template TRequest - Type of the request payload
 */
export interface IPCSendChannelConfig<TRequest = void>
  extends IPCChannelConfigBase {
  /** Communication pattern */
  pattern: "send";
  /** Handler function for this channel */
  handler: IPCSendHandler<TRequest>;
}

/**
 * Configuration for event pattern channels (main-to-renderer)
 *
 * @template TPayload - Type of the event payload
 */
export interface IPCEventChannelConfig<TPayload = void>
  extends IPCChannelConfigBase {
  /** Communication pattern */
  pattern: "event";
  /** Phantom type for payload - used for type inference in context generation */
  _payloadType?: TPayload;
}

/**
 * Union type for all channel configurations
 */
export type IPCChannelConfig<TRequest = void, TResponse = void> =
  | IPCInvokeChannelConfig<TRequest, TResponse>
  | IPCSendChannelConfig<TRequest>
  | IPCEventChannelConfig<TResponse>;

// =============================================================================
// Handler Group Configuration
// =============================================================================

/**
 * Configuration for a group of related IPC handlers (e.g., theme handlers, window handlers)
 */
export interface IPCHandlerGroup {
  /** Unique identifier for this handler group (e.g., "theme", "window") */
  id: string;
  /** Human-readable name for documentation */
  name: string;
  /** Description of this handler group */
  description?: string;
  /** Channel configurations for this group */
  channels: IPCChannelConfig<unknown, unknown>[];
  /** Dependencies required by handlers in this group */
  dependencies?: IPCHandlerDependencies;
}

/**
 * Dependencies that can be injected into handlers
 */
export interface IPCHandlerDependencies {
  /** Whether this handler group requires the main BrowserWindow */
  requiresMainWindow?: boolean;
  /** Custom dependencies (for extensibility) */
  custom?: Record<string, unknown>;
}

// =============================================================================
// Context API Types (for renderer process)
// =============================================================================

/**
 * Function that invokes a channel and returns a promise
 */
export type ContextInvokeFunction<TRequest = void, TResponse = void> =
  TRequest extends void
    ? () => Promise<TResponse>
    : (request: TRequest) => Promise<TResponse>;

/**
 * Function that sends a message (fire-and-forget)
 */
export type ContextSendFunction<TRequest = void> = TRequest extends void
  ? () => void
  : (request: TRequest) => void;

/**
 * Cleanup function returned by event subscriptions
 */
export type UnsubscribeFunction = () => void;

/**
 * Function that subscribes to an event from main process
 */
export type ContextEventListener<TPayload = void> = (
  callback: TPayload extends void ? () => void : (payload: TPayload) => void
) => UnsubscribeFunction;

/**
 * Configuration for generating context API
 */
export interface ContextAPIConfig {
  /** Name to expose in window object (e.g., "themeMode" -> window.themeMode) */
  exposedName: string;
  /** Human-readable description */
  description?: string;
  /** Methods to expose */
  methods: ContextMethodConfig[];
}

/**
 * Configuration for a single context method
 */
export interface ContextMethodConfig {
  /** Method name (e.g., "toggle", "minimize") */
  name: string;
  /** The IPC channel this method communicates with */
  channel: string;
  /** Communication pattern */
  pattern: IPCCommunicationPattern;
  /** Human-readable description */
  description?: string;
}

// =============================================================================
// Factory Configuration
// =============================================================================

/**
 * Configuration for the IPC factory
 */
export interface IPCFactoryConfig {
  /** Enable debug logging for IPC operations */
  debug?: boolean;
  /** Handler groups to register */
  handlerGroups: IPCHandlerGroup[];
  /** Context APIs to expose in renderer */
  contextAPIs: ContextAPIConfig[];
}

/**
 * Options for factory initialization
 */
export interface IPCFactoryInitOptions {
  /** Main browser window instance */
  mainWindow?: BrowserWindow;
  /** Custom dependencies to inject */
  customDependencies?: Record<string, unknown>;
}

// =============================================================================
// Validation Types
// =============================================================================

/**
 * Result of channel validation
 */
export interface ChannelValidationResult {
  /** Whether validation passed */
  valid: boolean;
  /** Error messages if validation failed */
  errors: string[];
  /** Warning messages (non-fatal issues) */
  warnings: string[];
}

/**
 * Error thrown when duplicate channel is registered
 */
export class DuplicateChannelError extends Error {
  constructor(
    public readonly channel: string,
    public readonly existingGroup: string,
    public readonly newGroup: string
  ) {
    super(
      `Duplicate channel "${channel}" detected. Already registered in "${existingGroup}", cannot register in "${newGroup}".`
    );
    this.name = "DuplicateChannelError";
  }
}

/**
 * Error thrown when a required dependency is missing
 */
export class MissingDependencyError extends Error {
  constructor(
    public readonly dependency: string,
    public readonly handlerGroup: string
  ) {
    super(
      `Missing required dependency "${dependency}" for handler group "${handlerGroup}".`
    );
    this.name = "MissingDependencyError";
  }
}

// =============================================================================
// Type Utilities
// =============================================================================

/**
 * Extract request type from a channel config
 */
export type ExtractRequest<T> = T extends IPCInvokeChannelConfig<
  infer R,
  unknown
>
  ? R
  : T extends IPCSendChannelConfig<infer R>
    ? R
    : never;

/**
 * Extract response type from a channel config
 */
export type ExtractResponse<T> = T extends IPCInvokeChannelConfig<
  unknown,
  infer R
>
  ? R
  : T extends IPCEventChannelConfig<infer R>
    ? R
    : void;

/**
 * Helper type to create a typed channel config
 */
export type TypedChannelConfig<
  TPattern extends IPCCommunicationPattern,
  TRequest = void,
  TResponse = void,
> = TPattern extends "invoke"
  ? IPCInvokeChannelConfig<TRequest, TResponse>
  : TPattern extends "send"
    ? IPCSendChannelConfig<TRequest>
    : TPattern extends "event"
      ? IPCEventChannelConfig<TResponse>
      : never;

// =============================================================================
// Re-exports from existing types for compatibility
// =============================================================================

export type { ThemeMode } from "@/types/theme-mode";
