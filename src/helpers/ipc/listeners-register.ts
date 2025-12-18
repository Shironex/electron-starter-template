/**
 * @deprecated This file is deprecated. Use the factory pattern instead.
 *
 * Migration:
 * ```typescript
 * // Old:
 * import registerListeners from "./helpers/ipc/listeners-register";
 * registerListeners(mainWindow);
 *
 * // New:
 * import { registerAllHandlers } from "./helpers/ipc/factory";
 * registerAllHandlers({ mainWindow });
 *
 * // Or via barrel export:
 * import { registerAllHandlers } from "./helpers/ipc";
 * registerAllHandlers({ mainWindow });
 * ```
 *
 * @see {@link ./factory/index.ts} for the new unified entry point
 * @module ipc/listeners-register
 */

import { BrowserWindow } from "electron";
import { addThemeEventListeners } from "./theme/theme-listeners";
import { addWindowEventListeners } from "./window/window-listeners";
import { registerDebugListeners } from "./debug/debug-listeners";
import { registerUpdaterListeners } from "./updater/updater-listeners";

/**
 * Register all IPC listeners for the main process
 *
 * @deprecated Use `registerAllHandlers()` from `./factory` instead.
 * This function is kept for backward compatibility but will be removed in a future version.
 *
 * @param mainWindow - The main BrowserWindow instance
 *
 * @example
 * ```typescript
 * // Deprecated usage:
 * import registerListeners from "./helpers/ipc/listeners-register";
 * registerListeners(mainWindow);
 *
 * // Recommended usage:
 * import { registerAllHandlers } from "./helpers/ipc/factory";
 * registerAllHandlers({ mainWindow });
 * ```
 */
export default function registerListeners(mainWindow: BrowserWindow) {
  console.warn(
    "[DEPRECATED] registerListeners() from listeners-register.ts is deprecated. " +
      "Use registerAllHandlers() from ./factory instead."
  );

  addWindowEventListeners(mainWindow);
  addThemeEventListeners();
  registerDebugListeners(mainWindow);
  registerUpdaterListeners();
}
