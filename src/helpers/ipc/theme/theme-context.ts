/**
 * @deprecated This file is deprecated. Use themeContextConfig from factory instead.
 *
 * Migration:
 * ```typescript
 * // Old:
 * import { exposeThemeContext } from "./theme/theme-context";
 * exposeThemeContext();
 *
 * // New:
 * import { themeContextConfig, contextFactory } from "../factory";
 * contextFactory.registerContext(themeContextConfig);
 * contextFactory.exposeAll();
 *
 * // Or use the unified exposure:
 * import { exposeAllContexts } from "../factory";
 * exposeAllContexts();
 * ```
 *
 * @see {@link ../factory/handlers/theme.handler.ts} for the new context configuration
 * @module ipc/theme/theme-context
 */

import { contextBridge, ipcRenderer } from "electron";
import {
  THEME_MODE_CURRENT_CHANNEL,
  THEME_MODE_DARK_CHANNEL,
  THEME_MODE_LIGHT_CHANNEL,
  THEME_MODE_SYSTEM_CHANNEL,
  THEME_MODE_TOGGLE_CHANNEL,
} from "./theme-channels";

/**
 * Expose theme context API to the renderer process
 *
 * @deprecated Use themeContextConfig with ContextFactory instead.
 * This function is kept for backward compatibility but will be removed in a future version.
 *
 * @see {@link ../factory/handlers/theme.handler.ts} for the new implementation
 */
export function exposeThemeContext() {
  contextBridge.exposeInMainWorld("themeMode", {
    current: () => ipcRenderer.invoke(THEME_MODE_CURRENT_CHANNEL),
    toggle: () => ipcRenderer.invoke(THEME_MODE_TOGGLE_CHANNEL),
    dark: () => ipcRenderer.invoke(THEME_MODE_DARK_CHANNEL),
    light: () => ipcRenderer.invoke(THEME_MODE_LIGHT_CHANNEL),
    system: () => ipcRenderer.invoke(THEME_MODE_SYSTEM_CHANNEL),
  });
}
