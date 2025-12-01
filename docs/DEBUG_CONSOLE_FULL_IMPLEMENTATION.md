# Debug Console - Full Implementation Guide

This document contains **complete, copy-paste ready code** for AI agents to implement the enhanced debug console in other Electron projects.

---

## Table of Contents

1. [Type Definitions](#1-type-definitions)
2. [Window Registry](#2-window-registry)
3. [Debug Mode (Main Process)](#3-debug-mode-main-process)
4. [Debug Channels](#4-debug-channels)
5. [Debug Context (Preload)](#5-debug-context-preload)
6. [Debug Listeners (Main Process)](#6-debug-listeners-main-process)
7. [Debug Logger (Renderer)](#7-debug-logger-renderer)
8. [Network Interceptor](#8-network-interceptor)
9. [Debug Console Preload](#9-debug-console-preload)
10. [Debug Console HTML](#10-debug-console-html)
11. [Main Process Integration](#11-main-process-integration)
12. [App Integration](#12-app-integration)

---

## 1. Type Definitions

Add to `src/types.d.ts`:

```typescript
type DebugLogLevel =
  | "info"
  | "success"
  | "warn"
  | "error"
  | "debug"
  | "route"
  | "ipc"
  | "updater"
  | "perf"
  | "network"
  | "state"
  | "lifecycle";

interface DebugAPI {
  log: (level: DebugLogLevel, message: string, ...args: unknown[]) => void;
  info: (message: string, ...args: unknown[]) => void;
  success: (message: string, ...args: unknown[]) => void;
  warn: (message: string, ...args: unknown[]) => void;
  error: (message: string, ...args: unknown[]) => void;
  debug: (message: string, ...args: unknown[]) => void;
  route: (message: string, ...args: unknown[]) => void;
  ipc: (message: string, ...args: unknown[]) => void;
  updater: (message: string, ...args: unknown[]) => void;
  perf: (message: string, ...args: unknown[]) => void;
  network: (message: string, ...args: unknown[]) => void;
  state: (message: string, ...args: unknown[]) => void;
  lifecycle: (message: string, ...args: unknown[]) => void;
}

declare interface Window {
  debugAPI: DebugAPI;
}
```

---

## 2. Window Registry

Create `src/helpers/window-registry.ts`:

```typescript
import { BrowserWindow } from "electron";

interface WindowInfo {
  id: number;
  name: string;
  color: string;
}

// Predefined colors for windows (cycling through these)
const WINDOW_COLORS = [
  "#58a6ff", // Blue (Main)
  "#f0883e", // Orange
  "#a371f7", // Purple
  "#3fb950", // Green
  "#f778ba", // Pink
  "#ffd33d", // Yellow
  "#79c0ff", // Light Blue
  "#d2a8ff", // Light Purple
];

class WindowRegistry {
  private windows: Map<number, WindowInfo> = new Map();
  private colorIndex = 0;

  /**
   * Register a new window with a name
   */
  register(window: BrowserWindow, name: string): WindowInfo {
    const info: WindowInfo = {
      id: window.id,
      name,
      color: WINDOW_COLORS[this.colorIndex % WINDOW_COLORS.length],
    };

    this.windows.set(window.id, info);
    this.colorIndex++;

    // Auto-remove when window is closed
    window.on("closed", () => {
      this.windows.delete(window.id);
    });

    return info;
  }

  /**
   * Get window info by ID
   */
  get(windowId: number): WindowInfo | undefined {
    return this.windows.get(windowId);
  }

  /**
   * Get all registered windows
   */
  getAll(): WindowInfo[] {
    return Array.from(this.windows.values());
  }

  /**
   * Get window name by ID (returns "Unknown" if not found)
   */
  getName(windowId: number): string {
    return this.windows.get(windowId)?.name ?? "Unknown";
  }

  /**
   * Get window color by ID
   */
  getColor(windowId: number): string {
    return this.windows.get(windowId)?.color ?? "#8b949e";
  }
}

export const windowRegistry = new WindowRegistry();
```

---

## 3. Debug Mode (Main Process)

Create `src/helpers/debug-mode.ts`:

```typescript
import log from "electron-log";
import { app, BrowserWindow } from "electron";
import path from "path";
import { windowRegistry } from "./window-registry";

// Import your app config for DEBUG_CONSOLE settings
// import { DEBUG_CONSOLE } from "../config/app.config";

let isDebugMode = false;
let debugConsoleWindow: BrowserWindow | null = null;

/**
 * Initialize debug mode based on environment or command line flags
 */
export function initializeDebugMode(): boolean {
  const hasDebugFlag =
    process.env.DEBUG === "1" || process.argv.includes("--debug");

  if (hasDebugFlag) {
    isDebugMode = true;
    log.transports.console.level = "debug";
    log.transports.file.level = "debug";
    log.info("🐛 Debug mode enabled");
  }

  return isDebugMode;
}

/**
 * Check if debug mode is enabled
 */
export function isDebugEnabled(): boolean {
  return isDebugMode;
}

/**
 * Create debug console window
 */
export function createDebugConsole(): BrowserWindow | null {
  if (!isDebugMode || debugConsoleWindow) {
    return debugConsoleWindow;
  }

  debugConsoleWindow = new BrowserWindow({
    width: 1000,
    height: 700,
    title: "Debug Console",
    backgroundColor: "#0d1117",
    webPreferences: {
      preload: path.join(__dirname, "debug-console-preload.js"),
      nodeIntegration: false,
      contextIsolation: true,
    },
  });

  // Load the debug console HTML
  if (app.isPackaged) {
    debugConsoleWindow.loadFile(
      path.join(__dirname, "../dist/debug-console.html")
    );
  } else {
    debugConsoleWindow.loadFile(
      path.join(__dirname, "../src/debug-console.html")
    );
  }

  debugConsoleWindow.on("closed", () => {
    debugConsoleWindow = null;
  });

  return debugConsoleWindow;
}

/**
 * Send log to debug console window
 */
export function sendToDebugConsole(
  level: string,
  message: string,
  args: unknown[] = [],
  windowId?: number
): void {
  if (debugConsoleWindow && !debugConsoleWindow.isDestroyed()) {
    const windowInfo = windowId
      ? {
          id: windowId,
          name: windowRegistry.getName(windowId),
          color: windowRegistry.getColor(windowId),
        }
      : { id: 0, name: "Main", color: "#58a6ff" };

    debugConsoleWindow.webContents.send("debug:log", {
      level,
      message,
      args,
      window: windowInfo,
    });
  }
}

/**
 * Debug log object with all log levels
 */
export const debugLog = {
  info: (message: string, ...args: unknown[]) => {
    if (isDebugMode) {
      log.info(`ℹ️  ${message}`, ...args);
      sendToDebugConsole("info", message, args);
    }
  },

  success: (message: string, ...args: unknown[]) => {
    if (isDebugMode) {
      log.info(`✅ ${message}`, ...args);
      sendToDebugConsole("success", message, args);
    }
  },

  warn: (message: string, ...args: unknown[]) => {
    if (isDebugMode) {
      log.warn(`⚠️  ${message}`, ...args);
      sendToDebugConsole("warn", message, args);
    }
  },

  error: (message: string, ...args: unknown[]) => {
    if (isDebugMode) {
      log.error(`❌ ${message}`, ...args);
      sendToDebugConsole("error", message, args);
    }
  },

  debug: (message: string, ...args: unknown[]) => {
    if (isDebugMode) {
      log.debug(`🔍 ${message}`, ...args);
      sendToDebugConsole("debug", message, args);
    }
  },

  route: (message: string, ...args: unknown[]) => {
    if (isDebugMode) {
      log.info(`🧭 [ROUTE] ${message}`, ...args);
      sendToDebugConsole("route", message, args);
    }
  },

  ipc: (message: string, ...args: unknown[]) => {
    if (isDebugMode) {
      log.debug(`📡 [IPC] ${message}`, ...args);
      sendToDebugConsole("ipc", message, args);
    }
  },

  updater: (message: string, ...args: unknown[]) => {
    if (isDebugMode) {
      log.info(`🔄 [UPDATER] ${message}`, ...args);
      sendToDebugConsole("updater", message, args);
    }
  },

  perf: (message: string, ...args: unknown[]) => {
    if (isDebugMode) {
      log.debug(`⚡ [PERF] ${message}`, ...args);
      sendToDebugConsole("perf", message, args);
    }
  },

  network: (message: string, ...args: unknown[]) => {
    if (isDebugMode) {
      log.debug(`🌐 [NETWORK] ${message}`, ...args);
      sendToDebugConsole("network", message, args);
    }
  },

  state: (message: string, ...args: unknown[]) => {
    if (isDebugMode) {
      log.debug(`📊 [STATE] ${message}`, ...args);
      sendToDebugConsole("state", message, args);
    }
  },

  lifecycle: (message: string, ...args: unknown[]) => {
    if (isDebugMode) {
      log.info(`🔃 [LIFECYCLE] ${message}`, ...args);
      sendToDebugConsole("lifecycle", message, args);
    }
  },
};
```

---

## 4. Debug Channels

Create `src/helpers/ipc/debug/debug-channels.ts`:

```typescript
export const DEBUG_CHANNELS = {
  LOG: "debug:log",
} as const;
```

---

## 5. Debug Context (Preload)

Create `src/helpers/ipc/debug/debug-context.ts`:

```typescript
import { contextBridge, ipcRenderer } from "electron";
import { DEBUG_CHANNELS } from "./debug-channels";

type DebugLogLevel =
  | "info"
  | "success"
  | "warn"
  | "error"
  | "debug"
  | "route"
  | "ipc"
  | "updater"
  | "perf"
  | "network"
  | "state"
  | "lifecycle";

/**
 * Expose debug logging API to renderer process
 */
export function exposeDebugContext(): void {
  contextBridge.exposeInMainWorld("debugAPI", {
    log: (level: DebugLogLevel, message: string, ...args: unknown[]) => {
      ipcRenderer.send(DEBUG_CHANNELS.LOG, { level, message, args });
    },

    info: (message: string, ...args: unknown[]) => {
      ipcRenderer.send(DEBUG_CHANNELS.LOG, { level: "info", message, args });
    },

    success: (message: string, ...args: unknown[]) => {
      ipcRenderer.send(DEBUG_CHANNELS.LOG, { level: "success", message, args });
    },

    warn: (message: string, ...args: unknown[]) => {
      ipcRenderer.send(DEBUG_CHANNELS.LOG, { level: "warn", message, args });
    },

    error: (message: string, ...args: unknown[]) => {
      ipcRenderer.send(DEBUG_CHANNELS.LOG, { level: "error", message, args });
    },

    debug: (message: string, ...args: unknown[]) => {
      ipcRenderer.send(DEBUG_CHANNELS.LOG, { level: "debug", message, args });
    },

    route: (message: string, ...args: unknown[]) => {
      ipcRenderer.send(DEBUG_CHANNELS.LOG, { level: "route", message, args });
    },

    ipc: (message: string, ...args: unknown[]) => {
      ipcRenderer.send(DEBUG_CHANNELS.LOG, { level: "ipc", message, args });
    },

    updater: (message: string, ...args: unknown[]) => {
      ipcRenderer.send(DEBUG_CHANNELS.LOG, { level: "updater", message, args });
    },

    perf: (message: string, ...args: unknown[]) => {
      ipcRenderer.send(DEBUG_CHANNELS.LOG, { level: "perf", message, args });
    },

    network: (message: string, ...args: unknown[]) => {
      ipcRenderer.send(DEBUG_CHANNELS.LOG, { level: "network", message, args });
    },

    state: (message: string, ...args: unknown[]) => {
      ipcRenderer.send(DEBUG_CHANNELS.LOG, { level: "state", message, args });
    },

    lifecycle: (message: string, ...args: unknown[]) => {
      ipcRenderer.send(DEBUG_CHANNELS.LOG, { level: "lifecycle", message, args });
    },
  });
}
```

---

## 6. Debug Listeners (Main Process)

Create `src/helpers/ipc/debug/debug-listeners.ts`:

```typescript
import { BrowserWindow, ipcMain } from "electron";
import log from "electron-log";
import { DEBUG_CHANNELS } from "./debug-channels";
import { sendToDebugConsole, isDebugEnabled } from "../../debug-mode";

type DebugLogLevel =
  | "info"
  | "success"
  | "warn"
  | "error"
  | "debug"
  | "route"
  | "ipc"
  | "updater"
  | "perf"
  | "network"
  | "state"
  | "lifecycle";

// Emoji prefixes for each level
const LEVEL_PREFIXES: Record<DebugLogLevel, string> = {
  info: "ℹ️ ",
  success: "✅",
  warn: "⚠️ ",
  error: "❌",
  debug: "🔍",
  route: "🧭 [ROUTE]",
  ipc: "📡 [IPC]",
  updater: "🔄 [UPDATER]",
  perf: "⚡ [PERF]",
  network: "🌐 [NETWORK]",
  state: "📊 [STATE]",
  lifecycle: "🔃 [LIFECYCLE]",
};

/**
 * Register debug IPC listeners
 */
export function registerDebugListeners(_mainWindow: BrowserWindow): void {
  ipcMain.on(
    DEBUG_CHANNELS.LOG,
    (
      event,
      data: {
        level: DebugLogLevel;
        message: string;
        args: unknown[];
      }
    ) => {
      if (!isDebugEnabled()) return;

      const { level, message, args } = data;
      const windowId = BrowserWindow.fromWebContents(event.sender)?.id;

      const prefix = LEVEL_PREFIXES[level];
      const formattedMessage = `${prefix} [RENDERER] ${message}`;

      // Log to electron-log
      switch (level) {
        case "error":
          log.error(formattedMessage, ...args);
          break;
        case "warn":
          log.warn(formattedMessage, ...args);
          break;
        case "debug":
        case "ipc":
        case "perf":
        case "network":
        case "state":
          log.debug(formattedMessage, ...args);
          break;
        default:
          log.info(formattedMessage, ...args);
          break;
      }

      // Send to debug console with window info
      sendToDebugConsole(level, message, args, windowId);
    }
  );
}
```

---

## 7. Debug Logger (Renderer)

Create `src/helpers/debug-logger.ts`:

```typescript
/**
 * Debug logger for renderer process
 * Sends logs to main process for colored console output
 */
export const debugLog = {
  info: (message: string, ...args: unknown[]) => {
    if (window.debugAPI) {
      window.debugAPI.info(message, ...args);
    }
  },

  success: (message: string, ...args: unknown[]) => {
    if (window.debugAPI) {
      window.debugAPI.success(message, ...args);
    }
  },

  warn: (message: string, ...args: unknown[]) => {
    if (window.debugAPI) {
      window.debugAPI.warn(message, ...args);
    }
  },

  error: (message: string, ...args: unknown[]) => {
    if (window.debugAPI) {
      window.debugAPI.error(message, ...args);
    }
  },

  debug: (message: string, ...args: unknown[]) => {
    if (window.debugAPI) {
      window.debugAPI.debug(message, ...args);
    }
  },

  route: (message: string, ...args: unknown[]) => {
    if (window.debugAPI) {
      window.debugAPI.route(message, ...args);
    }
  },

  ipc: (message: string, ...args: unknown[]) => {
    if (window.debugAPI) {
      window.debugAPI.ipc(message, ...args);
    }
  },

  updater: (message: string, ...args: unknown[]) => {
    if (window.debugAPI) {
      window.debugAPI.updater(message, ...args);
    }
  },

  perf: (message: string, ...args: unknown[]) => {
    if (window.debugAPI) {
      window.debugAPI.perf(message, ...args);
    }
  },

  network: (message: string, ...args: unknown[]) => {
    if (window.debugAPI) {
      window.debugAPI.network(message, ...args);
    }
  },

  state: (message: string, ...args: unknown[]) => {
    if (window.debugAPI) {
      window.debugAPI.state(message, ...args);
    }
  },

  lifecycle: (message: string, ...args: unknown[]) => {
    if (window.debugAPI) {
      window.debugAPI.lifecycle(message, ...args);
    }
  },
};
```

---

## 8. Network Interceptor

Create `src/helpers/network-interceptor.ts`:

```typescript
/**
 * Network Interceptor
 * Intercepts fetch requests and sends them to the debug console.
 */

interface NetworkRequest {
  id: string;
  method: string;
  url: string;
  status: "pending" | "success" | "error";
  statusCode?: number;
  timing: number;
  size: number;
  startTime: number;
  error?: string;
}

let requestCounter = 0;

function generateRequestId(): string {
  return `req_${Date.now()}_${++requestCounter}`;
}

function sendNetworkEvent(request: NetworkRequest): void {
  if (window.debugAPI) {
    const statusEmoji = request.status === "success" ? "✅" : request.status === "error" ? "❌" : "⏳";
    const message = `${statusEmoji} ${request.method} ${request.url} ${request.statusCode ? `[${request.statusCode}]` : ""} ${request.timing}ms`;
    window.debugAPI.network(message, {
      id: request.id,
      method: request.method,
      url: request.url,
      status: request.status,
      statusCode: request.statusCode,
      timing: request.timing,
      size: request.size,
      error: request.error,
    });
  }

  window.dispatchEvent(
    new CustomEvent("debug:network", { detail: request })
  );
}

export function installNetworkInterceptor(): void {
  if ((window as unknown as { __networkInterceptorInstalled?: boolean }).__networkInterceptorInstalled) {
    return;
  }

  const originalFetch = window.fetch;

  window.fetch = async function (
    input: RequestInfo | URL,
    init?: RequestInit
  ): Promise<Response> {
    const requestId = generateRequestId();
    const startTime = performance.now();

    let url: string;
    let method: string;

    if (typeof input === "string") {
      url = input;
      method = init?.method || "GET";
    } else if (input instanceof URL) {
      url = input.toString();
      method = init?.method || "GET";
    } else if (input instanceof Request) {
      url = input.url;
      method = input.method;
    } else {
      url = String(input);
      method = init?.method || "GET";
    }

    const request: NetworkRequest = {
      id: requestId,
      method: method.toUpperCase(),
      url,
      status: "pending",
      timing: 0,
      size: 0,
      startTime,
    };

    sendNetworkEvent(request);

    try {
      const response = await originalFetch.call(window, input, init);
      const endTime = performance.now();

      const clonedResponse = response.clone();
      let size = 0;

      try {
        const blob = await clonedResponse.blob();
        size = blob.size;
      } catch {
        const contentLength = response.headers.get("content-length");
        if (contentLength) {
          size = parseInt(contentLength, 10);
        }
      }

      request.status = response.ok ? "success" : "error";
      request.statusCode = response.status;
      request.timing = Math.round(endTime - startTime);
      request.size = size;

      sendNetworkEvent(request);
      return response;
    } catch (error) {
      const endTime = performance.now();

      request.status = "error";
      request.timing = Math.round(endTime - startTime);
      request.error = error instanceof Error ? error.message : "Unknown error";

      sendNetworkEvent(request);
      throw error;
    }
  };

  (window as unknown as { __networkInterceptorInstalled: boolean }).__networkInterceptorInstalled = true;
}
```

---

## 9. Debug Console Preload

Create `src/debug-console-preload.ts`:

```typescript
import { ipcRenderer } from "electron";

interface WindowInfo {
  id: number;
  name: string;
  color: string;
}

interface DebugLogData {
  level: string;
  message: string;
  args: unknown[];
  window?: WindowInfo;
}

interface NetworkRequest {
  id: string;
  method: string;
  url: string;
  status: "pending" | "success" | "error";
  statusCode?: number;
  timing: number;
  size: number;
  error?: string;
}

ipcRenderer.on("debug:log", (_event, data: DebugLogData) => {
  window.dispatchEvent(
    new CustomEvent("log", { detail: data })
  );

  // If this is a network log, also dispatch a network event
  if (data.level === "network" && data.args && data.args.length > 0) {
    const networkData = data.args[0] as NetworkRequest;
    if (networkData && networkData.id) {
      window.dispatchEvent(
        new CustomEvent("network", { detail: networkData })
      );
    }
  }
});
```

---

## 10. Debug Console HTML

**IMPORTANT:** This file is ~1500 lines. **Copy the entire `src/debug-console.html` file directly from this template repository.**

However, here are the **CRITICAL SECTIONS** that must be included:

### 10.1 Tab Navigation HTML (Required)

Add this after the header, before any content panels:

```html
<!-- Tabs -->
<div id="tabs">
  <button class="tab-btn active" data-tab="console">
    <span class="tab-icon">📋</span>Console
  </button>
  <button class="tab-btn" data-tab="performance">
    <span class="tab-icon">⚡</span>Performance
  </button>
  <button class="tab-btn" data-tab="state">
    <span class="tab-icon">📊</span>State
  </button>
  <button class="tab-btn" data-tab="network">
    <span class="tab-icon">🌐</span>Network
  </button>
  <button class="tab-btn" data-tab="timeline">
    <span class="tab-icon">📈</span>Timeline
  </button>
</div>
```

### 10.2 Tab CSS (Required)

```css
/* Tabs */
#tabs {
  background: #161b22;
  border-bottom: 1px solid #30363d;
  display: flex;
  gap: 0;
  padding: 0 8px;
}

.tab-btn {
  background: transparent;
  border: none;
  border-bottom: 2px solid transparent;
  color: #8b949e;
  padding: 10px 16px;
  cursor: pointer;
  font-size: 12px;
  font-family: inherit;
  font-weight: 500;
  transition: all 0.2s;
}

.tab-btn:hover {
  color: #c9d1d9;
  background: rgba(255, 255, 255, 0.05);
}

.tab-btn.active {
  color: #58a6ff;
  border-bottom-color: #58a6ff;
}

/* Tab Content Panels */
.tab-panel {
  display: none;
  flex: 1;
  flex-direction: column;
  overflow: hidden;
}

.tab-panel.active {
  display: flex;
}
```

### 10.3 Tab Panels Structure (Required)

Each tab needs a panel with `id="panel-{tabname}"`:

```html
<!-- Console Tab -->
<div id="panel-console" class="tab-panel active">
  <!-- Console toolbar with filters -->
  <div id="console-toolbar">...</div>
  <!-- Console log output -->
  <div id="console">...</div>
  <!-- REPL input -->
  <div id="repl-container">...</div>
</div>

<!-- Performance Tab -->
<div id="panel-performance" class="tab-panel">
  <div id="perf-content">
    <!-- Memory metrics cards -->
    <!-- IPC statistics table -->
  </div>
</div>

<!-- State Tab -->
<div id="panel-state" class="tab-panel">
  <div id="state-content">
    <!-- localStorage section -->
    <!-- App config section -->
    <!-- Window state section -->
  </div>
</div>

<!-- Network Tab -->
<div id="panel-network" class="tab-panel">
  <div id="network-content">
    <div id="network-toolbar">...</div>
    <div id="network-list">...</div>
  </div>
</div>

<!-- Timeline Tab -->
<div id="panel-timeline" class="tab-panel">
  <div id="timeline-content">
    <div id="timeline-toolbar">...</div>
    <div id="timeline-view">...</div>
  </div>
</div>
```

### 10.4 Tab Switching JavaScript (Required)

```javascript
// Tab Navigation
document.getElementById('tabs').addEventListener('click', (e) => {
  if (e.target.classList.contains('tab-btn')) {
    // Remove active from all tabs and panels
    document.querySelectorAll('.tab-btn').forEach(btn => btn.classList.remove('active'));
    document.querySelectorAll('.tab-panel').forEach(panel => panel.classList.remove('active'));

    // Activate clicked tab and corresponding panel
    e.target.classList.add('active');
    const tabId = e.target.dataset.tab;
    document.getElementById(`panel-${tabId}`).classList.add('active');
  }
});
```

### 10.5 Performance Tab Content

```html
<div class="perf-section">
  <h3>⚡ System Metrics</h3>
  <div class="perf-grid">
    <div class="perf-card">
      <div class="perf-card-label">Heap Used</div>
      <div class="perf-card-value" id="perf-heap-used">0<span class="perf-card-unit">MB</span></div>
    </div>
    <div class="perf-card">
      <div class="perf-card-label">Heap Total</div>
      <div class="perf-card-value" id="perf-heap-total">0<span class="perf-card-unit">MB</span></div>
    </div>
    <div class="perf-card">
      <div class="perf-card-label">Uptime</div>
      <div class="perf-card-value" id="perf-uptime">0<span class="perf-card-unit">s</span></div>
    </div>
  </div>
</div>

<div class="perf-section">
  <h3>📡 IPC Statistics</h3>
  <table class="ipc-table">
    <thead>
      <tr><th>Channel</th><th>Calls</th><th>Avg Time</th><th>Last Call</th></tr>
    </thead>
    <tbody id="ipc-stats-body"></tbody>
  </table>
</div>
```

### 10.6 State Tab Content

```html
<div class="state-section">
  <div class="state-section-header" data-section="localStorage">
    <h3>💾 localStorage</h3>
  </div>
  <div class="state-section-content" id="state-localstorage"></div>
</div>

<div class="state-section">
  <div class="state-section-header" data-section="appConfig">
    <h3>⚙️ App Configuration</h3>
  </div>
  <div class="state-section-content" id="state-appconfig"></div>
</div>

<div class="state-section">
  <div class="state-section-header" data-section="windowState">
    <h3>🖼️ Window State</h3>
  </div>
  <div class="state-section-content" id="state-window"></div>
</div>
```

### 10.7 Network Tab Content

```html
<div id="network-toolbar">
  <button id="network-clear">🗑️ Clear</button>
  <span id="network-count">0 requests</span>
</div>
<div id="network-list">
  <div class="empty-state">
    <div class="empty-state-icon">🌐</div>
    <div class="empty-state-text">No network requests captured</div>
  </div>
</div>
```

### 10.8 Timeline Tab Content

```html
<div id="timeline-toolbar">
  <button id="timeline-clear">🗑️ Clear</button>
  <span>Events timeline</span>
</div>
<div id="timeline-view">
  <div class="empty-state">
    <div class="empty-state-icon">📈</div>
    <div class="empty-state-text">No timeline events recorded</div>
  </div>
</div>
```

---

The file contains:

- Complete CSS styling (GitHub dark theme)
- Tab navigation (Console, Performance, State, Network, Timeline)
- Console panel with filters and search
- Performance panel with memory metrics and IPC stats
- State panel for localStorage/config/window inspection
- Network panel for fetch request monitoring
- Timeline panel for event visualization
- REPL/Command palette
- Stats bar

**Key features to verify after copying:**
- **Tab switching works** (5 tabs visible at top)
- Log levels filter correctly (12 checkboxes)
- Window filter buttons appear dynamically
- REPL commands work (`help`, `clear`, `export`, `stats`, `filter:X`)
- Network tab updates with fetch requests
- Memory stats update every 2 seconds

---

## 11. Main Process Integration

In your `main.ts`, add:

```typescript
import { windowRegistry } from "./helpers/window-registry";
import {
  initializeDebugMode,
  createDebugConsole,
  debugLog
} from "./helpers/debug-mode";
import { registerDebugListeners } from "./helpers/ipc/debug/debug-listeners";

// At app startup:
const isDebug = initializeDebugMode();

// After creating main window:
windowRegistry.register(mainWindow, "Main");

// Register IPC listeners:
registerDebugListeners(mainWindow);

// After main window is ready:
if (isDebug) {
  createDebugConsole();
  debugLog.info("Application started in debug mode");
}
```

---

## 12. App Integration

In your renderer entry (`App.tsx` or similar):

```typescript
import { installNetworkInterceptor } from "./helpers/network-interceptor";

// Install before React renders
installNetworkInterceptor();
```

In your preload script, expose the debug context:

```typescript
import { exposeDebugContext } from "./helpers/ipc/debug/debug-context";

exposeDebugContext();
```

---

## Package.json Scripts

Add debug scripts:

```json
{
  "scripts": {
    "start:debug": "cross-env DEBUG=1 electron .",
    "start:debug:win": "set DEBUG=1 && electron ."
  }
}
```

---

## Vite Config (if using Vite)

Ensure debug console HTML is copied to dist:

```typescript
// In vite.config.ts, add a plugin to copy debug-console.html
{
  name: "copy-debug-console",
  writeBundle() {
    // Copy src/debug-console.html to dist/
  }
}
```

---

## Testing Checklist

- [ ] Run `pnpm start:debug`
- [ ] Debug console window opens
- [ ] Console tab shows logs
- [ ] All 12 log levels filter correctly
- [ ] Search works
- [ ] Window badges appear
- [ ] Performance tab shows memory metrics
- [ ] State tab shows localStorage
- [ ] Network tab shows fetch requests
- [ ] Timeline tab shows events
- [ ] REPL commands work (`help`)
- [ ] Export saves log file
- [ ] Clear button works
