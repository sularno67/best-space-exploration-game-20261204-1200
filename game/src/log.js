// Starlight Drift — the discovery log. One job: keep what was found and
// show it in the side panel, newest first, capped so it never overflows.
const MAX_ENTRIES = 9;

export function createLog() {
  return { entries: [] };
}

export function addLog(log, text, kind = 'info') {
  log.entries.unshift({ text, kind, sol: null });
  if (log.entries.length > MAX_ENTRIES) log.entries.length = MAX_ENTRIES;
  renderLog(log);
}

export function renderLog(log) {
  const list = document.getElementById('log-list');
  if (!list) return;
  list.innerHTML = '';
  for (const entry of log.entries) {
    const li = document.createElement('li');
    li.className = `log-${entry.kind}`;
    li.textContent = entry.text;
    list.appendChild(li);
  }
}

// Empty the panel (used on restart before the fresh entries arrive).
export function clearLog(log) {
  log.entries.length = 0;
  renderLog(log);
}
