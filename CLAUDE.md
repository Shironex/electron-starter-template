# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project Overview

This is the **Electron Starter Template** - a production-ready template for building modern Electron applications with React 19, TypeScript, and comprehensive tooling. It serves as a starting point for new Electron projects.

**Key Features:**
- React 19 with Compiler for automatic optimization
- TypeScript with full type safety across processes
- shadcn-ui components with Tailwind CSS 4
- i18next internationalization (Polish/English template)
- TanStack Router with file-based routing
- Dark/light/system theme support
- Window state persistence (size, position, maximized state)
- Custom debug mode with separate console window
- Auto-updater via electron-builder + GitHub Releases
- Vitest + Playwright testing setup
- Well-structured IPC communication pattern
- Type-safe IPC schema

## Commands

### Development
- `pnpm start` - Start the app in development mode with Vite hot reload
- `pnpm run start:debug` - Start with debug mode (opens debug console window)
- `pnpm run start:debug:win` - Windows-specific debug mode command
- `pnpm run lint` - Run ESLint
- `pnpm run format` - Check formatting with Prettier
- `pnpm run format:write` - Format all code

### Testing
- `pnpm test` - Run Vitest unit tests once
- `pnpm run test:watch` - Run Vitest in watch mode
- `pnpm run test:unit` - Alias for test:watch
- `pnpm run test:e2e` - Run Playwright E2E tests (requires `dist:dir` first)
- `pnpm run test:all` - Run all tests

**IMPORTANT**: E2E tests require the app to be packaged first with `pnpm run dist:dir`.

### Building and Distribution
- `pnpm run build` - Build the app (no packaging)
- `pnpm run dist:dir` - Build and package without installer (fast, for testing)
- `pnpm run dist` - Build and create NSIS installer
- `pnpm run publish` - Build and publish to GitHub Releases (auto-update)

**Note**: Uses **electron-builder** with NSIS (not Electron Forge). Output goes to `release/`.

## Architecture

### Centralized App Configuration

**Location:** `src/config/app.config.ts`

This is the **single source of truth** for all app metadata:
- `APP_NAME` - Application display name (used in notifications, taskbar, i18n)
- `APP_ID` - Unique app identifier (Windows notification ID)
- `PRODUCT_NAME` - Product name (should match package.json)
- `MAIN_WINDOW` - Main window configuration (title, width, height)
- `DEBUG_CONSOLE` - Debug console configuration (title, dimensions, colors)
- `HTML_TITLE` - HTML page title

**Files that import from config:**
- `src/main.ts` - Uses APP_NAME, APP_ID, MAIN_WINDOW
- `src/helpers/debug-mode.ts` - Uses DEBUG_CONSOLE
- `src/localization/i18n.ts` - Uses APP_NAME for appName translation

**To customize:** Edit `src/config/app.config.ts` first, then update `package.json` to match.

### Electron Process Model

1. **Main Process** (`src/main.ts`)
   - Creates and manages BrowserWindow
   - Persists window state (size, position, maximized) via electron-window-state
   - Registers IPC listeners via `registerListeners()`
   - Dynamically imports React DevTools in development
   - Initializes auto-updater
   - Handles app lifecycle

2. **Preload Script** (`src/preload.ts`)
   - Runs in isolated context
   - Exposes IPC contexts via `exposeContexts()`
   - Uses `contextBridge` for security

3. **Renderer Process** (`src/renderer.ts`)
   - Entry point for React app
   - Renders `App.tsx` which provides routing

### IPC Communication Pattern

Centralized IPC structure in `src/helpers/ipc/`:

**Pattern for adding new IPC features:**
1. Create folder: `src/helpers/ipc/feature/`
2. Add `feature-channels.ts` with channel constants
3. Add `feature-context.ts` with contextBridge exposure
4. Add `feature-listeners.ts` with ipcMain handlers
5. Update `context-exposer.ts` and `listeners-register.ts`
6. Add TypeScript types to `src/types.d.ts`

**Current IPC Features:**
- `theme/` - Theme management (dark/light/system)
- `window/` - Window controls (minimize/maximize/close)
- `debug/` - Debug logging system

### Application Structure

**Core Components:**
- `BaseLayout.tsx` - Main layout with title bar and navbar
- `Navbar.tsx` - Navigation with active route highlighting
- `DragWindowRegion.tsx` - Custom draggable title bar
- `ToggleTheme.tsx` - Theme switcher component
- `LangToggle.tsx` - Language switcher component
- `SettingsModal.tsx` - Application settings UI

**Routes:**
- `/` - Welcome page showing template features

### Custom Title Bar

Uses hidden native title bar with custom window controls:
- Platform-specific handling (macOS: `hiddenInset`, Windows/Linux: `hidden`)
- Custom controls via IPC (`src/helpers/ipc/window/`)
- Draggable region component

### Theme System

- Light/dark/system modes
- Persistent storage via IPC
- oklch color space (Tailwind CSS 4)
- Smooth transitions
- `syncThemeWithLocal()` helper

### Internationalization

i18next with Polish and English:
- Configuration: `src/localization/i18n.ts`
- Helper: `updateAppLanguage()` in `language_helpers.ts`
- Minimal template translations provided

### Routing

TanStack Router with memory-based history:
- File-based routing in `src/routes/`
- Route tree auto-generated: `src/routeTree.gen.ts` (gitignored)
- Base layout in `__root.tsx`

### Auto-Update System

electron-updater + NSIS:
- Configuration: `src/helpers/updater/auto-updater.ts`
- Checks 3 seconds after start, then hourly
- Downloads in background
- Polish dialog by default
- Logs to `%APPDATA%\electron-app\logs/main.log`

**Publishing:**
1. Bump version in `package.json`
2. Update `repository.url`, `publish.owner/repo`
3. Run `pnpm run publish`
4. Publish draft GitHub release

### Debug Mode System

Comprehensive debug mode with separate console window:

**Components:**
1. `src/helpers/debug-mode.ts` - Main process debug system
2. `src/debug-console.html` - Standalone debug UI
3. `src/helpers/ipc/debug/` - IPC bridge
4. `src/helpers/debug-logger.ts` - Renderer logger

**Enable:**
- Development: `pnpm run start:debug`
- Production: `--debug` flag

**Features:**
- Separate console window
- Colored logs by category
- Auto-open DevTools
- Export logs

**Log Categories:**
- `info` - General information
- `success` - Successful operations
- `warn` - Warnings
- `error` - Errors
- `debug` - Debug information
- `route` - Navigation events
- `ipc` - IPC communication
- `updater` - Auto-updater events

**Debug Console Features:**
- Log level filters (show/hide by type)
- Real-time search with highlighting
- Auto-scroll toggle with automatic detection
- Memory usage monitor (heap used/total)
- Export logs to file
- Log rotation (max 10,000 entries)

### UI Components

- **shadcn-ui**: `src/components/ui/`
- **Tailwind CSS 4**: Utility-first with oklch colors
- **Lucide React**: Icon library
- **Geist & Tomorrow fonts**: Custom fonts

### Build System

Vite + vite-plugin-electron:
- Single config: `vite.config.mts`
- Main entry: `src/main.ts` → `dist-electron/main.js`
- Preload: `src/preload.ts` → `dist-electron/preload.js`
- Renderer: Vite build → `dist/`

### Testing

- **Vitest**: Unit tests with jsdom (`src/tests/unit/`)
- **Playwright**: E2E tests (`src/tests/e2e/`)
- **Coverage**: V8 provider

## Customizing the Template

Users should:
1. **Update `src/config/app.config.ts`** - Single source of truth for app identity
2. Read `TEMPLATE_SETUP.md` for full customization guide
3. Update `package.json` metadata to match config values
4. Replace `src/assets/icon.ico`
5. Add routes in `src/routes/`
6. Customize theme in `src/styles/global.css`

**IMPORTANT:** Always start with `src/config/app.config.ts` - it automatically updates window titles, app names, and debug console titles throughout the app.

## Adding shadcn-ui Components

```bash
npx shadcn@latest add [component-name]
```

Components added to `src/components/ui/` with config from `components.json`.

## Common Development Tasks

### Add New Route

1. Create `src/routes/page-name.tsx`
2. Export route with `createFileRoute()`
3. Add nav link in `Navbar.tsx` if needed

### Add New IPC Channel

1. Create `src/helpers/ipc/feature/` folder
2. Add channels, context, and listeners files
3. Register in `context-exposer.ts` and `listeners-register.ts`
4. Update `src/types.d.ts`

### Add Translation Key

1. Edit `src/localization/i18n.ts`
2. Add key to both `pl` and `en` translations
3. Use with `const { t } = useTranslation(); t('key')`

### Add Debug Log Category

1. Update `src/types.d.ts` DebugAPI interface
2. Update `src/helpers/debug-mode.ts` debugLog object
3. Update `src/helpers/debug-logger.ts`
4. Update `src/helpers/ipc/debug/debug-context.ts`
5. Update `src/helpers/ipc/debug/debug-listeners.ts`
6. Add styling to `src/debug-console.html`

## Important Notes

- **NOT using Electron Forge** - migrated to electron-builder
- **Context isolation enabled** - Always use contextBridge
- **No remote module** - Modern IPC only
- **React Compiler enabled** - Automatic optimization
- **File locking**: Close app before rebuilding

## Template Philosophy

This template provides:
- ✅ Complete infrastructure (routing, i18n, theming, IPC)
- ✅ Best practices and patterns
- ✅ Minimal example code
- ✅ Extensive documentation
- ✅ Ready for customization

**Goal**: Get started quickly with production-quality foundations.

