/**
 * @deprecated This file is deprecated. Use THEME_CHANNELS from factory instead.
 *
 * Migration:
 * ```typescript
 * // Old:
 * import { THEME_MODE_CURRENT_CHANNEL } from "./theme/theme-channels";
 *
 * // New:
 * import { THEME_CHANNELS } from "./factory/handlers/theme.handler";
 * const channel = THEME_CHANNELS.CURRENT;
 *
 * // Or via barrel export:
 * import { THEME_CHANNELS } from "../";
 * const channel = THEME_CHANNELS.CURRENT;
 * ```
 *
 * @see {@link ../factory/handlers/theme.handler.ts} for the new channel definitions
 * @module ipc/theme/theme-channels
 */

/**
 * @deprecated Use THEME_CHANNELS.CURRENT from factory instead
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
