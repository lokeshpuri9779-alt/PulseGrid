(() => {
  'use strict';
  const api = window.pgTelemetry;
  const $ = id => document.getElementById(id);
  if (!api) { const status = $('consentStatus'); if (status) status.textContent = 'Local analytics module is unavailable.'; return; }
  const list = (node, rows, format) => {
    if (!node) return;
    node.replaceChildren();
    const entries = Object.entries(rows || {}).sort((a, b) => Number(b[1]) - Number(a[1])).slice(0, 20);
    if (!entries.length) { const p = document.createElement('p'); p.className = 'muted'; p.textContent = 'No data yet.'; node.append(p); return; }
    for (const [key, value] of entries) { const p = document.createElement('p'); p.textContent = format(key, value); node.append(p); }
  };
  const refresh = () => {
    const enabled = api.enabled();
    if ($('consentToggle')) $('consentToggle').checked = enabled;
    if ($('consentStatus')) $('consentStatus').textContent = enabled ? 'Optional local analytics are enabled on this device.' : 'Optional local analytics are off.';
    const data = api.snapshot(), usage = data.usage || {}, events = data.events || [];
    if ($('count')) $('count').textContent = String(events.length);
    if ($('saved')) $('saved').textContent = String(events.filter(e => e?.name === 'tool_saved' || e?.data?.saved === true).length);
    if ($('tracked')) $('tracked').textContent = String(Object.keys(usage).length);
    const scores = {}; for (const [slug, row] of Object.entries(usage)) scores[slug] = Math.max(0, Number(row?.views) || 0) + Math.max(0, Number(row?.uses) || 0) * 2;
    list($('toolScores'), scores, (k, v) => `${k}: ${v} weighted actions`);
    const searches = {}, unmet = {};
    for (const event of events) { if (event?.name === 'search') searches[event.data?.q || '(empty)'] = (searches[event.data?.q || '(empty)'] || 0) + 1; if (event?.name === 'search_unmatched') unmet[event.data?.q || '(empty)'] = (unmet[event.data?.q || '(empty)'] || 0) + 1; }
    list($('searches'), searches, (k, v) => `${k}: ${v}`);
    list($('unmet'), unmet, (k, v) => `${k}: ${v}`);
    if ($('events')) $('events').textContent = events.slice(-30).map(e => `${e.ts} · ${e.name}`).join('\n') || 'No recent events.';
  };
  $('consentToggle')?.addEventListener('change', event => { api.setEnabled(event.currentTarget.checked); refresh(); });
  $('clearData')?.addEventListener('click', () => { api.clear(); refresh(); if ($('consentStatus')) $('consentStatus').textContent = 'Local analytics cleared.'; });
  $('exportData')?.addEventListener('click', () => {
    const blob = new Blob([JSON.stringify(api.exportSummary(), null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob), link = document.createElement('a');
    link.href = url; link.download = 'pulsegrid-local-summary.json'; link.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  });
  refresh();
})();
