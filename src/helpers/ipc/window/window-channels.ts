/**
 * @deprecated This file is deprecated. Use WINDOW_CHANNELS from factory instead.
 *
 * Migration:
 * ```typescript
 * // Old:
 * import { WIN_MINIMIZE_CHANNEL } from "./window/window-channels";
 *
 * // New:
 * import { WINDOW_CHANNELS } from "./factory/handlers/window.handler";
 * const channel = WINDOW_CHANNELS.MINIMIZE;
 *
 * // Or via barrel export:
 * import { WINDOW_CHANNELS } from "../";
 * const channel = WINDOW_CHANNELS.MINIMIZE;
 * ```
 *
 * @see {@link ../factory/handlers/window.handler.ts} for the new channel definitions
 * @module ipc/window/window-channels
 */

/**
 * @deprecated Use WINDOW_CHANNELS.MINIMIZE from factory instead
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
