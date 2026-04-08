#!/usr/bin/env node
import { startServer } from '../lib/server.js';
import { writeFileSync, readFileSync, existsSync, unlinkSync } from 'fs';
import { join } from 'path';
import { tmpdir, homedir } from 'os';
import { execSync, spawn } from 'child_process';

const PKG_NAME  = 'claude-dash';
const PID_FILE  = join(tmpdir(), `${PKG_NAME}.pid`);
const DEFAULT_PORT = 9222;

// ── Parse args ────────────────────────────────────────────────────────────────
const args = process.argv.slice(2);
const cmd  = args.find(a => !a.startsWith('-')) || 'start';

function getFlag(name, defaultVal) {
  const idx = args.indexOf(name);
  if (idx === -1) return defaultVal;
  return args[idx + 1] ?? defaultVal;
}

const port   = parseInt(getFlag('--port', DEFAULT_PORT), 10);
const noOpen = args.includes('--no-open');
const help   = args.includes('--help') || args.includes('-h');

// ── Help ──────────────────────────────────────────────────────────────────────
if (help) {
  console.log(`
  ${PKG_NAME} — Claude Code session dashboard

  Usage:
    claude-dash                   Start dashboard and open browser
    claude-dash --port 9222       Custom port (default ${DEFAULT_PORT})
    claude-dash --no-open         Start without opening browser
    claude-dash stop              Stop a running dashboard

  Options:
    --port <n>   HTTP port to listen on
    --no-open    Don't open browser automatically
    -h, --help   Show this help
`);
  process.exit(0);
}

// ── Stop command ──────────────────────────────────────────────────────────────
if (cmd === 'stop') {
  if (!existsSync(PID_FILE)) {
    console.log(`[${PKG_NAME}] No running instance found.`);
    process.exit(0);
  }
  let pid;
  try {
    pid = parseInt(readFileSync(PID_FILE, 'utf8').trim(), 10);
  } catch {
    console.error(`[${PKG_NAME}] Could not read PID file.`);
    process.exit(1);
  }
  try {
    process.kill(pid, 'SIGTERM');
    unlinkSync(PID_FILE);
    console.log(`[${PKG_NAME}] Stopped (PID ${pid}).`);
  } catch (err) {
    if (err.code === 'ESRCH') {
      // Process already gone
      try { unlinkSync(PID_FILE); } catch {}
      console.log(`[${PKG_NAME}] Process ${pid} was not running.`);
    } else {
      console.error(`[${PKG_NAME}] Failed to stop: ${err.message}`);
      process.exit(1);
    }
  }
  process.exit(0);
}

// ── Start command (default) ───────────────────────────────────────────────────
startServer(port, (listeningPort) => {
  const url = `http://localhost:${listeningPort}`;

  // Write PID for `stop` command
  try {
    writeFileSync(PID_FILE, String(process.pid), 'utf8');
  } catch {}

  console.log('');
  console.log(`  ⚡ Claude Code Dashboard`);
  console.log(`  ─────────────────────────`);
  console.log(`  Local:  ${url}`);
  console.log(`  PID:    ${process.pid}`);
  console.log(`  Stop:   claude-dash stop`);
  console.log('');

  if (!noOpen) {
    openBrowser(url);
  }
});

// Clean up PID file on exit
function cleanup() {
  try {
    const pid = parseInt(readFileSync(PID_FILE, 'utf8').trim(), 10);
    if (pid === process.pid) unlinkSync(PID_FILE);
  } catch {}
}

process.on('exit',    cleanup);
process.on('SIGINT',  () => { cleanup(); process.exit(0); });
process.on('SIGTERM', () => { cleanup(); process.exit(0); });

// ── Open browser ──────────────────────────────────────────────────────────────
function openBrowser(url) {
  try {
    const platform = process.platform;
    if (platform === 'darwin') {
      spawn('open', [url], { detached: true, stdio: 'ignore' }).unref();
    } else if (platform === 'win32') {
      spawn('cmd', ['/c', 'start', url], { detached: true, stdio: 'ignore' }).unref();
    } else {
      // Linux / WSL: try xdg-open, then sensible-browser, then wslview
      const browsers = ['xdg-open', 'sensible-browser', 'wslview'];
      for (const b of browsers) {
        try {
          execSync(`command -v ${b}`, { stdio: 'ignore' });
          spawn(b, [url], { detached: true, stdio: 'ignore' }).unref();
          break;
        } catch {}
      }
    }
  } catch {
    // Opening browser is best-effort; don't crash if it fails
  }
}
