#!/usr/bin/env node
/**
 * Cross-platform installer/uninstaller for Antigravity Effort Pill.
 *
 * Installs a self-contained native Sidecar into:
 *   ~/.gemini/config/plugins/antigravity-effort-pill
 * without modifying app.asar or defining custom agents.
 *
 * Usage:
 *   node install.mjs                     # install / upgrade
 *   node install.mjs --uninstall         # remove installed plugin
 *   node install.mjs --plugin-dir <dir>  # override destination directory (for testing)
 */

import { copyFileSync, existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { homedir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const __dirname = dirname(fileURLToPath(import.meta.url));
const PLUGIN_NAME = 'antigravity-effort-pill';
const SIDECAR_ID = 'effort-pill';

function parseNodeVersion(ver = process.versions.node) {
  const [major = 0, minor = 0] = String(ver).split('.').map(Number);
  return { major, minor };
}

export function assertSupportedNode(ver = process.versions.node) {
  const { major, minor } = parseNodeVersion(ver);
  if (major < 22 || (major === 22 && minor < 5)) {
    throw new Error(`Node.js >= 22.5.0 is required (for built-in WebSocket). Found v${ver}.`);
  }
}

export function parseArgs(argv = process.argv.slice(2)) {
  const opts = {
    uninstall: false,
    dryRun: false,
    pluginDir: join(homedir(), '.gemini', 'config', 'plugins', PLUGIN_NAME),
    nodeBin: process.execPath,
  };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === '--uninstall' || a === 'uninstall') {
      opts.uninstall = true;
    } else if (a === '--dry-run') {
      opts.dryRun = true;
    } else if (a === '--plugin-dir' && argv[i + 1]) {
      opts.pluginDir = resolve(argv[++i]);
    } else if (a === '--node' && argv[i + 1]) {
      opts.nodeBin = resolve(argv[++i]);
    } else if (a === '-h' || a === '--help') {
      opts.help = true;
    }
  }
  return opts;
}

export function installPlugin(opts = {}) {
  assertSupportedNode();
  const pkg = JSON.parse(readFileSync(join(__dirname, 'package.json'), 'utf8'));
  const pluginDir = resolve(opts.pluginDir || join(homedir(), '.gemini', 'config', 'plugins', PLUGIN_NAME));
  const sidecarDir = join(pluginDir, 'sidecars', SIDECAR_ID);
  const sidecarLibDir = join(sidecarDir, 'lib');
  const nodeBin = opts.nodeBin || process.execPath;

  const pluginJson = {
    name: PLUGIN_NAME,
    displayName: 'Thinking Effort Quick Pill',
    version: pkg.version,
    description:
      'Standalone native-styled Thinking Effort switcher pill (Low/Medium/High/XHigh) beside the Model Selector in Antigravity Desktop — stays usable even in Knowledge Work (Project 4K) mode.',
    author: { name: 'YL1N' },
    homepage: pkg.homepage,
    repository: pkg.repository?.url || '',
  };

  const sidecarJson = {
    display_name: 'Thinking Effort Quick Pill',
    description:
      'Injects a standalone native-styled Thinking Effort quick-switcher pill beside the Model Selector via read-only CDP without modifying app.asar.',
    command: nodeBin,
    args: ['index.mjs'],
    restart_policy: 'always',
  };

  const filesToCopy = [
    ['package.json', join(sidecarDir, 'package.json')],
    ['index.mjs', join(sidecarDir, 'index.mjs')],
    ['lib/effort.mjs', join(sidecarLibDir, 'effort.mjs')],
    ['lib/cdp.mjs', join(sidecarLibDir, 'cdp.mjs')],
    ['lib/injected.mjs', join(sidecarLibDir, 'injected.mjs')],
  ];

  if (!opts.dryRun) {
    mkdirSync(sidecarLibDir, { recursive: true });
    for (const [srcRel, destAbs] of filesToCopy) {
      copyFileSync(join(__dirname, srcRel), destAbs);
    }
    writeFileSync(join(pluginDir, 'plugin.json'), `${JSON.stringify(pluginJson, null, 2)}\n`, 'utf8');
    writeFileSync(join(sidecarDir, 'sidecar.json'), `${JSON.stringify(sidecarJson, null, 2)}\n`, 'utf8');
  }

  return {
    pluginDir,
    sidecarDir,
    nodeBin,
    version: pkg.version,
    files: filesToCopy.map(([, d]) => d),
  };
}

export function uninstallPlugin(opts = {}) {
  const pluginDir = resolve(opts.pluginDir || join(homedir(), '.gemini', 'config', 'plugins', PLUGIN_NAME));
  const existed = existsSync(pluginDir);
  if (!opts.dryRun && existed) {
    rmSync(pluginDir, { recursive: true, force: true });
  }
  return { pluginDir, removed: existed };
}

const isMain = process.argv[1] && pathToFileURL(resolve(process.argv[1])).href === import.meta.url;
if (isMain) {
  const opts = parseArgs();
  if (opts.help) {
    console.log('Usage: node install.mjs [--uninstall] [--dry-run] [--plugin-dir <dir>] [--node <bin>]');
    process.exit(0);
  }
  if (opts.uninstall) {
    const res = uninstallPlugin(opts);
    console.log(res.removed ? `[effort-pill] Removed ${res.pluginDir}` : `[effort-pill] Not installed at ${res.pluginDir}`);
  } else {
    const res = installPlugin(opts);
    console.log(`[effort-pill] Installed v${res.version} to ${res.pluginDir}`);
    console.log(`[effort-pill] Sidecar runtime: ${res.nodeBin}`);
  }
}
