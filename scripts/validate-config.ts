#!/usr/bin/env node
/**
 * Configuration Validation Script
 *
 * Validates the application configuration using Zod schemas.
 * Use this script to ensure configuration is valid before building.
 *
 * Usage:
 *   pnpm run validate-config
 *
 * @module scripts/validate-config
 */

import * as fs from "fs";
import * as path from "path";

// ANSI color codes for terminal output
const colors = {
  reset: "\x1b[0m",
  green: "\x1b[32m",
  yellow: "\x1b[33m",
  blue: "\x1b[34m",
  red: "\x1b[31m",
  cyan: "\x1b[36m",
};

// File paths
const ROOT_DIR = path.resolve(__dirname, "..");
const APP_CONFIG_PATH = path.join(ROOT_DIR, "src", "config", "app.config.ts");
const PACKAGE_JSON_PATH = path.join(ROOT_DIR, "package.json");

/**
 * Simple semver regex for validation
 */
const semverRegex = /^\d+\.\d+\.\d+(-[a-zA-Z0-9.]+)?$/;

/**
 * App ID regex (reverse domain notation)
 */
const appIdRegex = /^[a-z]+\.[a-z]+\.[a-z]+$/i;

/**
 * Hex color regex
 */
const hexColorRegex = /^#[0-9A-Fa-f]{6}$/;

interface ValidationError {
  field: string;
  message: string;
  value?: unknown;
}

/**
 * Extract config values from app.config.ts using regex
 * This avoids ESM import issues with Zod
 */
function extractConfigFromSource(): Record<string, unknown> {
  const content = fs.readFileSync(APP_CONFIG_PATH, "utf-8");

  const extractString = (name: string): string | undefined => {
    const match = content.match(new RegExp(`export const ${name} = "([^"]+)";`));
    return match?.[1];
  };

  const extractNumber = (pattern: RegExp): number | undefined => {
    const match = content.match(pattern);
    return match ? parseInt(match[1], 10) : undefined;
  };

  return {
    APP_NAME: extractString("APP_NAME"),
    APP_ID: extractString("APP_ID"),
    PRODUCT_NAME: extractString("PRODUCT_NAME"),
    APP_VERSION: extractString("APP_VERSION"),
    HTML_TITLE: extractString("HTML_TITLE"),
    // Extract MAIN_WINDOW values
    MAIN_WINDOW_WIDTH: extractNumber(/MAIN_WINDOW[\s\S]*?width:\s*(\d+)/),
    MAIN_WINDOW_HEIGHT: extractNumber(/MAIN_WINDOW[\s\S]*?height:\s*(\d+)/),
    MAIN_WINDOW_MIN_WIDTH: extractNumber(/MAIN_WINDOW[\s\S]*?minWidth:\s*(\d+)/),
    MAIN_WINDOW_MIN_HEIGHT: extractNumber(/MAIN_WINDOW[\s\S]*?minHeight:\s*(\d+)/),
    // Extract DEBUG_CONSOLE values
    DEBUG_CONSOLE_WIDTH: extractNumber(/DEBUG_CONSOLE[\s\S]*?width:\s*(\d+)/),
    DEBUG_CONSOLE_HEIGHT: extractNumber(/DEBUG_CONSOLE[\s\S]*?height:\s*(\d+)/),
    DEBUG_CONSOLE_BG: content.match(/DEBUG_CONSOLE[\s\S]*?backgroundColor:\s*"([^"]+)"/)?.[1],
    // Extract GITHUB_CONFIG values
    GITHUB_OWNER: content.match(/GITHUB_CONFIG[\s\S]*?owner:\s*"([^"]+)"/)?.[1],
    GITHUB_REPO: content.match(/GITHUB_CONFIG[\s\S]*?repo:\s*"([^"]+)"/)?.[1],
  };
}

/**
 * Read package.json for comparison
 */
function readPackageJson(): Record<string, unknown> {
  const content = fs.readFileSync(PACKAGE_JSON_PATH, "utf-8");
  return JSON.parse(content);
}

/**
 * Validate the extracted configuration
 */
function validateConfig(config: Record<string, unknown>): ValidationError[] {
  const errors: ValidationError[] = [];

  // Validate required strings
  const requiredStrings = ["APP_NAME", "APP_ID", "PRODUCT_NAME", "APP_VERSION", "HTML_TITLE"];
  for (const field of requiredStrings) {
    if (!config[field] || typeof config[field] !== "string") {
      errors.push({ field, message: "Must be a non-empty string", value: config[field] });
    }
  }

  // Validate APP_ID format
  if (config.APP_ID && typeof config.APP_ID === "string" && !appIdRegex.test(config.APP_ID)) {
    errors.push({
      field: "APP_ID",
      message: "Must be in reverse domain notation (e.g., com.company.app)",
      value: config.APP_ID,
    });
  }

  // Validate APP_VERSION format
  if (config.APP_VERSION && typeof config.APP_VERSION === "string" && !semverRegex.test(config.APP_VERSION)) {
    errors.push({
      field: "APP_VERSION",
      message: "Must be valid semver (e.g., 1.0.0 or 1.0.0-beta.1)",
      value: config.APP_VERSION,
    });
  }

  // Validate window dimensions
  const dimensionFields = [
    "MAIN_WINDOW_WIDTH",
    "MAIN_WINDOW_HEIGHT",
    "MAIN_WINDOW_MIN_WIDTH",
    "MAIN_WINDOW_MIN_HEIGHT",
    "DEBUG_CONSOLE_WIDTH",
    "DEBUG_CONSOLE_HEIGHT",
  ];

  for (const field of dimensionFields) {
    const value = config[field];
    if (value !== undefined && (typeof value !== "number" || value <= 0 || !Number.isInteger(value))) {
      errors.push({ field, message: "Must be a positive integer", value });
    }
  }

  // Validate min dimensions are less than default
  if (
    config.MAIN_WINDOW_MIN_WIDTH &&
    config.MAIN_WINDOW_WIDTH &&
    (config.MAIN_WINDOW_MIN_WIDTH as number) > (config.MAIN_WINDOW_WIDTH as number)
  ) {
    errors.push({
      field: "MAIN_WINDOW_MIN_WIDTH",
      message: "minWidth should be less than or equal to width",
      value: config.MAIN_WINDOW_MIN_WIDTH,
    });
  }

  if (
    config.MAIN_WINDOW_MIN_HEIGHT &&
    config.MAIN_WINDOW_HEIGHT &&
    (config.MAIN_WINDOW_MIN_HEIGHT as number) > (config.MAIN_WINDOW_HEIGHT as number)
  ) {
    errors.push({
      field: "MAIN_WINDOW_MIN_HEIGHT",
      message: "minHeight should be less than or equal to height",
      value: config.MAIN_WINDOW_MIN_HEIGHT,
    });
  }

  // Validate background color
  if (config.DEBUG_CONSOLE_BG && typeof config.DEBUG_CONSOLE_BG === "string" && !hexColorRegex.test(config.DEBUG_CONSOLE_BG)) {
    errors.push({
      field: "DEBUG_CONSOLE.backgroundColor",
      message: "Must be a valid hex color (e.g., #0d1117)",
      value: config.DEBUG_CONSOLE_BG,
    });
  }

  // Validate GitHub config
  if (!config.GITHUB_OWNER || typeof config.GITHUB_OWNER !== "string") {
    errors.push({ field: "GITHUB_CONFIG.owner", message: "Must be a non-empty string", value: config.GITHUB_OWNER });
  }
  if (!config.GITHUB_REPO || typeof config.GITHUB_REPO !== "string") {
    errors.push({ field: "GITHUB_CONFIG.repo", message: "Must be a non-empty string", value: config.GITHUB_REPO });
  }

  return errors;
}

/**
 * Check if config is in sync with package.json
 */
function checkPackageJsonSync(config: Record<string, unknown>, packageJson: Record<string, unknown>): string[] {
  const warnings: string[] = [];

  if (config.APP_VERSION !== packageJson.version) {
    warnings.push(
      `Version mismatch: app.config.ts has "${config.APP_VERSION}" but package.json has "${packageJson.version}". Run 'pnpm run sync-config' to fix.`
    );
  }

  const productName = (packageJson.productName as string) || (packageJson.name as string);
  if (config.APP_NAME !== productName) {
    warnings.push(
      `Name mismatch: app.config.ts has "${config.APP_NAME}" but package.json has "${productName}". Run 'pnpm run sync-config' to fix.`
    );
  }

  const build = packageJson.build as Record<string, unknown> | undefined;
  if (build?.appId && config.APP_ID !== build.appId) {
    warnings.push(
      `App ID mismatch: app.config.ts has "${config.APP_ID}" but package.json has "${build.appId}". Run 'pnpm run sync-config' to fix.`
    );
  }

  return warnings;
}

/**
 * Main function
 */
function main(): void {
  console.log(`\n${colors.cyan}Validating Application Configuration${colors.reset}\n`);

  try {
    // Extract config values
    console.log(`${colors.blue}Reading config from:${colors.reset} ${APP_CONFIG_PATH}`);
    const config = extractConfigFromSource();

    // Validate
    console.log(`${colors.blue}Validating configuration...${colors.reset}\n`);
    const errors = validateConfig(config);

    if (errors.length > 0) {
      console.log(`${colors.red}Validation Errors:${colors.reset}\n`);
      for (const error of errors) {
        console.log(`  ${colors.red}✗${colors.reset} ${error.field}: ${error.message}`);
        if (error.value !== undefined) {
          console.log(`    Current value: ${JSON.stringify(error.value)}`);
        }
      }
      console.log("");
      process.exit(1);
    }

    console.log(`${colors.green}✓ All configuration values are valid${colors.reset}\n`);

    // Check sync with package.json
    console.log(`${colors.blue}Checking sync with package.json...${colors.reset}\n`);
    const packageJson = readPackageJson();
    const warnings = checkPackageJsonSync(config, packageJson);

    if (warnings.length > 0) {
      console.log(`${colors.yellow}Warnings:${colors.reset}\n`);
      for (const warning of warnings) {
        console.log(`  ${colors.yellow}⚠${colors.reset} ${warning}`);
      }
      console.log("");
    } else {
      console.log(`${colors.green}✓ Configuration is in sync with package.json${colors.reset}\n`);
    }

    // Summary
    console.log(`${colors.cyan}Configuration Summary:${colors.reset}`);
    console.log(`  App Name:    ${config.APP_NAME}`);
    console.log(`  App ID:      ${config.APP_ID}`);
    console.log(`  Version:     ${config.APP_VERSION}`);
    console.log(`  Window Size: ${config.MAIN_WINDOW_WIDTH}x${config.MAIN_WINDOW_HEIGHT}`);
    console.log(`  Min Size:    ${config.MAIN_WINDOW_MIN_WIDTH}x${config.MAIN_WINDOW_MIN_HEIGHT}`);
    console.log(`  GitHub:      ${config.GITHUB_OWNER}/${config.GITHUB_REPO}`);
    console.log("");

    if (warnings.length > 0) {
      console.log(`${colors.yellow}Configuration valid with warnings${colors.reset}`);
      process.exit(0); // Exit success but with warnings
    }

    console.log(`${colors.green}Configuration is valid!${colors.reset}\n`);
  } catch (error) {
    console.error(`${colors.red}Error:${colors.reset}`, error instanceof Error ? error.message : error);
    process.exit(1);
  }
}

main();
