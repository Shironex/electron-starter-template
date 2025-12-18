/**
 * Preload Script
 *
 * This script runs in a sandboxed renderer process before the web content loads.
 * It uses the preload-safe IPC factory exports to expose type-safe APIs to the
 * renderer via contextBridge.exposeInMainWorld.
 *
 * IMPORTANT: Only import from './helpers/ipc/factory/preload' in preload scripts.
 * Do NOT import from './helpers/ipc/factory' as it contains main-process code.
 *
 * Exposed APIs:
 * - window.themeMode - Theme mode control (current, toggle, dark, light, system)
 * - window.electronWindow - Window controls (minimize, maximize, close)
 * - window.debugAPI - Debug logging (log, info, warn, error, etc.)
 * - window.updaterAPI - Auto-updater (startDownload, installNow, events)
 *
 * @see src/helpers/ipc/factory/preload.ts for preload-safe implementation
 * @see src/helpers/ipc/factory/index.ts for main-process implementation
 */

import { exposeAllContexts } from "./helpers/ipc/factory/preload";

// Expose all context APIs to the renderer process
exposeAllContexts();
