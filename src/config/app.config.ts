/**
 * Centralized Application Configuration
 *
 * This is the SINGLE SOURCE OF TRUTH for all app metadata and settings.
 * All application identity, window dimensions, and constants should be defined here.
 *
 * ## Quick Start
 * 1. Update the values below to customize your app
 * 2. Run `pnpm run sync-config` to update package.json automatically
 * 3. Rebuild the app with `pnpm run build` or `pnpm run dist:dir`
 *
 * ## Environment Overrides
 * Set environment variables to override config values at runtime:
 * - APP_NAME: Override application display name
 * - APP_ID: Override application ID
 * - DEBUG: Enable debug mode ("1" or "true")
 *
 * @module config/app.config
 */

import { z } from "zod";

// =============================================================================
// TYPE DEFINITIONS
// =============================================================================

/**
 * Window dimension constraints configuration
 */
export interface WindowSizeConfig {
  /** Default window width in pixels */
  width: number;
  /** Default window height in pixels */
  height: number;
  /** Minimum window width in pixels */
  minWidth?: number;
  /** Minimum window height in pixels */
  minHeight?: number;
  /** Maximum window width in pixels (undefined = no limit) */
  maxWidth?: number;
  /** Maximum window height in pixels (undefined = no limit) */
  maxHeight?: number;
}

/**
 * Main window configuration
 */
export interface MainWindowConfig extends WindowSizeConfig {
  /** Window title displayed in title bar */
  title: string;
}

/**
 * Debug console window configuration
 */
export interface DebugConsoleConfig extends WindowSizeConfig {
  /** Window title for debug console */
  title: string;
  /** Background color (hex format) */
  backgroundColor: string;
}

/**
 * GitHub repository configuration for updates and changelogs
 */
export interface GitHubConfig {
  /** GitHub username or organization */
  owner: string;
  /** Repository name */
  repo: string;
}

/**
 * Complete application configuration type
 */
export interface AppConfiguration {
  /** Application display name (shown in title bars, notifications) */
  name: string;
  /** Application ID in reverse domain notation (e.g., com.company.app) */
  id: string;
  /** Product name for installers and system */
  productName: string;
  /** Semantic version string (e.g., "1.0.0") */
  version: string;
  /** Application description */
  description: string;
  /** HTML page title */
  htmlTitle: string;
  /** Main window configuration */
  mainWindow: MainWindowConfig;
  /** Debug console window configuration */
  debugConsole: DebugConsoleConfig;
  /** GitHub repository configuration */
  github: GitHubConfig;
}

// =============================================================================
// ZOD VALIDATION SCHEMAS
// =============================================================================

/**
 * Semantic version regex pattern
 * Matches: 0.1.0, 1.0.0, 2.1.3-beta.1, etc.
 */
const semverRegex = /^\d+\.\d+\.\d+(-[a-zA-Z0-9.]+)?$/;

const WindowSizeSchema = z.object({
  width: z.number().int().positive().describe("Default window width in pixels"),
  height: z.number().int().positive().describe("Default window height in pixels"),
  minWidth: z.number().int().positive().optional().describe("Minimum window width"),
  minHeight: z.number().int().positive().optional().describe("Minimum window height"),
  maxWidth: z.number().int().positive().optional().describe("Maximum window width"),
  maxHeight: z.number().int().positive().optional().describe("Maximum window height"),
});

const MainWindowSchema = WindowSizeSchema.extend({
  title: z.string().min(1).describe("Window title"),
});

const DebugConsoleSchema = WindowSizeSchema.extend({
  title: z.string().min(1).describe("Debug console title"),
  backgroundColor: z.string().regex(/^#[0-9A-Fa-f]{6}$/).describe("Background color in hex"),
});

const GitHubConfigSchema = z.object({
  owner: z.string().min(1).describe("GitHub username or organization"),
  repo: z.string().min(1).describe("Repository name"),
});

/**
 * Complete application configuration schema with validation
 */
export const AppConfigSchema = z.object({
  name: z.string().min(1).describe("Application display name"),
  id: z.string().regex(/^[a-z]+\.[a-z]+\.[a-z]+$/i).describe("App ID in reverse domain notation"),
  productName: z.string().min(1).describe("Product name for installers"),
  version: z.string().regex(semverRegex).describe("Semantic version string"),
  description: z.string().describe("Application description"),
  htmlTitle: z.string().min(1).describe("HTML page title"),
  mainWindow: MainWindowSchema,
  debugConsole: DebugConsoleSchema,
  github: GitHubConfigSchema,
});

// =============================================================================
// CONFIGURATION VALUES
// =============================================================================

/**
 * Application Display Name
 * Used in: window titles, i18n translations, notifications, taskbar
 */
export const APP_NAME = "Electron App";

/**
 * Application ID (reverse domain notation)
 * Used in: Windows notifications (appUserModelId), system registration
 * MUST match package.json's build.appId
 */
export const APP_ID = "com.yourcompany.yourapp";

/**
 * Product Name
 * Used in: installers, system app lists
 * MUST match package.json's productName
 */
export const PRODUCT_NAME = "Electron App";

/**
 * Application Version (Semantic Versioning)
 * Format: MAJOR.MINOR.PATCH[-prerelease]
 * MUST match package.json's version
 *
 * Use the version bump script to update:
 * - pnpm run version:patch  (0.1.0 -> 0.1.1)
 * - pnpm run version:minor  (0.1.0 -> 0.2.0)
 * - pnpm run version:major  (0.1.0 -> 1.0.0)
 */
export const APP_VERSION = "0.2.0";

/**
 * Application Description
 * Used in: package.json, about dialogs
 */
export const APP_DESCRIPTION =
  "A modern Electron starter template with React 19, TypeScript, shadcn-ui, i18next, TanStack Router, and comprehensive tooling";

/**
 * HTML Page Title
 * Used in: index.html <title> tag (for browser tab when running dev server)
 */
export const HTML_TITLE = "Electron Starter Template";

/**
 * Main Window Configuration
 * Defines default and constraint dimensions for the main application window
 */
export const MAIN_WINDOW: MainWindowConfig = {
  title: APP_NAME,
  width: 1400,
  height: 900,
  minWidth: 800,
  minHeight: 600,
  // maxWidth and maxHeight are undefined (no maximum limit)
};

/**
 * Debug Console Configuration
 * Defines dimensions and appearance for the debug console window
 */
export const DEBUG_CONSOLE: DebugConsoleConfig = {
  title: `${APP_NAME} - Debug Console`,
  width: 1000,
  height: 600,
  minWidth: 600,
  minHeight: 400,
  backgroundColor: "#0d1117",
};

/**
 * GitHub Repository Configuration
 * Used for: auto-updater, changelog history, release notes
 * MUST match package.json's build.publish section
 */
export const GITHUB_CONFIG: GitHubConfig = {
  owner: "yourusername",
  repo: "your-repo",
};

// =============================================================================
// COMBINED CONFIGURATION OBJECT
// =============================================================================

/**
 * Combined Application Configuration
 * Single source of truth for all app settings
 *
 * @example
 * ```ts
 * import { APP_CONFIG } from "@/config/app.config";
 *
 * console.log(APP_CONFIG.name);        // "Electron App"
 * console.log(APP_CONFIG.version);     // "0.1.0"
 * console.log(APP_CONFIG.mainWindow.width); // 1400
 * ```
 */
export const APP_CONFIG: AppConfiguration = {
  name: APP_NAME,
  id: APP_ID,
  productName: PRODUCT_NAME,
  version: APP_VERSION,
  description: APP_DESCRIPTION,
  htmlTitle: HTML_TITLE,
  mainWindow: MAIN_WINDOW,
  debugConsole: DEBUG_CONSOLE,
  github: GITHUB_CONFIG,
};

// =============================================================================
// VALIDATION & UTILITIES
// =============================================================================

/**
 * Validate the application configuration
 * Throws a ZodError if configuration is invalid
 *
 * @returns The validated configuration object
 * @throws {z.ZodError} If configuration validation fails
 *
 * @example
 * ```ts
 * try {
 *   const config = validateAppConfig();
 *   console.log("Config is valid:", config.name);
 * } catch (error) {
 *   console.error("Invalid config:", error);
 * }
 * ```
 */
export function validateAppConfig(): AppConfiguration {
  return AppConfigSchema.parse(APP_CONFIG);
}

/**
 * Safely validate the application configuration
 * Returns a result object instead of throwing
 *
 * @returns Object with success flag and either data or error
 *
 * @example
 * ```ts
 * const result = safeValidateAppConfig();
 * if (result.success) {
 *   console.log("Config:", result.data);
 * } else {
 *   console.error("Errors:", result.error.issues);
 * }
 * ```
 */
export function safeValidateAppConfig() {
  return AppConfigSchema.safeParse(APP_CONFIG);
}

/**
 * Get configuration with environment variable overrides
 * Allows runtime customization without code changes
 *
 * Supported environment variables:
 * - APP_NAME: Override application name
 * - APP_ID: Override application ID
 *
 * @returns Configuration with any environment overrides applied
 *
 * @example
 * ```ts
 * // With APP_NAME=MyCustomApp environment variable
 * const config = getConfigWithEnvOverrides();
 * console.log(config.name); // "MyCustomApp"
 * ```
 */
export function getConfigWithEnvOverrides(): AppConfiguration {
  const envOverrides: Partial<AppConfiguration> = {};

  // Check for environment variable overrides
  if (typeof process !== "undefined" && process.env) {
    if (process.env.APP_NAME) {
      envOverrides.name = process.env.APP_NAME;
    }
    if (process.env.APP_ID) {
      envOverrides.id = process.env.APP_ID;
    }
  }

  return {
    ...APP_CONFIG,
    ...envOverrides,
  };
}
