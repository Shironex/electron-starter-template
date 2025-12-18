/**
 * @deprecated This file is deprecated. Use updaterHandlerGroup from factory instead.
 *
 * Migration:
 * ```typescript
 * // Old:
 * import { registerUpdaterListeners } from "./updater/updater-listeners";
 * registerUpdaterListeners();
 *
 * // New:
 * import { updaterHandlerGroup, ipcFactory } from "../factory";
 * ipcFactory.registerGroup(updaterHandlerGroup);
 * ipcFactory.initialize({ mainWindow });
 *
 * // Or use the unified registration:
 * import { registerAllHandlers } from "../factory";
 * registerAllHandlers({ mainWindow });
 * ```
 *
 * @see {@link ../factory/handlers/updater.handler.ts} for the new handler implementation
 * @module ipc/updater/updater-listeners
 */

import { ipcMain, BrowserWindow } from "electron";
import { autoUpdater } from "electron-updater";
import { UPDATER_CHANNELS } from "./updater-channels";
import { debugLog } from "../../debug-mode";

// DEV ONLY: Mock update info for testing
const mockUpdateInfo = {
  version: "99.0.0",
  releaseNotes: `# Example App v99.0.0 - Changelog

## New Features

This is a mock update for testing the update UI.

### What's New?

**Feature 1:**
- Lorem ipsum dolor sit amet
- Consectetur adipiscing elit
- Sed do eiusmod tempor incididunt

**Feature 2:**
- Ut labore et dolore magna aliqua
- Ut enim ad minim veniam
- Quis nostrud exercitation

### Bug Fixes

- Fixed an issue with the thing
- Improved performance of the other thing
- Various stability improvements`,
  releaseDate: new Date().toISOString(),
};

/**
 * Register updater IPC listeners
 *
 * @deprecated Use updaterHandlerGroup with IPCFactory instead.
 * This function is kept for backward compatibility but will be removed in a future version.
 *
 * @see {@link ../factory/handlers/updater.handler.ts} for the new implementation
 */
export function registerUpdaterListeners() {
  // Handle start download command
  ipcMain.on(UPDATER_CHANNELS.START_DOWNLOAD, () => {
    debugLog.updater("Download requested by user");
    autoUpdater.downloadUpdate();
  });

  // Handle install now command
  ipcMain.on(UPDATER_CHANNELS.INSTALL_NOW, () => {
    debugLog.updater("Install now requested by user");
    setImmediate(() => autoUpdater.quitAndInstall());
  });

  // Handle manual check for updates
  ipcMain.on(UPDATER_CHANNELS.CHECK_FOR_UPDATES, () => {
    debugLog.updater("Manual update check requested");
    autoUpdater.checkForUpdates();
  });

  // DEV ONLY: Simulate update flow for testing
  ipcMain.on("updater:simulate-update", () => {
    debugLog.updater("[DEV] Simulating update flow");
    sendUpdaterEvent(UPDATER_CHANNELS.UPDATE_AVAILABLE, mockUpdateInfo);
    debugLog.updater("[DEV] Sent UPDATE_AVAILABLE event");
  });

  // DEV ONLY: Simulate download progress
  ipcMain.on("updater:simulate-download", () => {
    debugLog.updater("[DEV] Simulating download progress");

    let percent = 0;
    const total = 50 * 1024 * 1024; // 50 MB

    const interval = setInterval(() => {
      percent += 5;
      const transferred = (total * percent) / 100;

      sendUpdaterEvent(UPDATER_CHANNELS.DOWNLOAD_PROGRESS, {
        bytesPerSecond: 2 * 1024 * 1024, // 2 MB/s
        percent,
        transferred,
        total,
      });

      if (percent >= 100) {
        clearInterval(interval);
        // Send download complete with same changelog
        sendUpdaterEvent(UPDATER_CHANNELS.UPDATE_DOWNLOADED, mockUpdateInfo);
        debugLog.updater("[DEV] Sent UPDATE_DOWNLOADED event");
      }
    }, 300);
  });
}

/**
 * Send updater event to all renderer windows
 *
 * @deprecated Use sendUpdaterEvent from factory/handlers/updater.handler.ts instead.
 *
 * @param channel - The channel name to send
 * @param data - Optional data to send with the event
 */
export function sendUpdaterEvent(channel: string, data?: unknown) {
  const windows = BrowserWindow.getAllWindows();
  for (const win of windows) {
    if (!win.isDestroyed()) {
      win.webContents.send(channel, data);
    }
  }
}
