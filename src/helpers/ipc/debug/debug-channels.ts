/**
 * @deprecated This file is deprecated. Use DEBUG_CHANNELS from factory instead.
 *
 * Migration:
 * ```typescript
 * // Old:
 * import { DEBUG_CHANNELS } from "./debug/debug-channels";
 *
 * // New:
 * import { DEBUG_CHANNELS } from "./factory/handlers/debug.handler";
 *
 * // Or via barrel export:
 * import { DEBUG_CHANNELS } from "../";
 * ```
 *
 * @see {@link ../factory/handlers/debug.handler.ts} for the new channel definitions
 * @module ipc/debug/debug-channels
 */

/**
 * IPC channel constants for debug logging
 * @deprecated Use DEBUG_CHANNELS from factory/handlers/debug.handler.ts instead
 */
export const DEBUG_CHANNELS = {
  LOG: "debug:log",
} as const;
