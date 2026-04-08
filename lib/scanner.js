import { readdirSync, statSync, readFileSync, existsSync } from 'fs';
import { join } from 'path';
import { homedir } from 'os';

const CLAUDE_DIR = join(homedir(), '.claude');

// Pricing per million tokens (approximate, mid-2025 rates)
const PRICING = {
  opus:    { input: 15.00, output: 75.00 },
  sonnet:  { input:  3.00, output: 15.00 },
  haiku:   { input:  0.25, output:  1.25 },
  unknown: { input:  3.00, output: 15.00 },
};

function calcCost(model, inputTokens, outputTokens) {
  const p = PRICING[model] || PRICING.unknown;
  return (inputTokens / 1_000_000) * p.input + (outputTokens / 1_000_000) * p.output;
}

function detectModel(raw) {
  if (!raw) return 'unknown';
  const s = raw.toLowerCase();
  if (s.includes('opus'))   return 'opus';
  if (s.includes('sonnet')) return 'sonnet';
  if (s.includes('haiku'))  return 'haiku';
  return 'unknown';
}

function parseSessionFile(filePath) {
  let model = 'unknown';
  let turns = 0;
  let totalInput = 0;
  let totalOutput = 0;
  let cacheRead = 0;
  let cacheWrite = 0;
  let summary = '';
  let sessionId = '';

  try {
    const content = readFileSync(filePath, 'utf8');
    const lines = content.split('\n').filter(Boolean);

    for (const line of lines) {
      try {
        const entry = JSON.parse(line);

        // Grab session uuid if present
        if (entry.sessionId && !sessionId) sessionId = entry.sessionId;

        // Detect model
        if (entry.model && model === 'unknown') {
          model = detectModel(entry.model);
        }

        // Token usage
        if (entry.usage) {
          totalInput  += entry.usage.input_tokens  || 0;
          totalOutput += entry.usage.output_tokens || 0;
          cacheRead   += entry.usage.cache_read_input_tokens  || 0;
          cacheWrite  += entry.usage.cache_creation_input_tokens || 0;
        }
        // Also handle nested message.usage (some versions)
        if (entry.message?.usage) {
          totalInput  += entry.message.usage.input_tokens  || 0;
          totalOutput += entry.message.usage.output_tokens || 0;
          cacheRead   += entry.message.usage.cache_read_input_tokens  || 0;
          cacheWrite  += entry.message.usage.cache_creation_input_tokens || 0;
        }

        // Count assistant turns
        if (
          entry.type === 'assistant' ||
          entry.role === 'assistant' ||
          (entry.message && entry.message.role === 'assistant')
        ) {
          turns++;
        }

        // Grab first human message as a summary
        if (!summary) {
          const role = entry.role || entry.message?.role;
          const msgContent = entry.content || entry.message?.content;
          if (role === 'human' || role === 'user') {
            if (typeof msgContent === 'string') {
              summary = msgContent.slice(0, 120);
            } else if (Array.isArray(msgContent)) {
              const textPart = msgContent.find(p => p.type === 'text');
              if (textPart) summary = (textPart.text || '').slice(0, 120);
            }
          }
        }
      } catch {
        // skip malformed lines
      }
    }
  } catch {
    // unreadable file
  }

  return { model, turns, totalInput, totalOutput, cacheRead, cacheWrite, summary, sessionId };
}

export function scanSessions() {
  const projectsDir = join(CLAUDE_DIR, 'projects');
  if (!existsSync(projectsDir)) return [];

  const sessions = [];
  const now = Date.now();
  const DAY_MS    = 24 * 60 * 60 * 1000;
  const ACTIVE_MS =  5 * 60 * 1000;

  function walk(dir, projectSlug) {
    let entries;
    try {
      entries = readdirSync(dir, { withFileTypes: true });
    } catch {
      return;
    }

    for (const entry of entries) {
      const full = join(dir, entry.name);
      if (entry.isDirectory()) {
        // First level under projects/ is the project slug
        walk(full, projectSlug || entry.name);
      } else if (entry.name.endsWith('.jsonl')) {
        let stat;
        try { stat = statSync(full); } catch { continue; }

        const age = now - stat.mtimeMs;
        const parsed = parseSessionFile(full);
        const cost = calcCost(parsed.model, parsed.totalInput, parsed.totalOutput);

        sessions.push({
          id:          parsed.sessionId || entry.name.replace('.jsonl', ''),
          file:        full,
          project:     projectSlug || 'unknown',
          model:       parsed.model,
          turns:       parsed.turns,
          totalInput:  parsed.totalInput,
          totalOutput: parsed.totalOutput,
          cacheRead:   parsed.cacheRead,
          cacheWrite:  parsed.cacheWrite,
          cost,
          summary:     parsed.summary,
          size:        stat.size,
          created:     stat.birthtime,
          modified:    stat.mtime,
          isRecent:    age < DAY_MS,
          isActive:    age < ACTIVE_MS,
        });
      }
    }
  }

  walk(projectsDir, '');
  return sessions.sort((a, b) => b.modified - a.modified);
}

export function aggregateStats(sessions) {
  const now = Date.now();
  const DAY_MS = 24 * 60 * 60 * 1000;

  const today    = sessions.filter(s => (now - new Date(s.modified).getTime()) < DAY_MS);
  const active   = sessions.filter(s => s.isActive);
  const totalCost = sessions.reduce((sum, s) => sum + s.cost, 0);
  const todayCost = today.reduce((sum, s) => sum + s.cost, 0);
  const totalTokens  = sessions.reduce((sum, s) => sum + s.totalInput + s.totalOutput, 0);
  const todayTokens  = today.reduce((sum, s)    => sum + s.totalInput + s.totalOutput, 0);

  const modelCounts = { opus: 0, sonnet: 0, haiku: 0, unknown: 0 };
  for (const s of sessions) modelCounts[s.model] = (modelCounts[s.model] || 0) + 1;

  return {
    totalSessions:  sessions.length,
    todaySessions:  today.length,
    activeSessions: active.length,
    totalCost,
    todayCost,
    totalTokens,
    todayTokens,
    modelCounts,
    generatedAt: new Date().toISOString(),
  };
}
