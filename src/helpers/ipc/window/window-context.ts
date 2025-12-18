/**
 * @deprecated This file is deprecated. Use windowContextConfig from factory instead.
 *
 * Migration:
 * ```typescript
 * // Old:
 * import { exposeWindowContext } from "./window/window-context";
 * exposeWindowContext();
 *
 * // New:
 * import { windowContextConfig, contextFactory } from "../factory";
 * contextFactory.registerContext(windowContextConfig);
 * contextFactory.exposeAll();
 *
 * // Or use the unified exposure:
 * import { exposeAllContexts } from "../factory";
 * exposeAllContexts();
 * ```
 *
 * @see {@link ../factory/handlers/window.handler.ts} for the new context configuration
 * @module ipc/window/window-context
 */

import { contextBridge, ipcRenderer } from "electron";
import {
  WIN_MINIMIZE_CHANNEL,
  WIN_MAXIMIZE_CHANNEL,
  WIN_CLOSE_CHANNEL,
} from "./window-channels";

/**
 * Expose window context API to the renderer process
 *
 * @deprecated Use windowContextConfig with ContextFactory instead.
 * This function is kept for backward compatibility but will be removed in a future version.
 *
 * @see {@link ../factory/handlers/window.handler.ts} for the new implementation
 */
export function exposeWindowContext() {
  contextBridge.exposeInMainWorld("electronWindow", {
    minimize: () => ipcRenderer.invoke(WIN_MINIMIZE_CHANNEL),
    maximize: () => ipcRenderer.invoke(WIN_MAXIMIZE_CHANNEL),
    close: () => ipcRenderer.invoke(WIN_CLOSE_CHANNEL),
  });
}
