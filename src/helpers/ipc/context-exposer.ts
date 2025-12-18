/**
 * @deprecated This file is deprecated. Use the factory pattern instead.
 *
 * Migration:
 * ```typescript
 * // Old:
 * import exposeContexts from "./helpers/ipc/context-exposer";
 * exposeContexts();
 *
 * // New:
 * import { exposeAllContexts } from "./helpers/ipc/factory";
 * exposeAllContexts();
 *
 * // Or via barrel export:
 * import { exposeAllContexts } from "./helpers/ipc";
 * exposeAllContexts();
 * ```
 *
 * @see {@link ./factory/index.ts} for the new unified entry point
 * @module ipc/context-exposer
 */

import { exposeThemeContext } from "./theme/theme-context";
import { exposeWindowContext } from "./window/window-context";
import { exposeDebugContext } from "./debug/debug-context";
import { exposeUpdaterContext } from "./updater/updater-context";

/**
 * Expose all IPC contexts to the renderer process
 *
 * @deprecated Use `exposeAllContexts()` from `./factory` instead.
 * This function is kept for backward compatibility but will be removed in a future version.
 *
 * @example
 * ```typescript
 * // Deprecated usage:
 * import exposeContexts from "./helpers/ipc/context-exposer";
 * exposeContexts();
 *
 * // Recommended usage:
 * import { exposeAllContexts } from "./helpers/ipc/factory";
 * exposeAllContexts();
 * ```
 */
export default function exposeContexts() {
  console.warn(
    "[DEPRECATED] exposeContexts() from context-exposer.ts is deprecated. " +
      "Use exposeAllContexts() from ./factory instead."
  );

  exposeWindowContext();
  exposeThemeContext();
  exposeDebugContext();
  exposeUpdaterContext();
}
