export function getDashboardHTML() {
  return /* html */`<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Claude Code Dashboard</title>
  <style>
    *, *::before, *::after { box-sizing: border-box; margin: 0; padding: 0; }

    :root {
      --bg:       #0d1117;
      --surface:  #161b22;
      --border:   #21262d;
      --muted:    #8b949e;
      --text:     #c9d1d9;
      --bright:   #f0f6fc;
      --accent:   #1f6feb;
      --green:    #3fb950;
      --blue:     #58a6ff;
      --purple:   #bc8cff;
      --yellow:   #d29922;
      --red:      #f85149;
      --orange:   #e3b341;
    }

    html, body {
      height: 100%;
      background: var(--bg);
      color: var(--text);
      font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', system-ui, sans-serif;
      font-size: 14px;
      line-height: 1.5;
    }

    /* ── Layout ── */
    .app { display: flex; flex-direction: column; min-height: 100vh; }

    header {
      background: var(--surface);
      border-bottom: 1px solid var(--border);
      padding: 0 24px;
      height: 56px;
      display: flex;
      align-items: center;
      justify-content: space-between;
      position: sticky;
      top: 0;
      z-index: 100;
      gap: 16px;
    }

    .header-left {
      display: flex;
      align-items: center;
      gap: 12px;
    }

    .logo {
      width: 28px;
      height: 28px;
      border-radius: 6px;
      background: linear-gradient(135deg, var(--purple) 0%, var(--blue) 100%);
      display: flex;
      align-items: center;
      justify-content: center;
      font-size: 16px;
      flex-shrink: 0;
    }

    h1 {
      font-size: 15px;
      font-weight: 600;
      color: var(--bright);
      letter-spacing: -0.01em;
    }

    .header-right {
      display: flex;
      align-items: center;
      gap: 16px;
    }

    .clock {
      font-size: 13px;
      color: var(--muted);
      font-variant-numeric: tabular-nums;
      letter-spacing: 0.02em;
    }

    .refresh-indicator {
      display: flex;
      align-items: center;
      gap: 6px;
      font-size: 12px;
      color: var(--muted);
    }

    .refresh-dot {
      width: 6px;
      height: 6px;
      border-radius: 50%;
      background: var(--green);
      opacity: 0.5;
      transition: opacity 0.2s, transform 0.2s;
    }

    .refresh-dot.pulse {
      opacity: 1;
      transform: scale(1.3);
    }

    main { flex: 1; padding: 24px; max-width: 1400px; margin: 0 auto; width: 100%; }

    /* ── Stat cards ── */
    .stats-grid {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(200px, 1fr));
      gap: 16px;
      margin-bottom: 24px;
    }

    .card {
      background: var(--surface);
      border: 1px solid var(--border);
      border-radius: 10px;
      padding: 20px;
      transition: border-color 0.2s;
    }

    .card:hover { border-color: #30363d; }

    .card-label {
      font-size: 12px;
      font-weight: 500;
      color: var(--muted);
      text-transform: uppercase;
      letter-spacing: 0.06em;
      margin-bottom: 8px;
    }

    .card-value {
      font-size: 28px;
      font-weight: 700;
      color: var(--bright);
      line-height: 1;
      font-variant-numeric: tabular-nums;
      letter-spacing: -0.02em;
    }

    .card-sub {
      font-size: 12px;
      color: var(--muted);
      margin-top: 6px;
    }

    .card-icon {
      font-size: 20px;
      margin-bottom: 10px;
    }

    /* ── Section ── */
    .section {
      background: var(--surface);
      border: 1px solid var(--border);
      border-radius: 10px;
      overflow: hidden;
      margin-bottom: 24px;
    }

    .section-header {
      display: flex;
      align-items: center;
      justify-content: space-between;
      padding: 16px 20px;
      border-bottom: 1px solid var(--border);
    }

    .section-title {
      font-size: 14px;
      font-weight: 600;
      color: var(--bright);
      display: flex;
      align-items: center;
      gap: 8px;
    }

    .badge {
      background: #21262d;
      border: 1px solid var(--border);
      border-radius: 20px;
      padding: 1px 8px;
      font-size: 11px;
      font-weight: 600;
      color: var(--muted);
    }

    .filter-bar {
      display: flex;
      gap: 8px;
      align-items: center;
    }

    .filter-btn {
      background: transparent;
      border: 1px solid transparent;
      border-radius: 6px;
      padding: 4px 10px;
      font-size: 12px;
      color: var(--muted);
      cursor: pointer;
      transition: all 0.15s;
    }

    .filter-btn:hover { border-color: var(--border); color: var(--text); }
    .filter-btn.active {
      background: #1f6feb22;
      border-color: #1f6feb55;
      color: var(--blue);
    }

    /* ── Table ── */
    .table-wrap { overflow-x: auto; }

    table {
      width: 100%;
      border-collapse: collapse;
    }

    th {
      text-align: left;
      color: var(--muted);
      font-weight: 600;
      font-size: 12px;
      text-transform: uppercase;
      letter-spacing: 0.05em;
      padding: 10px 20px;
      border-bottom: 1px solid var(--border);
      white-space: nowrap;
      user-select: none;
    }

    th.sortable { cursor: pointer; }
    th.sortable:hover { color: var(--text); }
    th .sort-icon { margin-left: 4px; opacity: 0.4; }
    th.sort-asc  .sort-icon::after { content: ' ↑'; opacity: 1; }
    th.sort-desc .sort-icon::after { content: ' ↓'; opacity: 1; }

    td {
      padding: 12px 20px;
      border-bottom: 1px solid #161b2288;
      vertical-align: middle;
      white-space: nowrap;
    }

    tr:last-child td { border-bottom: none; }
    tr:hover td { background: #ffffff05; }

    /* ── Status dot ── */
    .status-cell { display: flex; align-items: center; gap: 8px; }

    .active-dot {
      width: 8px;
      height: 8px;
      border-radius: 50%;
      background: var(--green);
      display: inline-block;
      flex-shrink: 0;
      animation: pulse 2s ease-in-out infinite;
    }

    .idle-dot {
      width: 8px;
      height: 8px;
      border-radius: 50%;
      background: var(--muted);
      display: inline-block;
      flex-shrink: 0;
    }

    @keyframes pulse {
      0%, 100% { opacity: 1; box-shadow: 0 0 0 0 #3fb95066; }
      50%       { opacity: 0.7; box-shadow: 0 0 0 4px #3fb95000; }
    }

    .status-label {
      font-size: 12px;
      font-weight: 500;
    }

    .status-active { color: var(--green); }
    .status-idle   { color: var(--muted); }

    /* ── Model badges ── */
    .model-pill {
      display: inline-flex;
      align-items: center;
      gap: 5px;
      padding: 2px 8px;
      border-radius: 20px;
      font-size: 11px;
      font-weight: 600;
      letter-spacing: 0.03em;
    }

    .model-opus    { color: var(--purple); background: #bc8cff18; border: 1px solid #bc8cff30; }
    .model-sonnet  { color: var(--blue);   background: #58a6ff18; border: 1px solid #58a6ff30; }
    .model-haiku   { color: var(--green);  background: #3fb95018; border: 1px solid #3fb95030; }
    .model-unknown { color: var(--muted);  background: #8b949e12; border: 1px solid #8b949e25; }

    /* ── Numbers ── */
    .num { font-variant-numeric: tabular-nums; }
    .cost { color: var(--orange); font-weight: 500; }
    .cost.zero { color: var(--muted); }
    .tokens { color: var(--text); }

    /* ── Project name ── */
    .project-cell { max-width: 220px; }
    .project-name {
      font-weight: 500;
      color: var(--bright);
      overflow: hidden;
      text-overflow: ellipsis;
      white-space: nowrap;
    }

    .project-summary {
      font-size: 11px;
      color: var(--muted);
      overflow: hidden;
      text-overflow: ellipsis;
      white-space: nowrap;
      max-width: 200px;
      margin-top: 2px;
    }

    /* ── Empty state ── */
    .empty-state {
      text-align: center;
      padding: 60px 20px;
      color: var(--muted);
    }

    .empty-state .icon { font-size: 40px; margin-bottom: 12px; }
    .empty-state p { font-size: 14px; }

    /* ── Footer ── */
    footer {
      text-align: center;
      padding: 16px;
      font-size: 12px;
      color: var(--muted);
      border-top: 1px solid var(--border);
      background: var(--surface);
    }

    footer a { color: var(--blue); text-decoration: none; }
    footer a:hover { text-decoration: underline; }

    /* ── Skeleton loader ── */
    .skeleton {
      background: linear-gradient(90deg, #161b22 25%, #21262d 50%, #161b22 75%);
      background-size: 200% 100%;
      animation: shimmer 1.5s infinite;
      border-radius: 4px;
      display: inline-block;
    }

    @keyframes shimmer {
      0%   { background-position: 200% 0; }
      100% { background-position: -200% 0; }
    }

    /* ── Responsive ── */
    @media (max-width: 768px) {
      main { padding: 16px; }
      header { padding: 0 16px; }
      h1 { font-size: 13px; }
      .clock { display: none; }
      td, th { padding: 10px 12px; }
      .card-value { font-size: 22px; }
      .stats-grid { grid-template-columns: repeat(2, 1fr); }
    }

    @media (max-width: 480px) {
      .stats-grid { grid-template-columns: 1fr 1fr; gap: 10px; }
      .card { padding: 14px; }
    }
  </style>
</head>
<body>
<div class="app">
  <header>
    <div class="header-left">
      <div class="logo">⚡</div>
      <h1>Claude Code Dashboard</h1>
    </div>
    <div class="header-right">
      <div class="refresh-indicator">
        <div class="refresh-dot" id="refreshDot"></div>
        <span id="refreshLabel">live</span>
      </div>
      <div class="clock" id="clock"></div>
    </div>
  </header>

  <main>
    <!-- Stats cards -->
    <div class="stats-grid" id="statsGrid">
      <div class="card">
        <div class="card-icon">📋</div>
        <div class="card-label">Sessions Today</div>
        <div class="card-value skeleton" id="statToday" style="width:48px;height:28px;">&nbsp;</div>
        <div class="card-sub" id="statTodaySub">&nbsp;</div>
      </div>
      <div class="card">
        <div class="card-icon">🟢</div>
        <div class="card-label">Active Now</div>
        <div class="card-value skeleton" id="statActive" style="width:32px;height:28px;">&nbsp;</div>
        <div class="card-sub" id="statActiveSub">&nbsp;</div>
      </div>
      <div class="card">
        <div class="card-icon">💸</div>
        <div class="card-label">Cost Today</div>
        <div class="card-value skeleton" id="statCost" style="width:72px;height:28px;">&nbsp;</div>
        <div class="card-sub" id="statCostSub">&nbsp;</div>
      </div>
      <div class="card">
        <div class="card-icon">🔢</div>
        <div class="card-label">Tokens Today</div>
        <div class="card-value skeleton" id="statTokens" style="width:80px;height:28px;">&nbsp;</div>
        <div class="card-sub" id="statTokensSub">&nbsp;</div>
      </div>
    </div>

    <!-- Session table -->
    <div class="section">
      <div class="section-header">
        <div class="section-title">
          Sessions
          <span class="badge" id="sessionCount">–</span>
        </div>
        <div class="filter-bar">
          <button class="filter-btn active" data-filter="all"   onclick="setFilter('all')">All</button>
          <button class="filter-btn"        data-filter="active" onclick="setFilter('active')">Active</button>
          <button class="filter-btn"        data-filter="today"  onclick="setFilter('today')">Today</button>
        </div>
      </div>
      <div class="table-wrap">
        <table>
          <thead>
            <tr>
              <th>Project</th>
              <th class="sortable" onclick="sortBy('status')">Status<span class="sort-icon"></span></th>
              <th class="sortable" onclick="sortBy('model')">Model<span class="sort-icon"></span></th>
              <th class="sortable" onclick="sortBy('turns')">Turns<span class="sort-icon"></span></th>
              <th class="sortable" onclick="sortBy('tokens')">Tokens<span class="sort-icon"></span></th>
              <th class="sortable" onclick="sortBy('cost')">Cost<span class="sort-icon"></span></th>
              <th class="sortable" onclick="sortBy('modified')">Last Active<span class="sort-icon"></span></th>
            </tr>
          </thead>
          <tbody id="sessionTable">
            <tr>
              <td colspan="7">
                <div class="empty-state">
                  <div class="icon">⏳</div>
                  <p>Loading sessions…</p>
                </div>
              </td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>
  </main>

  <footer>
    claude-dash &mdash; <a href="https://github.com/JacobiusMakes/claude-dash" target="_blank">github.com/JacobiusMakes/claude-dash</a>
  </footer>
</div>

<script>
  // ── State ──────────────────────────────────────────────────────────────────
  let allSessions = [];
  let currentFilter = 'all';
  let sortKey = 'modified';
  let sortDir = 'desc';
  let refreshInterval = null;

  // ── Clock ──────────────────────────────────────────────────────────────────
  function updateClock() {
    const el = document.getElementById('clock');
    if (!el) return;
    const now = new Date();
    el.textContent = now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' });
  }
  setInterval(updateClock, 1000);
  updateClock();

  // ── Formatting helpers ─────────────────────────────────────────────────────
  function fmtTokens(n) {
    if (n >= 1_000_000) return (n / 1_000_000).toFixed(1) + 'M';
    if (n >= 1_000)     return (n / 1_000).toFixed(1) + 'K';
    return String(n);
  }

  function fmtCost(n) {
    if (n === 0) return '$0.00';
    if (n < 0.01) return '<$0.01';
    return '$' + n.toFixed(2);
  }

  function relTime(iso) {
    const ms = Date.now() - new Date(iso).getTime();
    const s = Math.floor(ms / 1000);
    if (s < 60)   return 'just now';
    const m = Math.floor(s / 60);
    if (m < 60)   return m + 'm ago';
    const h = Math.floor(m / 60);
    if (h < 24)   return h + 'h ago';
    const d = Math.floor(h / 24);
    return d + 'd ago';
  }

  function modelPill(model) {
    const labels = { opus: 'Opus', sonnet: 'Sonnet', haiku: 'Haiku', unknown: '?' };
    const icons  = { opus: '◆', sonnet: '◈', haiku: '◇', unknown: '·' };
    const cls    = 'model-' + (model || 'unknown');
    const lbl    = labels[model] || '?';
    const icon   = icons[model] || '·';
    return \`<span class="model-pill \${cls}">\${icon} \${lbl}</span>\`;
  }

  // ── Filter + sort ──────────────────────────────────────────────────────────
  function setFilter(f) {
    currentFilter = f;
    document.querySelectorAll('.filter-btn').forEach(b => {
      b.classList.toggle('active', b.dataset.filter === f);
    });
    renderTable();
  }

  function sortBy(key) {
    if (sortKey === key) {
      sortDir = sortDir === 'asc' ? 'desc' : 'asc';
    } else {
      sortKey = key;
      sortDir = 'desc';
    }
    document.querySelectorAll('th.sortable').forEach(th => {
      th.classList.remove('sort-asc', 'sort-desc');
    });
    const headerMap = { status: 1, model: 2, turns: 3, tokens: 4, cost: 5, modified: 6 };
    const idx = headerMap[key];
    if (idx !== undefined) {
      const ths = document.querySelectorAll('th');
      if (ths[idx]) {
        ths[idx].classList.add(sortDir === 'asc' ? 'sort-asc' : 'sort-desc');
      }
    }
    renderTable();
  }

  function getFilteredSorted() {
    const now = Date.now();
    const DAY = 24 * 60 * 60 * 1000;
    const ACT =  5 * 60 * 1000;

    let rows = allSessions.filter(s => {
      const age = now - new Date(s.modified).getTime();
      if (currentFilter === 'active') return age < ACT;
      if (currentFilter === 'today')  return age < DAY;
      return true;
    });

    rows = rows.slice().sort((a, b) => {
      let av, bv;
      switch (sortKey) {
        case 'status':   av = a.isActive ? 1 : 0;     bv = b.isActive ? 1 : 0; break;
        case 'model':    av = a.model;                 bv = b.model; break;
        case 'turns':    av = a.turns;                 bv = b.turns; break;
        case 'tokens':   av = a.totalInput + a.totalOutput; bv = b.totalInput + b.totalOutput; break;
        case 'cost':     av = a.cost;                  bv = b.cost; break;
        case 'modified': av = new Date(a.modified);    bv = new Date(b.modified); break;
        default:         av = new Date(a.modified);    bv = new Date(b.modified);
      }
      if (av < bv) return sortDir === 'asc' ? -1 : 1;
      if (av > bv) return sortDir === 'asc' ?  1 : -1;
      return 0;
    });

    return rows;
  }

  // ── Render ─────────────────────────────────────────────────────────────────
  function renderTable() {
    const tbody = document.getElementById('sessionTable');
    const rows  = getFilteredSorted();

    document.getElementById('sessionCount').textContent = rows.length;

    if (rows.length === 0) {
      tbody.innerHTML = \`<tr><td colspan="7">
        <div class="empty-state">
          <div class="icon">🔍</div>
          <p>No sessions found for this filter.</p>
        </div>
      </td></tr>\`;
      return;
    }

    tbody.innerHTML = rows.map(s => {
      const tokens = s.totalInput + s.totalOutput;
      const costClass = s.cost === 0 ? 'cost zero' : 'cost';
      const dot = s.isActive
        ? \`<span class="active-dot"></span>\`
        : \`<span class="idle-dot"></span>\`;
      const statusLabel = s.isActive
        ? \`<span class="status-label status-active">Active</span>\`
        : \`<span class="status-label status-idle">Idle</span>\`;
      const summary = s.summary
        ? \`<div class="project-summary" title="\${esc(s.summary)}">\${esc(s.summary)}</div>\`
        : '';

      return \`<tr>
        <td class="project-cell">
          <div class="project-name" title="\${esc(s.project)}">\${esc(decodeProject(s.project))}</div>
          \${summary}
        </td>
        <td><div class="status-cell">\${dot}\${statusLabel}</div></td>
        <td>\${modelPill(s.model)}</td>
        <td class="num">\${s.turns}</td>
        <td class="num tokens">\${fmtTokens(tokens)}</td>
        <td class="num \${costClass}">\${fmtCost(s.cost)}</td>
        <td class="num" title="\${new Date(s.modified).toLocaleString()}">\${relTime(s.modified)}</td>
      </tr>\`;
    }).join('');
  }

  function renderStats(stats) {
    setText('statToday',    stats.todaySessions);
    setText('statTodaySub', stats.totalSessions + ' total');
    setText('statActive',   stats.activeSessions);
    setText('statActiveSub', stats.todaySessions + ' today');
    setText('statCost',     fmtCost(stats.todayCost));
    setText('statCostSub',  fmtCost(stats.totalCost) + ' all time');
    setText('statTokens',   fmtTokens(stats.todayTokens));
    setText('statTokensSub', fmtTokens(stats.totalTokens) + ' all time');

    // Remove skeleton class once loaded
    ['statToday','statActive','statCost','statTokens'].forEach(id => {
      const el = document.getElementById(id);
      if (el) { el.classList.remove('skeleton'); el.style.width = ''; el.style.height = ''; }
    });
  }

  function setText(id, val) {
    const el = document.getElementById(id);
    if (el) el.textContent = val;
  }

  function esc(str) {
    return String(str || '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function decodeProject(slug) {
    // Project slugs are URL-encoded paths like "-Users-jacob-Projects-my-project"
    // Convert leading dash + dashes-as-slashes heuristic for display
    return slug.replace(/^-/, '').replace(/-/g, '/') || slug;
  }

  // ── Data fetching ──────────────────────────────────────────────────────────
  async function fetchData() {
    const dot = document.getElementById('refreshDot');
    const lbl = document.getElementById('refreshLabel');
    if (dot) { dot.classList.add('pulse'); }

    try {
      const [sessRes, statsRes] = await Promise.all([
        fetch('/api/sessions'),
        fetch('/api/stats'),
      ]);

      if (!sessRes.ok || !statsRes.ok) throw new Error('fetch failed');

      const sessions = await sessRes.json();
      const stats    = await statsRes.json();

      allSessions = sessions;
      renderStats(stats);
      renderTable();

      if (lbl) lbl.textContent = 'live';
    } catch (err) {
      if (lbl) lbl.textContent = 'error';
      console.error('Dashboard fetch error:', err);
    } finally {
      if (dot) {
        setTimeout(() => dot.classList.remove('pulse'), 400);
      }
    }
  }

  // ── Boot ───────────────────────────────────────────────────────────────────
  fetchData();
  refreshInterval = setInterval(fetchData, 10_000);
</script>
</body>
</html>`;
}
