/**
 * @deprecated This file is deprecated. Use UPDATER_CHANNELS from factory instead.
 *
 * Migration:
 * ```typescript
 * // Old:
 * import { UPDATER_CHANNELS } from "./updater/updater-channels";
 *
 * // New:
 * import { UPDATER_CHANNELS } from "./factory/handlers/updater.handler";
 *
 * // Or via barrel export:
 * import { UPDATER_CHANNELS } from "../";
 * ```
 *
 * @see {@link ../factory/handlers/updater.handler.ts} for the new channel definitions
 * @module ipc/updater/updater-channels
 */

/**
 * IPC channel constants for auto-updater
 * @deprecated Use UPDATER_CHANNELS from factory/handlers/updater.handler.ts instead
 */
export const UPDATER_CHANNELS = {
  // Main -> Renderer events
  CHECKING_FOR_UPDATE: "updater:checking-for-update",
  UPDATE_AVAILABLE: "updater:update-available",
  UPDATE_NOT_AVAILABLE: "updater:update-not-available",
  DOWNLOAD_PROGRESS: "updater:download-progress",
  UPDATE_DOWNLOADED: "updater:update-downloaded",
  UPDATE_ERROR: "updater:update-error",

  // Renderer -> Main commands
  START_DOWNLOAD: "updater:start-download",
  INSTALL_NOW: "updater:install-now",
  CHECK_FOR_UPDATES: "updater:check-for-updates",
} as const;
