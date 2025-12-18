#!/usr/bin/env npx ts-node
/**
 * Version Bump Script
 *
 * This script synchronizes version numbers across the project:
 * - package.json (source of truth for npm/electron-builder)
 * - src/config/app.config.ts (runtime config)
 *
 * Usage:
 *   pnpm run version:patch   # 0.1.0 -> 0.1.1
 *   pnpm run version:minor   # 0.1.0 -> 0.2.0
 *   pnpm run version:major   # 0.1.0 -> 1.0.0
 *   pnpm run version:set 2.0.0  # Set specific version
 *   pnpm run sync-config     # Sync config from package.json without version change
 *
 * @module scripts/version-bump
 */

import * as fs from "fs";
import * as path from "path";

// File paths
const ROOT_DIR = path.resolve(__dirname, "..");
const PACKAGE_JSON_PATH = path.join(ROOT_DIR, "package.json");
const APP_CONFIG_PATH = path.join(ROOT_DIR, "src", "config", "app.config.ts");

// ANSI color codes for terminal output
const colors = {
  reset: "\x1b[0m",
  green: "\x1b[32m",
  yellow: "\x1b[33m",
  blue: "\x1b[34m",
  red: "\x1b[31m",
  cyan: "\x1b[36m",
};

/**
 * Parse semantic version string into components
 */
function parseVersion(version: string): { major: number; minor: number; patch: number; prerelease?: string } {
  const match = version.match(/^(\d+)\.(\d+)\.(\d+)(-[a-zA-Z0-9.]+)?$/);
  if (!match) {
    throw new Error(`Invalid version format: ${version}. Expected format: X.Y.Z or X.Y.Z-prerelease`);
  }
  return {
    major: parseInt(match[1], 10),
    minor: parseInt(match[2], 10),
    patch: parseInt(match[3], 10),
    prerelease: match[4]?.slice(1), // Remove leading hyphen
  };
}

/**
 * Format version components back to string
 */
function formatVersion(major: number, minor: number, patch: number, prerelease?: string): string {
  const base = `${major}.${minor}.${patch}`;
  return prerelease ? `${base}-${prerelease}` : base;
}

/**
 * Bump version based on type
 */
function bumpVersion(currentVersion: string, bumpType: "major" | "minor" | "patch"): string {
  const { major, minor, patch } = parseVersion(currentVersion);

  switch (bumpType) {
    case "major":
      return formatVersion(major + 1, 0, 0);
    case "minor":
      return formatVersion(major, minor + 1, 0);
    case "patch":
      return formatVersion(major, minor, patch + 1);
    default:
      throw new Error(`Invalid bump type: ${bumpType}`);
  }
}

/**
 * Read and parse package.json
 */
function readPackageJson(): Record<string, unknown> {
  const content = fs.readFileSync(PACKAGE_JSON_PATH, "utf-8");
  return JSON.parse(content);
}

/**
 * Write package.json with proper formatting
 */
function writePackageJson(data: Record<string, unknown>): void {
  const content = JSON.stringify(data, null, 2) + "\n";
  fs.writeFileSync(PACKAGE_JSON_PATH, content, "utf-8");
}

/**
 * Update version in app.config.ts
 */
function updateAppConfig(newVersion: string): void {
  let content = fs.readFileSync(APP_CONFIG_PATH, "utf-8");

  // Update APP_VERSION constant
  const versionRegex = /export const APP_VERSION = "[^"]+";/;
  if (!versionRegex.test(content)) {
    throw new Error("Could not find APP_VERSION in app.config.ts");
  }

  content = content.replace(versionRegex, `export const APP_VERSION = "${newVersion}";`);
  fs.writeFileSync(APP_CONFIG_PATH, content, "utf-8");
}

/**
 * Sync all config values from package.json to app.config.ts
 */
function syncConfig(packageJson: Record<string, unknown>): void {
  let content = fs.readFileSync(APP_CONFIG_PATH, "utf-8");

  // Sync version
  const version = packageJson.version as string;
  content = content.replace(
    /export const APP_VERSION = "[^"]+";/,
    `export const APP_VERSION = "${version}";`
  );

  // Sync app name (productName)
  const productName = (packageJson.productName as string) || (packageJson.name as string);
  content = content.replace(
    /export const APP_NAME = "[^"]+";/,
    `export const APP_NAME = "${productName}";`
  );
  content = content.replace(
    /export const PRODUCT_NAME = "[^"]+";/,
    `export const PRODUCT_NAME = "${productName}";`
  );

  // Sync app ID
  const build = packageJson.build as Record<string, unknown> | undefined;
  if (build?.appId) {
    content = content.replace(
      /export const APP_ID = "[^"]+";/,
      `export const APP_ID = "${build.appId}";`
    );
  }

  // Sync description
  if (packageJson.description) {
    content = content.replace(
      /export const APP_DESCRIPTION =\s*"[^"]+";/,
      `export const APP_DESCRIPTION =\n  "${packageJson.description}";`
    );
  }

  // Sync GitHub config from build.publish
  const publish = build?.publish as Record<string, unknown> | undefined;
  if (publish?.owner && publish?.repo) {
    content = content.replace(
      /export const GITHUB_CONFIG: GitHubConfig = \{[\s\S]*?owner: "[^"]+",[\s\S]*?repo: "[^"]+",[\s\S]*?\};/,
      `export const GITHUB_CONFIG: GitHubConfig = {\n  owner: "${publish.owner}",\n  repo: "${publish.repo}",\n};`
    );
  }

  fs.writeFileSync(APP_CONFIG_PATH, content, "utf-8");
}

/**
 * Print usage information
 */
function printUsage(): void {
  console.log(`
${colors.cyan}Version Bump Script${colors.reset}

${colors.yellow}Usage:${colors.reset}
  npx ts-node scripts/version-bump.ts <command> [version]

${colors.yellow}Commands:${colors.reset}
  patch              Bump patch version (0.1.0 -> 0.1.1)
  minor              Bump minor version (0.1.0 -> 0.2.0)
  major              Bump major version (0.1.0 -> 1.0.0)
  set <version>      Set specific version (e.g., 2.0.0, 1.0.0-beta.1)
  sync               Sync app.config.ts from package.json
  current            Show current version

${colors.yellow}Examples:${colors.reset}
  npx ts-node scripts/version-bump.ts patch
  npx ts-node scripts/version-bump.ts set 2.0.0-beta.1
  npx ts-node scripts/version-bump.ts sync
`);
}

/**
 * Main function
 */
function main(): void {
  const args = process.argv.slice(2);
  const command = args[0];

  if (!command || command === "help" || command === "--help" || command === "-h") {
    printUsage();
    process.exit(0);
  }

  try {
    const packageJson = readPackageJson();
    const currentVersion = packageJson.version as string;

    console.log(`${colors.blue}Current version:${colors.reset} ${currentVersion}`);

    let newVersion: string;

    switch (command) {
      case "current":
        console.log(`${colors.green}Version:${colors.reset} ${currentVersion}`);
        return;

      case "sync":
        console.log(`${colors.yellow}Syncing configuration from package.json...${colors.reset}`);
        syncConfig(packageJson);
        console.log(`${colors.green}Configuration synced successfully!${colors.reset}`);
        return;

      case "patch":
      case "minor":
      case "major":
        newVersion = bumpVersion(currentVersion, command);
        break;

      case "set":
        if (!args[1]) {
          console.error(`${colors.red}Error: Please provide a version number${colors.reset}`);
          console.log(`Example: npx ts-node scripts/version-bump.ts set 2.0.0`);
          process.exit(1);
        }
        newVersion = args[1];
        // Validate the version format
        parseVersion(newVersion);
        break;

      default:
        console.error(`${colors.red}Unknown command: ${command}${colors.reset}`);
        printUsage();
        process.exit(1);
    }

    console.log(`${colors.yellow}Bumping version to:${colors.reset} ${newVersion}`);

    // Update package.json
    packageJson.version = newVersion;
    writePackageJson(packageJson);
    console.log(`${colors.green}Updated package.json${colors.reset}`);

    // Update app.config.ts
    updateAppConfig(newVersion);
    console.log(`${colors.green}Updated src/config/app.config.ts${colors.reset}`);

    console.log(`\n${colors.green}Version bump complete!${colors.reset}`);
    console.log(`${colors.blue}New version:${colors.reset} ${newVersion}`);
    console.log(`\n${colors.yellow}Next steps:${colors.reset}`);
    console.log(`  1. Review the changes: git diff`);
    console.log(`  2. Commit: git commit -am "chore: bump version to ${newVersion}"`);
    console.log(`  3. Tag: git tag v${newVersion}`);
    console.log(`  4. Build: pnpm run dist`);
  } catch (error) {
    console.error(`${colors.red}Error:${colors.reset}`, error instanceof Error ? error.message : error);
    process.exit(1);
  }
}

main();
