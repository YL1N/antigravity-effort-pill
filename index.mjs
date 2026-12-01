/**
 * Antigravity Effort Pill — Native Sidecar Entry Point
 */

import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { CdpInjectorController } from './lib/cdp.mjs';
import { buildInjectedScript } from './lib/injected.mjs';

const VERSION = '1.0.0';
const PID_FILE = path.join(os.homedir(), '.gemini', 'antigravity', 'plugin_data', 'antigravity-effort-pill', 'daemon.pid');

function claimSingleInstance() {
  try {
    fs.mkdirSync(path.dirname(PID_FILE), { recursive: true });
    if (fs.existsSync(PID_FILE)) {
      const prevPid = Number(fs.readFileSync(PID_FILE, 'utf8').trim());
      if (Number.isInteger(prevPid) && prevPid > 1 && prevPid !== process.pid) {
        try {
          process.kill(prevPid, 'SIGTERM');
        } catch {}
      }
    }
    fs.writeFileSync(PID_FILE, `${process.pid}\n`, 'utf8');
  } catch {}
}

function releasePidFile() {
  try {
    if (fs.existsSync(PID_FILE)) {
      const cur = Number(fs.readFileSync(PID_FILE, 'utf8').trim());
      if (cur === process.pid) fs.unlinkSync(PID_FILE);
    }
  } catch {}
}

export function startDaemon() {
  claimSingleInstance();
  console.log(`[effort-pill] Starting v${VERSION} (pid=${process.pid})`);
  const script = buildInjectedScript({ version: VERSION });
  const cdp = new CdpInjectorController({ script });

  cdp.poll();
  const interval = setInterval(() => cdp.poll(), 3000);

  const shutdown = () => {
    clearInterval(interval);
    cdp.stop();
    releasePidFile();
    process.exit(0);
  };
  process.on('SIGINT', shutdown);
  process.on('SIGTERM', shutdown);
  return { cdp, shutdown };
}

const isMain = process.argv[1] && pathToFileURL(path.resolve(process.argv[1])).href === import.meta.url;
if (isMain) {
  startDaemon();
}
