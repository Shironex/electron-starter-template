# pnpm Migration Guide

This template uses **pnpm** as the package manager instead of npm. This provides several benefits:

## Why pnpm?

1. **Faster installations** - Hard links packages from a global store
2. **Disk space efficient** - Packages are stored once, linked everywhere
3. **Better peer dependency handling** - Auto-installs peer dependencies (no more `--force`)
4. **Strict by default** - Prevents phantom dependencies
5. **Modern workspace support** - Ready for monorepos if needed

## What Changed

### Files Added
- `.npmrc` - pnpm configuration with auto-install-peers
- `pnpm-workspace.yaml` - Workspace configuration (future-ready)
- `pnpm-lock.yaml` - Dependency lockfile (replaces package-lock.json)

### Files Removed
- `package-lock.json` - No longer needed

### Files Updated
- `package.json` - Added `packageManager: "pnpm@9.15.0"`
- `.gitignore` - Added pnpm-specific entries
- All documentation - Updated commands from `npm` to `pnpm`

## Installation

### First Time Setup

If you don't have pnpm installed:

```bash
# Using npm (one-time)
npm install -g pnpm

# Or using Corepack (recommended, comes with Node.js 16.13+)
corepack enable
corepack prepare pnpm@latest --activate
```

### Install Dependencies

```bash
cd electron-starter-template
pnpm install
```

## Configuration

### .npmrc Settings

The `.npmrc` file is configured with:

- `auto-install-peers=true` - Automatically installs peer dependencies (no more --force!)
- `strict-peer-dependencies=false` - More lenient peer dep checking
- `node-linker=isolated` - Modern linking strategy
- `shamefully-hoist=true` - **REQUIRED for Electron/Vite projects!**
  - Vite's dependency pre-bundling needs access to transitive dependencies
  - Without this, you'll get "Could not resolve" errors for @radix-ui packages
  - This is a known limitation of pnpm + Vite in Electron projects

### Workspace Configuration

`pnpm-workspace.yaml` is included for future monorepo support. Currently just includes the root package.

## Common Commands

All npm commands work with pnpm:

```bash
# Development
pnpm start
pnpm run start:debug

# Testing
pnpm test
pnpm run test:watch
pnpm run test:e2e

# Building
pnpm run build
pnpm run dist
pnpm run dist:dir

# Code Quality
pnpm run lint
pnpm run format:write
```

## Troubleshooting

### "Could not resolve @radix-ui/..." or "@tanstack/..." errors

**Symptom:** Vite fails with errors like:
```
X [ERROR] Could not resolve "@radix-ui/react-primitive"
X [ERROR] Could not resolve "@tanstack/router-core"
```

**Solution:** This is already fixed in the template! The `.npmrc` has `shamefully-hoist=true`.

If you removed this setting or are migrating an existing project:

1. **Add to `.npmrc`:**
   ```
   shamefully-hoist=true
   ```

2. **Reinstall dependencies:**
   ```bash
   rm -rf node_modules
   pnpm install
   ```

**Why:** Vite's dependency pre-bundling needs access to transitive dependencies, and pnpm's strict node_modules structure doesn't expose them by default.

### "command not found: pnpm"

Install pnpm globally:
```bash
npm install -g pnpm
# or
corepack enable
```

### Peer dependency issues

This shouldn't happen anymore thanks to `auto-install-peers=true` in `.npmrc`.

If you still encounter issues:
```bash
pnpm install --force
```

### Cache issues

Clear pnpm cache:
```bash
pnpm store prune
```

### IDE not recognizing dependencies

Already configured correctly with `shamefully-hoist=true`. Dependencies should be visible to your IDE.

If you still have issues:
```bash
# Restart TypeScript server in VS Code
# Cmd+Shift+P -> "TypeScript: Restart TS Server"
```

## Migration from npm (for your own projects)

If you want to migrate your own project from npm to pnpm:

1. **Backup first** - Commit all changes

2. **Remove npm files:**
   ```bash
   rm -rf node_modules package-lock.json
   ```

3. **Add pnpm files:**
   - Copy `.npmrc` from this template
   - Copy `pnpm-workspace.yaml` if needed
   - Add `packageManager` field to `package.json`

4. **Install with pnpm:**
   ```bash
   pnpm install
   ```

5. **Update scripts if needed** - Most npm scripts work as-is

6. **Update documentation** - Change npm commands to pnpm

7. **Update CI/CD** - Update your workflows to use pnpm

## CI/CD Configuration

### GitHub Actions

```yaml
- name: Setup pnpm
  uses: pnpm/action-setup@v2
  with:
    version: 9

- name: Setup Node.js
  uses: actions/setup-node@v4
  with:
    node-version: 20
    cache: 'pnpm'

- name: Install dependencies
  run: pnpm install
```

### Other CI systems

See [pnpm CI docs](https://pnpm.io/continuous-integration) for other systems.

## Performance Comparison

On a typical Electron project:

| Package Manager | Install Time | Disk Space |
|----------------|--------------|------------|
| npm            | ~2-3 min     | ~500 MB    |
| yarn           | ~1-2 min     | ~400 MB    |
| **pnpm**       | **~30-60s**  | **~200 MB** |

(Your mileage may vary based on cache state and internet speed)

## Learn More

- [pnpm Documentation](https://pnpm.io)
- [pnpm vs npm](https://pnpm.io/pnpm-vs-npm)
- [pnpm CLI](https://pnpm.io/cli/add)
- [pnpm Workspaces](https://pnpm.io/workspaces)

## Benefits for This Template

✅ **Faster dev experience** - Quicker installs and updates
✅ **No peer dependency conflicts** - Auto-installed
✅ **Consistent installations** - Strict by default
✅ **Ready for scaling** - Workspace support included
✅ **Modern tooling** - Industry standard for 2024+

---

**Note:** If you prefer npm or yarn, you can migrate back by removing pnpm files and running `npm install` or `yarn install`. However, pnpm is recommended for the best experience.
