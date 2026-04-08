import { createServer } from 'http';
import { getDashboardHTML } from './template.js';
import { scanSessions, aggregateStats } from './scanner.js';

// Simple LRU-ish cache: refresh every 5s so rapid page loads feel instant
let sessionCache = null;
let cacheTime = 0;
const CACHE_TTL = 5_000;

function getCachedSessions() {
  if (!sessionCache || Date.now() - cacheTime > CACHE_TTL) {
    sessionCache = scanSessions();
    cacheTime = Date.now();
  }
  return sessionCache;
}

function invalidateCache() {
  sessionCache = null;
  cacheTime = 0;
}

function respond(res, status, contentType, body) {
  const buf = typeof body === 'string' ? Buffer.from(body, 'utf8') : body;
  res.writeHead(status, {
    'Content-Type': contentType,
    'Content-Length': buf.length,
    'Cache-Control': 'no-cache, no-store',
    'X-Content-Type-Options': 'nosniff',
  });
  res.end(buf);
}

function jsonOK(res, data) {
  respond(res, 200, 'application/json; charset=utf-8', JSON.stringify(data));
}

function notFound(res) {
  respond(res, 404, 'text/plain', 'Not found');
}

function handleRequest(req, res) {
  // CORS headers for local dev convenience
  res.setHeader('Access-Control-Allow-Origin', '*');

  const url = new URL(req.url, 'http://localhost');
  const path = url.pathname;

  // ── Static dashboard ─────────────────────────────────────────────────────
  if (path === '/' || path === '/index.html') {
    return respond(res, 200, 'text/html; charset=utf-8', getDashboardHTML());
  }

  // ── API ───────────────────────────────────────────────────────────────────
  if (path === '/api/sessions') {
    const sessions = getCachedSessions();
    return jsonOK(res, sessions);
  }

  if (path.startsWith('/api/session/')) {
    const id = path.slice('/api/session/'.length);
    if (!id) return notFound(res);
    const sessions = getCachedSessions();
    const session = sessions.find(s => s.id === id);
    if (!session) return respond(res, 404, 'application/json', JSON.stringify({ error: 'session not found' }));
    return jsonOK(res, session);
  }

  if (path === '/api/stats') {
    const sessions = getCachedSessions();
    return jsonOK(res, aggregateStats(sessions));
  }

  if (path === '/api/refresh') {
    invalidateCache();
    return jsonOK(res, { ok: true });
  }

  if (path === '/api/health') {
    return jsonOK(res, { ok: true, pid: process.pid, uptime: process.uptime() });
  }

  notFound(res);
}

export function startServer(port, onListening) {
  const server = createServer((req, res) => {
    try {
      handleRequest(req, res);
    } catch (err) {
      console.error('[claude-dash] request error:', err);
      try {
        respond(res, 500, 'text/plain', 'Internal Server Error');
      } catch {}
    }
  });

  server.on('error', (err) => {
    if (err.code === 'EADDRINUSE') {
      console.error(\`[claude-dash] Port \${port} is already in use.\`);
      console.error(\`  Try: claude-dash --port \${port + 1}\`);
      process.exit(1);
    }
    throw err;
  });

  server.listen(port, '127.0.0.1', () => {
    onListening(port);
  });

  return server;
}
