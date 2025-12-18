/**
 * @deprecated This file is deprecated. Use windowHandlerGroup from factory instead.
 *
 * Migration:
 * ```typescript
 * // Old:
 * import { addWindowEventListeners } from "./window/window-listeners";
 * addWindowEventListeners(mainWindow);
 *
 * // New:
 * import { windowHandlerGroup, ipcFactory } from "../factory";
 * ipcFactory.registerGroup(windowHandlerGroup);
 * ipcFactory.initialize({ mainWindow });
 *
 * // Or use the unified registration:
 * import { registerAllHandlers } from "../factory";
 * registerAllHandlers({ mainWindow });
 * ```
 *
 * @see {@link ../factory/handlers/window.handler.ts} for the new handler implementation
 * @module ipc/window/window-listeners
 */

import { BrowserWindow, ipcMain } from "electron";
import {
  WIN_CLOSE_CHANNEL,
  WIN_MAXIMIZE_CHANNEL,
  WIN_MINIMIZE_CHANNEL,
} from "./window-channels";
import { debugLog } from "../../debug-mode";

/**
 * Add window event listeners to the IPC main process
 *
 * @deprecated Use windowHandlerGroup with IPCFactory instead.
 * This function is kept for backward compatibility but will be removed in a future version.
 *
 * @param mainWindow - The main BrowserWindow instance
 *
 * @see {@link ../factory/handlers/window.handler.ts} for the new implementation
 */
export function addWindowEventListeners(mainWindow: BrowserWindow) {
  ipcMain.handle(WIN_MINIMIZE_CHANNEL, () => {
    debugLog.ipc("IPC: WIN_MINIMIZE called - Minimizing window");
    mainWindow.minimize();
  });
  ipcMain.handle(WIN_MAXIMIZE_CHANNEL, () => {
    if (mainWindow.isMaximized()) {
      debugLog.ipc("IPC: WIN_MAXIMIZE called - Unmaximizing window");
      mainWindow.unmaximize();
    } else {
      debugLog.ipc("IPC: WIN_MAXIMIZE called - Maximizing window");
      mainWindow.maximize();
    }
  });
  ipcMain.handle(WIN_CLOSE_CHANNEL, () => {
    debugLog.ipc("IPC: WIN_CLOSE called - Closing window");
    mainWindow.close();
  });
}
