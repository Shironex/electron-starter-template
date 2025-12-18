# Application Configuration Guide

This document describes the centralized application configuration system used in this Electron template.

## Overview

The application uses a **single source of truth** for all configuration values, located at `src/config/app.config.ts`. This eliminates scattered hardcoded values and provides:

- Type-safe configuration with TypeScript interfaces
- Runtime validation using Zod schemas
- Environment variable overrides for deployment flexibility
- Version management scripts for releases

## Quick Start

### 1. Update Your App Identity

Edit `src/config/app.config.ts` and update these values:

```typescript
export const APP_NAME = "Your App Name";
export const APP_ID = "com.yourcompany.yourapp";
export const PRODUCT_NAME = "Your App Name";
export const APP_VERSION = "1.0.0";
export const APP_DESCRIPTION = "Description of your app";
```

### 2. Sync to package.json

Run the sync script to update package.json:

```bash
pnpm run sync-config
```

### 3. Build Your App

```bash
pnpm run dist
```

## Configuration Values

### Application Identity

| Constant | Description | Used In |
|----------|-------------|---------|
| `APP_NAME` | Display name shown in UI | Window titles, notifications, taskbar |
| `APP_ID` | Unique app identifier | Windows notifications, system registration |
| `PRODUCT_NAME` | Product name for installers | NSIS installer, system app lists |
| `APP_VERSION` | Semantic version | About dialog, updates, package.json |
| `APP_DESCRIPTION` | App description | package.json, about dialogs |
| `HTML_TITLE` | Browser tab title | index.html title tag |

### Window Configuration

#### Main Window (`MAIN_WINDOW`)

```typescript
export const MAIN_WINDOW: MainWindowConfig = {
  title: APP_NAME,        // Window title
  width: 1400,            // Default width (pixels)
  height: 900,            // Default height (pixels)
  minWidth: 800,          // Minimum width (pixels)
  minHeight: 600,         // Minimum height (pixels)
  // maxWidth: undefined, // No maximum (optional)
  // maxHeight: undefined // No maximum (optional)
};
```

#### Debug Console (`DEBUG_CONSOLE`)

```typescript
export const DEBUG_CONSOLE: DebugConsoleConfig = {
  title: `${APP_NAME} - Debug Console`,
  width: 1000,
  height: 600,
  minWidth: 600,
  minHeight: 400,
  backgroundColor: "#0d1117",
};
```

### GitHub Configuration

For auto-updates and changelog history:

```typescript
export const GITHUB_CONFIG: GitHubConfig = {
  owner: "yourusername",  // GitHub username or org
  repo: "your-repo",      // Repository name
};
```

## Version Management

### Bump Version

Use the provided npm scripts to manage versions:

```bash
# Patch bump: 0.1.0 -> 0.1.1
pnpm run version:patch

# Minor bump: 0.1.0 -> 0.2.0
pnpm run version:minor

# Major bump: 0.1.0 -> 1.0.0
pnpm run version:major

# Set specific version
pnpm run version:set 2.0.0-beta.1
```

These scripts update both `package.json` and `src/config/app.config.ts` automatically.

### Sync Configuration

If you manually edit `package.json`, sync the config file:

```bash
pnpm run sync-config
```

### Validate Configuration

Check that your configuration is valid:

```bash
pnpm run validate-config
```

## Environment Overrides

You can override configuration values at runtime using environment variables:

| Variable | Overrides | Example |
|----------|-----------|---------|
| `APP_NAME` | Application name | `APP_NAME="My Custom App"` |
| `APP_ID` | Application ID | `APP_ID="com.custom.app"` |
| `DEBUG` | Enable debug mode | `DEBUG=1` |

### Using Overrides

```bash
# In development
APP_NAME="Dev Build" pnpm start

# In production (set in deployment environment)
export APP_NAME="Production App"
```

### Accessing Overridden Config

```typescript
import { getConfigWithEnvOverrides } from "@/config/app.config";

const config = getConfigWithEnvOverrides();
console.log(config.name); // Will use APP_NAME env var if set
```

## Type Definitions

### WindowSizeConfig

```typescript
interface WindowSizeConfig {
  width: number;
  height: number;
  minWidth?: number;
  minHeight?: number;
  maxWidth?: number;
  maxHeight?: number;
}
```

### MainWindowConfig

```typescript
interface MainWindowConfig extends WindowSizeConfig {
  title: string;
}
```

### DebugConsoleConfig

```typescript
interface DebugConsoleConfig extends WindowSizeConfig {
  title: string;
  backgroundColor: string;
}
```

### GitHubConfig

```typescript
interface GitHubConfig {
  owner: string;
  repo: string;
}
```

### AppConfiguration

```typescript
interface AppConfiguration {
  name: string;
  id: string;
  productName: string;
  version: string;
  description: string;
  htmlTitle: string;
  mainWindow: MainWindowConfig;
  debugConsole: DebugConsoleConfig;
  github: GitHubConfig;
}
```

## Validation

The configuration includes Zod schema validation. Validation runs automatically at app startup and will fail fast if configuration is invalid.

### Manual Validation

```typescript
import { validateAppConfig, safeValidateAppConfig } from "@/config/app.config";

// Throws on invalid config
try {
  const config = validateAppConfig();
  console.log("Valid:", config);
} catch (error) {
  console.error("Invalid:", error);
}

// Returns result object (doesn't throw)
const result = safeValidateAppConfig();
if (result.success) {
  console.log("Config:", result.data);
} else {
  console.error("Errors:", result.error.issues);
}
```

### Validation Rules

- `name`: Non-empty string
- `id`: Must match pattern `xxx.yyy.zzz` (reverse domain notation)
- `version`: Must be valid semver (e.g., `1.0.0`, `2.1.3-beta.1`)
- `mainWindow.width/height`: Positive integers
- `debugConsole.backgroundColor`: Valid hex color (`#RRGGBB`)

## Usage Examples

### Import Individual Values

```typescript
import { APP_NAME, APP_VERSION, MAIN_WINDOW } from "@/config/app.config";

console.log(`${APP_NAME} v${APP_VERSION}`);
console.log(`Window size: ${MAIN_WINDOW.width}x${MAIN_WINDOW.height}`);
```

### Import Complete Config

```typescript
import { APP_CONFIG } from "@/config/app.config";

console.log(APP_CONFIG.name);
console.log(APP_CONFIG.mainWindow.title);
console.log(APP_CONFIG.github.owner);
```

### In Main Process

```typescript
import { APP_NAME, APP_ID, MAIN_WINDOW } from "./config/app.config";

app.setName(APP_NAME);
app.setAppUserModelId(APP_ID);

const mainWindow = new BrowserWindow({
  width: MAIN_WINDOW.width,
  height: MAIN_WINDOW.height,
  minWidth: MAIN_WINDOW.minWidth,
  minHeight: MAIN_WINDOW.minHeight,
});
```

### In Renderer Process

```typescript
import { APP_VERSION, APP_NAME } from "@/config/app.config";

function AboutSection() {
  return (
    <div>
      <h1>{APP_NAME}</h1>
      <p>Version {APP_VERSION}</p>
    </div>
  );
}
```

## File Locations

| File | Purpose |
|------|---------|
| `src/config/app.config.ts` | Main configuration file |
| `package.json` | npm/electron-builder config (synced) |
| `scripts/version-bump.ts` | Version management script |

## Best Practices

1. **Always use config constants** - Never hardcode app name, version, or dimensions
2. **Run sync-config after package.json changes** - Keep files in sync
3. **Validate before release** - Run `pnpm run validate-config`
4. **Use version scripts** - Don't manually edit version numbers
5. **Test window constraints** - Verify min/max sizes work correctly

## Troubleshooting

### "Invalid app configuration" Error

The app will fail to start if configuration is invalid. Check:
- Version format is valid semver
- App ID matches `xxx.yyy.zzz` pattern
- Required string fields are not empty
- Window dimensions are positive numbers

### Config Not Updating in Renderer

If changes don't appear in the renderer:
1. Clear the Vite cache: `rm -rf node_modules/.vite`
2. Restart the dev server: `pnpm start`

### Version Mismatch

If version differs between config and package.json:
```bash
pnpm run sync-config
```
