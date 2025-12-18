# IPC Factory Pattern

A unified factory pattern for Electron IPC (Inter-Process Communication) channel management. This module provides a centralized, type-safe approach to managing IPC channels between the main process and renderer process.

## Table of Contents

- [Overview](#overview)
- [Architecture](#architecture)
- [Quick Start](#quick-start)
- [Core Concepts](#core-concepts)
  - [Communication Patterns](#communication-patterns)
  - [Handler Groups](#handler-groups)
  - [Context APIs](#context-apis)
- [API Reference](#api-reference)
  - [IPCFactory](#ipcfactory)
  - [ContextFactory](#contextfactory)
  - [Type Definitions](#type-definitions)
- [Built-in Handler Groups](#built-in-handler-groups)
  - [Theme Handlers](#theme-handlers)
  - [Window Handlers](#window-handlers)
  - [Debug Handlers](#debug-handlers)
  - [Updater Handlers](#updater-handlers)
- [Usage Examples](#usage-examples)
  - [Basic Setup](#basic-setup)
  - [Adding a New Handler Group](#adding-a-new-handler-group)
  - [Custom Context APIs](#custom-context-apis)
  - [Event Subscriptions](#event-subscriptions)
- [Migration Guide](#migration-guide)
- [Best Practices](#best-practices)
- [Troubleshooting](#troubleshooting)

---

## Overview

The IPC Factory Pattern consolidates IPC channel management into a unified system that provides:

- **Centralized Registration**: Single entry point for all IPC handlers
- **Type Safety**: Full TypeScript support with strict typing
- **Dependency Injection**: Automatic injection of BrowserWindow and custom dependencies
- **Validation**: Built-in channel validation with detailed error messages
- **Consistent Patterns**: Standardized approach for all communication patterns
- **Easy Extension**: Simple process for adding new IPC channels

## Architecture

```
src/helpers/ipc/factory/
├── ipc-types.ts          # Core type definitions
├── ipc-factory.ts        # Main process factory (IPCFactory)
├── context-factory.ts    # Renderer context factory (ContextFactory)
├── index.ts              # Unified entry point & re-exports
├── handlers/
│   ├── theme.handler.ts  # Theme mode handlers
│   ├── window.handler.ts # Window control handlers
│   ├── debug.handler.ts  # Debug logging handlers
│   └── updater.handler.ts # Auto-updater handlers
└── README.md             # This documentation
```

### Process Flow

```
┌─────────────────────────────────────────────────────────────────┐
│                        Main Process                              │
│  ┌───────────────────────────────────────────────────────────┐  │
│  │                      IPCFactory                            │  │
│  │  ┌─────────────┐  ┌─────────────┐  ┌─────────────┐       │  │
│  │  │   Theme     │  │   Window    │  │   Updater   │  ...  │  │
│  │  │  Handlers   │  │  Handlers   │  │  Handlers   │       │  │
│  │  └─────────────┘  └─────────────┘  └─────────────┘       │  │
│  └───────────────────────────────────────────────────────────┘  │
│                              ▲                                   │
│                              │ ipcMain.handle / ipcMain.on       │
└──────────────────────────────│───────────────────────────────────┘
                               │
                         IPC Channels
                               │
┌──────────────────────────────│───────────────────────────────────┐
│                              ▼                                   │
│  ┌───────────────────────────────────────────────────────────┐  │
│  │                    ContextFactory                          │  │
│  │  ┌─────────────┐  ┌─────────────┐  ┌─────────────┐       │  │
│  │  │ themeMode   │  │ electron-   │  │ updaterAPI  │  ...  │  │
│  │  │   API       │  │  Window API │  │             │       │  │
│  │  └─────────────┘  └─────────────┘  └─────────────┘       │  │
│  └───────────────────────────────────────────────────────────┘  │
│                       Preload Script                             │
│                              │                                   │
│                    contextBridge.exposeInMainWorld               │
│                              ▼                                   │
│  ┌───────────────────────────────────────────────────────────┐  │
│  │  window.themeMode | window.electronWindow | window.updaterAPI │
│  └───────────────────────────────────────────────────────────┘  │
│                       Renderer Process                           │
└──────────────────────────────────────────────────────────────────┘
```

---

## Quick Start

### Main Process (main.ts)

```typescript
import { registerAllHandlers } from "./helpers/ipc/factory";

function createWindow() {
  const mainWindow = new BrowserWindow({
    // ... window options
    webPreferences: {
      preload: path.join(__dirname, "preload.js"),
      contextIsolation: true,
      nodeIntegration: false,
    },
  });

  // Register all IPC handlers with a single call
  registerAllHandlers({ mainWindow });
}
```

### Preload Script (preload.ts)

```typescript
import { exposeAllContexts } from "./helpers/ipc/factory";

// Expose all context APIs to the renderer
exposeAllContexts();
```

### Renderer Process (React/Vue/etc.)

```typescript
// Theme operations
const currentTheme = await window.themeMode.current();
await window.themeMode.toggle();
await window.themeMode.dark();

// Window operations
await window.electronWindow.minimize();
await window.electronWindow.maximize();
await window.electronWindow.close();

// Debug logging
window.debugAPI.info("Application started");
window.debugAPI.error("Something went wrong", errorDetails);

// Update events with cleanup
const unsubscribe = window.updaterAPI.onUpdateAvailable((info) => {
  console.log(`Update ${info.version} is available!`);
});

// Cleanup when component unmounts
unsubscribe();
```

---

## Core Concepts

### Communication Patterns

The factory supports three IPC communication patterns:

#### 1. Invoke Pattern (Request-Response)

Used for operations that return a result. The renderer invokes a channel and awaits the response.

```typescript
// Handler definition (main process)
const handler: IPCInvokeHandler<RequestType, ResponseType> = async (
  event,
  request,
  context
) => {
  return response; // Returned to renderer
};

// Renderer usage
const result = await window.api.someMethod(request);
```

**Use cases**: Getting theme state, fetching data, configuration queries

#### 2. Send Pattern (Fire-and-Forget)

Used for operations that don't need a response. The renderer sends a message without waiting.

```typescript
// Handler definition (main process)
const handler: IPCSendHandler<RequestType> = (event, request, context) => {
  // Process the request, no return value
};

// Renderer usage
window.api.someMethod(request); // Returns immediately
```

**Use cases**: Logging, analytics, triggering downloads

#### 3. Event Pattern (Main-to-Renderer Push)

Used for pushing events from main process to renderer. Renderer subscribes to events.

```typescript
// Main process sends event
sendUpdaterEvent(CHANNELS.UPDATE_AVAILABLE, updateInfo);

// Renderer subscribes
const unsubscribe = window.updaterAPI.onUpdateAvailable((info) => {
  console.log("Update available:", info);
});

// Cleanup
unsubscribe();
```

**Use cases**: Update notifications, download progress, state changes

### Handler Groups

Handler groups organize related IPC channels together. Each group contains:

- **ID**: Unique identifier (e.g., "theme", "window")
- **Name**: Human-readable name for documentation
- **Description**: What this group handles
- **Channels**: Array of channel configurations
- **Dependencies**: Required dependencies (e.g., mainWindow)

```typescript
const myHandlerGroup: IPCHandlerGroup = {
  id: "myFeature",
  name: "My Feature Handlers",
  description: "Handlers for my custom feature",
  channels: [
    /* channel configs */
  ],
  dependencies: {
    requiresMainWindow: true,
  },
};
```

### Context APIs

Context APIs define what methods are exposed to the renderer via `contextBridge.exposeInMainWorld`.

```typescript
const myContextConfig: ContextAPIConfig = {
  exposedName: "myAPI", // Becomes window.myAPI
  description: "API for my feature",
  methods: [
    {
      name: "doSomething",
      channel: "my-feature:do-something",
      pattern: "invoke",
      description: "Does something important",
    },
  ],
};
```

---

## API Reference

### IPCFactory

The main process factory for registering IPC handlers.

#### Constructor

```typescript
const factory = new IPCFactory({
  debug: true, // Enable debug logging
});
```

#### Methods

| Method | Description |
|--------|-------------|
| `registerGroup(group: IPCHandlerGroup)` | Register a handler group |
| `registerChannel(config, groupId)` | Register a single channel |
| `initialize(options)` | Initialize all registered handlers |
| `updateMainWindow(window)` | Update the main window reference |
| `validate()` | Validate all registered channels |
| `hasChannel(channel)` | Check if a channel is registered |
| `getChannels()` | Get all registered channel names |
| `getGroups()` | Get all registered group IDs |
| `getEventChannels()` | Get all event channel names |
| `isInitialized()` | Check if factory is initialized |
| `dispose()` | Remove all handlers and reset |

#### Example

```typescript
import { IPCFactory } from "./helpers/ipc/factory";

const factory = new IPCFactory({ debug: true });

// Register groups
factory.registerGroup(themeHandlerGroup);
factory.registerGroup(windowHandlerGroup);

// Initialize with dependencies
factory.initialize({
  mainWindow: browserWindow,
  customDependencies: {
    database: dbConnection,
  },
});

// Validate
const result = factory.validate();
if (!result.valid) {
  console.error("Validation errors:", result.errors);
}
```

### ContextFactory

The preload script factory for exposing context APIs.

#### Constructor

```typescript
const factory = new ContextFactory({
  debug: true, // Enable debug logging
});
```

#### Methods

| Method | Description |
|--------|-------------|
| `registerContext(config: ContextAPIConfig)` | Register a context API |
| `registerContexts(configs)` | Register multiple contexts |
| `exposeAll()` | Expose all registered contexts |
| `expose(name)` | Expose a single context by name |
| `hasContext(name)` | Check if a context is registered |
| `getContextNames()` | Get all registered context names |
| `getContextConfig(name)` | Get configuration for a context |
| `isExposed()` | Check if contexts have been exposed |

#### Helper Functions

```typescript
// Create method configurations
const toggle = invokeMethod("toggle", "theme:toggle", "Toggle theme");
const log = sendMethod("log", "debug:log", "Send log message");
const onUpdate = eventMethod("onUpdate", "updater:available", "Update events");

// Create context configuration
const config = defineContext(
  "themeMode",
  [toggle, current],
  "Theme mode API"
);

// Type-safe builder
interface MyAPI {
  doSomething: () => Promise<void>;
}

const context = createTypedContext<MyAPI>("myAPI")
  .describe("My custom API")
  .invoke("doSomething", "my:channel")
  .build();
```

### Type Definitions

#### Handler Types

```typescript
// Invoke handler (returns response)
type IPCInvokeHandler<TRequest, TResponse> = (
  event: IpcMainInvokeEvent,
  request: TRequest,
  context: IPCHandlerContext
) => TResponse | Promise<TResponse>;

// Send handler (no response)
type IPCSendHandler<TRequest> = (
  event: IpcMainEvent,
  request: TRequest,
  context: IPCHandlerContext
) => void;
```

#### Context Types

```typescript
// Handler context with injected dependencies
interface IPCHandlerContext {
  mainWindow?: BrowserWindow;
  getAllWindows: () => BrowserWindow[];
}

// Cleanup function for event subscriptions
type UnsubscribeFunction = () => void;
```

#### Channel Configuration Types

```typescript
// Invoke channel config
interface IPCInvokeChannelConfig<TRequest, TResponse> {
  channel: string;
  pattern: "invoke";
  description?: string;
  handler: IPCInvokeHandler<TRequest, TResponse>;
}

// Send channel config
interface IPCSendChannelConfig<TRequest> {
  channel: string;
  pattern: "send";
  description?: string;
  handler: IPCSendHandler<TRequest>;
}

// Event channel config
interface IPCEventChannelConfig<TPayload> {
  channel: string;
  pattern: "event";
  description?: string;
}
```

#### Error Types

```typescript
// Thrown when duplicate channel is registered
class DuplicateChannelError extends Error {
  channel: string;
  existingGroup: string;
  newGroup: string;
}

// Thrown when required dependency is missing
class MissingDependencyError extends Error {
  dependency: string;
  handlerGroup: string;
}
```

---

## Built-in Handler Groups

### Theme Handlers

Manage application theme (dark/light/system).

**Channels:**
| Channel | Pattern | Description |
|---------|---------|-------------|
| `theme-mode:current` | invoke | Get current theme mode |
| `theme-mode:toggle` | invoke | Toggle between dark/light |
| `theme-mode:dark` | invoke | Switch to dark mode |
| `theme-mode:light` | invoke | Switch to light mode |
| `theme-mode:system` | invoke | Use system theme |

**Renderer API (`window.themeMode`):**

```typescript
interface ThemeModeAPI {
  current: () => Promise<ThemeMode>; // "dark" | "light" | "system"
  toggle: () => Promise<boolean>; // Returns isDark
  dark: () => Promise<void>;
  light: () => Promise<void>;
  system: () => Promise<boolean>; // Returns isDark
}
```

**Example:**

```typescript
// Get current theme
const theme = await window.themeMode.current();
console.log(`Current theme: ${theme}`);

// Toggle theme
const isDark = await window.themeMode.toggle();
console.log(`Dark mode: ${isDark}`);

// Set specific theme
await window.themeMode.dark();
await window.themeMode.light();
await window.themeMode.system();
```

### Window Handlers

Control the main browser window.

**Channels:**
| Channel | Pattern | Description |
|---------|---------|-------------|
| `window:minimize` | invoke | Minimize window |
| `window:maximize` | invoke | Toggle maximize/restore |
| `window:close` | invoke | Close window |

**Renderer API (`window.electronWindow`):**

```typescript
interface ElectronWindowAPI {
  minimize: () => Promise<void>;
  maximize: () => Promise<void>; // Toggles maximize/restore
  close: () => Promise<void>;
}
```

**Example:**

```typescript
// Minimize to taskbar
await window.electronWindow.minimize();

// Toggle maximize state
await window.electronWindow.maximize();

// Close window (may trigger close confirmation)
await window.electronWindow.close();
```

### Debug Handlers

Route debug messages from renderer to main process.

**Channels:**
| Channel | Pattern | Description |
|---------|---------|-------------|
| `debug:log` | send | Send log message to main |

**Renderer API (`window.debugAPI`):**

```typescript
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
```

**Example:**

```typescript
// Different log levels
window.debugAPI.info("Application started");
window.debugAPI.warn("Deprecated API used", { api: "oldMethod" });
window.debugAPI.error("Failed to load data", error);
window.debugAPI.debug("Variable value:", someVar);

// Specialized logging
window.debugAPI.route("Navigating to /dashboard");
window.debugAPI.network("API request:", { url, method });
window.debugAPI.state("State changed:", newState);
window.debugAPI.perf("Render time:", duration);
```

### Updater Handlers

Manage application auto-updates.

**Command Channels (Renderer -> Main):**
| Channel | Pattern | Description |
|---------|---------|-------------|
| `updater:start-download` | send | Start downloading update |
| `updater:install-now` | send | Install update and restart |
| `updater:check-for-updates` | send | Manual update check |
| `updater:simulate-update` | send | [DEV] Simulate update available |
| `updater:simulate-download` | send | [DEV] Simulate download |

**Event Channels (Main -> Renderer):**
| Channel | Pattern | Payload |
|---------|---------|---------|
| `updater:checking-for-update` | event | void |
| `updater:update-available` | event | UpdateInfo |
| `updater:update-not-available` | event | UpdateNotAvailableInfo |
| `updater:download-progress` | event | DownloadProgress |
| `updater:update-downloaded` | event | UpdateInfo |
| `updater:update-error` | event | string |

**Renderer API (`window.updaterAPI`):**

```typescript
interface UpdaterAPI {
  // Commands
  startDownload: () => void;
  installNow: () => void;
  checkForUpdates: () => void;

  // DEV only
  _testShowUpdate: () => void;
  _testSimulateDownload: () => void;

  // Event subscriptions (return unsubscribe functions)
  onCheckingForUpdate: (callback: () => void) => UnsubscribeFunction;
  onUpdateAvailable: (callback: (info: UpdateInfo) => void) => UnsubscribeFunction;
  onUpdateNotAvailable: (callback: (info: UpdateNotAvailableInfo) => void) => UnsubscribeFunction;
  onDownloadProgress: (callback: (progress: DownloadProgress) => void) => UnsubscribeFunction;
  onUpdateDownloaded: (callback: (info: UpdateInfo) => void) => UnsubscribeFunction;
  onUpdateError: (callback: (error: string) => void) => UnsubscribeFunction;
}
```

**Example:**

```typescript
// React hook example
function useUpdater() {
  const [updateInfo, setUpdateInfo] = useState<UpdateInfo | null>(null);
  const [progress, setProgress] = useState<DownloadProgress | null>(null);

  useEffect(() => {
    // Subscribe to update events
    const unsubAvailable = window.updaterAPI.onUpdateAvailable((info) => {
      setUpdateInfo(info);
    });

    const unsubProgress = window.updaterAPI.onDownloadProgress((p) => {
      setProgress(p);
    });

    const unsubDownloaded = window.updaterAPI.onUpdateDownloaded((info) => {
      // Update downloaded, prompt user to install
      if (confirm(`Install update ${info.version}?`)) {
        window.updaterAPI.installNow();
      }
    });

    // Cleanup on unmount
    return () => {
      unsubAvailable();
      unsubProgress();
      unsubDownloaded();
    };
  }, []);

  return {
    updateInfo,
    progress,
    startDownload: () => window.updaterAPI.startDownload(),
    checkForUpdates: () => window.updaterAPI.checkForUpdates(),
  };
}
```

---

## Usage Examples

### Basic Setup

#### Minimal Setup

```typescript
// main.ts
import { registerAllHandlers } from "./helpers/ipc/factory";

function createWindow() {
  const mainWindow = new BrowserWindow({ /* ... */ });
  registerAllHandlers({ mainWindow });
}

// preload.ts
import { exposeAllContexts } from "./helpers/ipc/factory";
exposeAllContexts();
```

#### With Options

```typescript
// main.ts - Skip certain handlers
registerAllHandlers({
  mainWindow,
  skipGroups: ["updater"], // Don't register updater in dev
  debug: true,
});

// preload.ts - Skip certain contexts
exposeAllContexts({
  skipContexts: ["debugAPI"], // Don't expose debug in prod
});
```

### Adding a New Handler Group

#### Step 1: Create the Handler File

```typescript
// src/helpers/ipc/factory/handlers/notifications.handler.ts

import type {
  IPCHandlerGroup,
  IPCInvokeChannelConfig,
  IPCSendChannelConfig,
  IPCEventChannelConfig,
  ContextAPIConfig,
} from "../ipc-types";

// 1. Define channel constants
export const NOTIFICATION_CHANNELS = {
  SHOW: "notifications:show",
  DISMISS: "notifications:dismiss",
  DISMISSED: "notifications:dismissed", // Event
} as const;

// 2. Define payload types
interface NotificationPayload {
  title: string;
  body: string;
  type?: "info" | "warning" | "error";
}

// 3. Implement handlers
const handleShow: IPCSendChannelConfig<NotificationPayload>["handler"] = (
  event,
  payload,
  context
) => {
  const { Notification } = require("electron");
  new Notification({
    title: payload.title,
    body: payload.body,
  }).show();
};

const handleDismiss: IPCInvokeChannelConfig<string, boolean>["handler"] = (
  event,
  notificationId,
  context
) => {
  // Dismiss logic...
  return true;
};

// 4. Create channel configurations
const showChannel: IPCSendChannelConfig<NotificationPayload> = {
  channel: NOTIFICATION_CHANNELS.SHOW,
  pattern: "send",
  description: "Show a system notification",
  handler: handleShow,
};

const dismissChannel: IPCInvokeChannelConfig<string, boolean> = {
  channel: NOTIFICATION_CHANNELS.DISMISS,
  pattern: "invoke",
  description: "Dismiss a notification by ID",
  handler: handleDismiss,
};

const dismissedEvent: IPCEventChannelConfig<string> = {
  channel: NOTIFICATION_CHANNELS.DISMISSED,
  pattern: "event",
  description: "Fired when a notification is dismissed",
};

// 5. Create the handler group
export const notificationHandlerGroup: IPCHandlerGroup = {
  id: "notifications",
  name: "Notification Handlers",
  description: "System notification management",
  channels: [showChannel, dismissChannel, dismissedEvent],
  dependencies: {
    requiresMainWindow: false,
  },
};

// 6. Create the context config
export const notificationContextConfig: ContextAPIConfig = {
  exposedName: "notifications",
  description: "System notification API",
  methods: [
    {
      name: "show",
      channel: NOTIFICATION_CHANNELS.SHOW,
      pattern: "send",
      description: "Show a notification",
    },
    {
      name: "dismiss",
      channel: NOTIFICATION_CHANNELS.DISMISS,
      pattern: "invoke",
      description: "Dismiss a notification",
    },
    {
      name: "onDismissed",
      channel: NOTIFICATION_CHANNELS.DISMISSED,
      pattern: "event",
      description: "Subscribe to dismissal events",
    },
  ],
};

// 7. Define TypeScript interface for renderer
export interface NotificationsAPI {
  show: (payload: NotificationPayload) => void;
  dismiss: (id: string) => Promise<boolean>;
  onDismissed: (callback: (id: string) => void) => () => void;
}
```

#### Step 2: Register the Handler Group

```typescript
// Option A: Add to allHandlerGroups in index.ts
export const allHandlerGroups = [
  windowHandlerGroup,
  themeHandlerGroup,
  debugHandlerGroup,
  updaterHandlerGroup,
  notificationHandlerGroup, // Add here
] as const;

// Option B: Register manually in main.ts
import { ipcFactory } from "./helpers/ipc/factory";
import { notificationHandlerGroup } from "./helpers/ipc/factory/handlers/notifications.handler";

ipcFactory.registerGroup(notificationHandlerGroup);
```

#### Step 3: Expose the Context

```typescript
// Option A: Add to allContextConfigs in index.ts
export const allContextConfigs = [
  windowContextConfig,
  themeContextConfig,
  debugContextConfig,
  updaterContextConfig,
  notificationContextConfig, // Add here
] as const;

// Option B: Register manually in preload.ts
import { contextFactory } from "./helpers/ipc/factory";
import { notificationContextConfig } from "./helpers/ipc/factory/handlers/notifications.handler";

contextFactory.registerContext(notificationContextConfig);
```

#### Step 4: Add TypeScript Declaration

```typescript
// In your types file or index.ts
declare global {
  interface Window {
    notifications: NotificationsAPI;
  }
}
```

### Custom Context APIs

#### Using the ContextBuilder

```typescript
import { createTypedContext } from "./helpers/ipc/factory/context-factory";

interface FileSystemAPI {
  readFile: (path: string) => Promise<string>;
  writeFile: (path: string, content: string) => Promise<void>;
  onFileChanged: (callback: (path: string) => void) => () => void;
}

const fileSystemContext = createTypedContext<FileSystemAPI>("fileSystem")
  .describe("File system access API")
  .invoke("readFile", "fs:read", "Read a file")
  .invoke("writeFile", "fs:write", "Write a file")
  .on("onFileChanged", "fs:changed", "File change events")
  .build();

contextFactory.registerContext(fileSystemContext);
```

#### Using Helper Functions

```typescript
import {
  defineContext,
  invokeMethod,
  sendMethod,
  eventMethod,
} from "./helpers/ipc/factory/context-factory";

const clipboardContext = defineContext(
  "clipboard",
  [
    invokeMethod("read", "clipboard:read", "Read from clipboard"),
    invokeMethod("write", "clipboard:write", "Write to clipboard"),
    eventMethod("onChange", "clipboard:changed", "Clipboard change events"),
  ],
  "Clipboard access API"
);
```

### Event Subscriptions

#### React Component Example

```typescript
import { useEffect, useState } from "react";
import type { UpdateInfo, DownloadProgress } from "./helpers/ipc/factory";

function UpdateBanner() {
  const [update, setUpdate] = useState<UpdateInfo | null>(null);
  const [progress, setProgress] = useState<DownloadProgress | null>(null);
  const [isDownloading, setIsDownloading] = useState(false);

  useEffect(() => {
    // Subscribe to all update events
    const unsubscribers = [
      window.updaterAPI.onUpdateAvailable((info) => {
        setUpdate(info);
      }),

      window.updaterAPI.onDownloadProgress((p) => {
        setProgress(p);
        setIsDownloading(true);
      }),

      window.updaterAPI.onUpdateDownloaded((info) => {
        setIsDownloading(false);
        setUpdate(info);
      }),

      window.updaterAPI.onUpdateError((error) => {
        console.error("Update error:", error);
        setIsDownloading(false);
      }),
    ];

    // Cleanup all subscriptions on unmount
    return () => {
      unsubscribers.forEach((unsub) => unsub());
    };
  }, []);

  if (!update) return null;

  return (
    <div className="update-banner">
      <span>Update {update.version} available!</span>
      {isDownloading ? (
        <progress value={progress?.percent} max={100} />
      ) : (
        <button onClick={() => window.updaterAPI.startDownload()}>
          Download
        </button>
      )}
    </div>
  );
}
```

#### Vue Composable Example

```typescript
import { ref, onMounted, onUnmounted } from "vue";

export function useTheme() {
  const theme = ref<"dark" | "light" | "system">("system");

  onMounted(async () => {
    theme.value = await window.themeMode.current();
  });

  const toggle = async () => {
    await window.themeMode.toggle();
    theme.value = await window.themeMode.current();
  };

  const setDark = async () => {
    await window.themeMode.dark();
    theme.value = "dark";
  };

  const setLight = async () => {
    await window.themeMode.light();
    theme.value = "light";
  };

  const setSystem = async () => {
    await window.themeMode.system();
    theme.value = "system";
  };

  return { theme, toggle, setDark, setLight, setSystem };
}
```

---

## Migration Guide

### From Legacy Pattern

#### Before (Old Pattern)

```typescript
// listeners-register.ts
import { ipcMain } from "electron";
import { addThemeEventListeners } from "./theme/theme-listeners";
import { addWindowEventListeners } from "./window/window-listeners";

export default function registerListeners(mainWindow: BrowserWindow) {
  addThemeEventListeners();
  addWindowEventListeners(mainWindow);
}

// context-exposer.ts
import { contextBridge, ipcRenderer } from "electron";

export default function exposeContexts() {
  contextBridge.exposeInMainWorld("themeMode", {
    current: () => ipcRenderer.invoke("theme-mode:current"),
    toggle: () => ipcRenderer.invoke("theme-mode:toggle"),
  });
}
```

#### After (Factory Pattern)

```typescript
// main.ts
import { registerAllHandlers } from "./helpers/ipc/factory";

function createWindow() {
  const mainWindow = new BrowserWindow({ /* ... */ });
  registerAllHandlers({ mainWindow });
}

// preload.ts
import { exposeAllContexts } from "./helpers/ipc/factory";

exposeAllContexts();
```

### Gradual Migration

The factory pattern supports gradual migration through legacy compatibility functions:

```typescript
// These work but emit deprecation warnings
import { registerListeners, exposeContexts } from "./helpers/ipc/factory";

registerListeners(mainWindow); // Warns: Use registerAllHandlers()
exposeContexts(); // Warns: Use exposeAllContexts()
```

### Breaking Changes Checklist

1. **Import Paths**: Update imports from individual files to `./helpers/ipc/factory`
2. **Window APIs**: Ensure `window.themeMode`, `window.electronWindow`, etc. still match expected interfaces
3. **Event Cleanup**: Update components to properly unsubscribe from events
4. **Dependencies**: Ensure `mainWindow` is passed to `registerAllHandlers()`

---

## Best Practices

### 1. Always Use Constants for Channel Names

```typescript
// Good
export const CHANNELS = {
  MY_ACTION: "my-feature:action",
} as const;

// Bad
handler: { channel: "my-feature:action" } // Magic string
```

### 2. Clean Up Event Subscriptions

```typescript
// Good - Cleanup on unmount
useEffect(() => {
  const unsub = window.api.onEvent(handler);
  return () => unsub();
}, []);

// Bad - Memory leak
useEffect(() => {
  window.api.onEvent(handler); // Never cleaned up!
}, []);
```

### 3. Use Descriptive Handler Group IDs

```typescript
// Good
{ id: "notifications", name: "Notification Handlers" }

// Bad
{ id: "n", name: "N Handlers" }
```

### 4. Validate Before Production

```typescript
const result = ipcFactory.validate();
if (!result.valid) {
  throw new Error(`IPC validation failed: ${result.errors.join(", ")}`);
}
```

### 5. Type Your Context APIs

```typescript
// Define interface for full type safety
export interface MyAPI {
  doSomething: () => Promise<Result>;
}

// Declare global Window type
declare global {
  interface Window {
    myAPI: MyAPI;
  }
}
```

### 6. Group Related Channels

```typescript
// Good - One handler file per feature domain
handlers/
├── theme.handler.ts      // All theme-related channels
├── window.handler.ts     // All window-related channels
└── notifications.handler.ts // All notification-related channels

// Bad - Mixing unrelated channels
handlers/
└── misc.handler.ts       // Theme + Window + Notifications mixed
```

---

## Troubleshooting

### Common Issues

#### "Duplicate channel" Error

**Problem**: `DuplicateChannelError: Duplicate channel "my:channel" detected`

**Cause**: Same channel registered twice

**Solution**: Check for duplicate registrations:
```typescript
if (ipcFactory.hasChannel("my:channel")) {
  console.log("Channel already registered");
}
```

#### "Missing dependency" Error

**Problem**: `MissingDependencyError: Missing required dependency "mainWindow"`

**Cause**: Handler group requires mainWindow but it wasn't provided

**Solution**: Pass mainWindow to initialize:
```typescript
registerAllHandlers({ mainWindow }); // Not registerAllHandlers({})
```

#### Events Not Received in Renderer

**Problem**: `onUpdateAvailable` callback never fires

**Cause**: Usually missing event forwarding setup

**Solution**: Ensure auto-updater events are being forwarded:
```typescript
registerAllHandlers({
  mainWindow,
  setupUpdaterEvents: true, // Enable if not using initializeAutoUpdater()
});
```

#### TypeScript "Property does not exist on Window"

**Problem**: `Property 'myAPI' does not exist on type 'Window'`

**Solution**: Add global type declaration:
```typescript
declare global {
  interface Window {
    myAPI: MyAPIInterface;
  }
}
```

#### Context Not Exposed

**Problem**: `window.myAPI is undefined`

**Cause**: Context not registered or exposed

**Solution**: Check registration:
```typescript
// In preload
console.log("Registered contexts:", contextFactory.getContextNames());
contextFactory.exposeAll();
console.log("Contexts exposed:", contextFactory.isExposed());
```

### Debug Mode

Enable debug logging to troubleshoot issues:

```typescript
// Main process
const factory = new IPCFactory({ debug: true });
// or
registerAllHandlers({ mainWindow, debug: true });

// Preload
const contextFac = new ContextFactory({ debug: true });
```

This will log:
- Channel registrations
- Handler invocations
- Errors and warnings
- Validation results

### Validation

Run validation to catch configuration issues:

```typescript
const result = ipcFactory.validate();

console.log("Valid:", result.valid);
console.log("Errors:", result.errors);
console.log("Warnings:", result.warnings);

// Example output:
// Valid: false
// Errors: ["Channel 'bad-channel' should follow format 'namespace:action'"]
// Warnings: ["Event channel 'my:event' has no corresponding invoke channel"]
```

---

## License

This module is part of the Electron Starter Template. See the project LICENSE for details.
