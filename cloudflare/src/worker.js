const SOURCES = ['Hacker News', 'GitHub'];
// Bound JSON parsing work to protect the Workers Free 10 ms CPU budget.
const MAX_RESPONSE_BYTES = 256 * 1024;
const FETCH_TIMEOUT_MS = 8_000;
const SOURCE_MAX_AGE_MS = 2 * 60 * 60 * 1000;
const SNAPSHOT_MAX_AGE_MS = 6 * 60 * 60 * 1000;
const MAX_BACKOFF_MS = 60 * 60 * 1000;
const SOURCE_REFRESH_INTERVAL_MS = { 'Hacker News': 60_000, GitHub: 5 * 60_000 };

function nowIso(now = Date.now()) {
  return new Date(now).toISOString();
}

function jsonResponse(data, status = 200, cors = {}) {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      'content-type': 'application/json; charset=utf-8',
      'cache-control': 'no-store',
      'x-content-type-options': 'nosniff',
      vary: 'Origin',
      ...cors,
    },
  });
}

function corsFor(request, env) {
  const origin = request.headers.get('Origin');
  if (!origin) return {};
  let allowedUrl;
  let suppliedUrl;
  try {
    allowedUrl = new URL(env.ALLOWED_ORIGIN || '');
    suppliedUrl = new URL(origin);
  } catch {
    return null;
  }
  // Origin headers are serialized origins, not arbitrary URLs. Reject userinfo,
  // paths, query strings, fragments and non-canonical configured origins.
  if (allowedUrl.protocol !== 'https:' || allowedUrl.origin !== env.ALLOWED_ORIGIN ||
      suppliedUrl.protocol !== 'https:' || suppliedUrl.origin !== origin ||
      suppliedUrl.origin !== allowedUrl.origin) return null;
  const allowed = allowedUrl.origin;
  return {
    'access-control-allow-origin': allowed,
    'access-control-allow-methods': 'GET, OPTIONS',
    'access-control-allow-headers': 'Content-Type',
    'access-control-max-age': '600',
  };
}

async function readBoundedText(response, limit = MAX_RESPONSE_BYTES) {
  const declared = Number(response.headers.get('content-length'));
  if (Number.isFinite(declared) && declared > limit) throw new Error('Upstream response exceeded size limit');
  if (!response.body) {
    const text = await response.text();
    if (new TextEncoder().encode(text).byteLength > limit) throw new Error('Upstream response exceeded size limit');
    return text;
  }
  const reader = response.body.getReader();
  const chunks = [];
  let total = 0;
  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      total += value.byteLength;
      if (total > limit) {
        await reader.cancel();
        throw new Error('Upstream response exceeded size limit');
      }
      chunks.push(value);
    }
  } finally {
    reader.releaseLock();
  }
  const bytes = new Uint8Array(total);
  let offset = 0;
  for (const chunk of chunks) {
    bytes.set(chunk, offset);
    offset += chunk.byteLength;
  }
  return new TextDecoder().decode(bytes);
}

async function fetchJson(url, headers = {}) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort('Upstream timeout'), FETCH_TIMEOUT_MS);
  try {
    const response = await fetch(url, {
      method: 'GET',
      redirect: 'error',
      signal: controller.signal,
      headers: {
        accept: 'application/json',
        'user-agent': 'PulseGrid-Trends/2.0',
        ...headers,
      },
    });
    if (!response.ok) throw new Error(`Upstream HTTP ${response.status}`);
    const contentType = (response.headers.get('content-type') || '').split(';', 1)[0].trim().toLowerCase();
    if (contentType !== 'application/json' && !contentType.endsWith('+json')) {
      throw new Error('Upstream returned a non-JSON content type');
    }
    const text = await readBoundedText(response);
    try {
      return JSON.parse(text);
    } catch {
      throw new Error('Upstream returned invalid JSON');
    }
  } finally {
    clearTimeout(timer);
  }
}

function isUnsafeLinkHostname(value) {
  const host = String(value || '').toLowerCase().replace(/\.+$/, '');
  if (host.startsWith('[') || /^\d{1,3}(?:\.\d{1,3}){3}$/.test(host)) return true;
  return ['localhost', 'local', 'test', 'invalid', 'example', 'internal', 'home', 'lan', 'onion', 'arpa', 'corp'].some(label =>
    host === label || host.endsWith('.' + label)) ||
    ['example.com', 'example.net', 'example.org', 'home.arpa'].some(domain =>
      host === domain || host.endsWith('.' + domain));
}

function safeHttpsUrl(value, fallback) {
  try {
    const url = new URL(value);
    return url.protocol === 'https:' && url.hostname && !isUnsafeLinkHostname(url.hostname) &&
      !url.username && !url.password && !url.port
      ? url.href : fallback;
  } catch {
    return fallback;
  }
}

async function fetchHackerNews(now = Date.now()) {
  const data = await fetchJson('https://hn.algolia.com/api/v1/search?tags=front_page&hitsPerPage=10');
  const items = (Array.isArray(data.hits) ? data.hits : []).slice(0, 10).map(hit => {
    const rawId = hit.objectID;
    const id = (typeof rawId === 'string' || typeof rawId === 'number') ? String(rawId).trim().slice(0, 100) : '';
    const title = typeof hit.title === 'string' ? hit.title.trim() : '';
    const points = hit.points;
    const comments = hit.num_comments;
    const created = hit.created_at_i;
    const nowSeconds = now / 1000;
    if (!id || !title || typeof points !== 'number' || !Number.isFinite(points) || points < 0 || points > 1e9 ||
        typeof comments !== 'number' || !Number.isFinite(comments) || comments < 0 || comments > 1e9 ||
        typeof created !== 'number' || !Number.isFinite(created) || created <= 0 || created > nowSeconds + 60) return null;
    const ageHours = Math.max(0, (nowSeconds - created) / 3600);
    const freshness = Math.max(0, 72 - ageHours);
    return {
      type: 'trend',
      id: `hn-${id}`,
      title: title.slice(0, 180),
      desc: 'Trending discussion from Hacker News.',
      velocity: `▲ ${points} pts · ${comments} comments`,
      trend_score: Math.round((points + comments * 1.5 + freshness * 2) * 100) / 100,
      url: safeHttpsUrl(hit.url, `https://news.ycombinator.com/item?id=${encodeURIComponent(id)}`),
      source: 'Hacker News',
    };
  }).filter(Boolean);
  if (!items.length) throw new Error('Hacker News returned no usable items');
  return items;
}

function safeGitHubUrl(value, fallback, fullName) {
  const safe = safeHttpsUrl(value, fallback);
  try {
    const url = new URL(safe);
    return url.hostname === 'github.com' && (!url.port || url.port === '443') &&
      url.pathname === `/${fullName}` && !url.search && !url.hash
      ? url.href : fallback;
  } catch {
    return fallback;
  }
}

function validGitHubFullName(value) {
  if (typeof value !== 'string') return false;
  const parts = value.split('/');
  if (parts.length !== 2) return false;
  const [owner, repo] = parts;
  const ownerOk = /^[A-Za-z0-9](?:[A-Za-z0-9-]{0,37}[A-Za-z0-9])?$/.test(owner);
  const repoOk = /^[A-Za-z0-9](?:[A-Za-z0-9._-]{0,98}[A-Za-z0-9])?$/.test(repo) &&
    !repo.includes('..');
  return ownerOk && repoOk;
}

async function fetchGitHub(env, now = Date.now()) {
  const since = new Date(now - 7 * 86400000).toISOString().slice(0, 10);
  const query = encodeURIComponent(`created:>=${since}`);
  const headers = {
    accept: 'application/vnd.github+json',
    'x-github-api-version': '2022-11-28',
  };
  if (env.GITHUB_TOKEN) headers.authorization = `Bearer ${env.GITHUB_TOKEN}`;
  const data = await fetchJson(`https://api.github.com/search/repositories?q=${query}&sort=stars&order=desc&per_page=8`, headers);
  const items = (Array.isArray(data.items) ? data.items : []).slice(0, 8).map(repo => {
    const id = typeof repo.id === 'number' && Number.isSafeInteger(repo.id) && repo.id > 0
      ? String(repo.id) : '';
    const stars = repo.stargazers_count;
    const created = typeof repo.created_at === 'string' ? Date.parse(repo.created_at) : NaN;
    const fullName = typeof repo.full_name === 'string' ? repo.full_name : '';
    if (!id || !validGitHubFullName(fullName) || typeof stars !== 'number' ||
        !Number.isFinite(stars) || stars < 0 || stars > 1e9 ||
        !Number.isFinite(created) || created <= 0 || created > now + 60_000) return null;
    const hours = Math.max(1, (now - created) / 3600000);
    return {
      type: 'trend',
      id: `gh-${id}`,
      title: fullName,
      desc: String(repo.description || 'Recently created open-source repository.').slice(0, 240),
      velocity: `★ ${stars} stars`,
      trend_score: Math.round((stars / (hours ** 0.55)) * 100) / 100,
      url: safeGitHubUrl(repo.html_url, `https://github.com/${fullName.split('/').map(encodeURIComponent).join('/')}`, fullName),
      source: 'GitHub',
    };
  }).filter(Boolean);
  if (!items.length) throw new Error('GitHub returned no usable repositories');
  return items;
}

function isRecord(value) {
  return value !== null && typeof value === 'object' && !Array.isArray(value);
}

async function readSnapshot(env) {
  const row = await env.DB.prepare('SELECT payload FROM trend_snapshot WHERE id = 1').first();
  if (!row?.payload) return null;
  try {
    const value = JSON.parse(row.payload);
    return isRecord(value) ? value : null;
  } catch {
    return null;
  }
}

function sourceState(previous, source) {
  const health = isRecord(previous?.source_health) ? previous.source_health : {};
  const timestamps = isRecord(previous?.source_updated_at) ? previous.source_updated_at : {};
  const old = isRecord(health[source]) ? health[source] : {};
  return {
    failures: Number.isInteger(old.failures) && old.failures > 0 ? Math.min(old.failures, 17) : 0,
    next_attempt_at: typeof old.next_attempt_at === 'string' ? old.next_attempt_at : null,
    last_success_at: typeof timestamps[source] === 'string' ? timestamps[source] : null,
  };
}

function validStoredTrend(item) {
  if (!isRecord(item) || item.type !== 'trend' || !SOURCES.includes(item.source) ||
      typeof item.id !== 'string' || !item.id.trim() || item.id.length > 120 ||
      typeof item.title !== 'string' || !item.title.trim() || item.title.length > 180 ||
      typeof item.desc !== 'string' || item.desc.length > 240 ||
      typeof item.velocity !== 'string' || item.velocity.length > 100 ||
      typeof item.trend_score !== 'number' || !Number.isFinite(item.trend_score) ||
      item.trend_score < 0 || item.trend_score > 1e12 ||
      typeof item.url !== 'string' || safeHttpsUrl(item.url, '') !== item.url) return false;
  if (item.source === 'GitHub') {
    if (!validGitHubFullName(item.title)) return false;
    try {
      const url = new URL(item.url);
      return url.protocol === 'https:' && url.hostname === 'github.com' &&
        url.pathname === `/${item.title}` && !url.search && !url.hash;
    } catch {
      return false;
    }
  }
  return true;
}

async function refreshAndStore(env, now = Date.now()) {
  const previous = await readSnapshot(env);
  const previousTimestamps = isRecord(previous?.source_updated_at) ? previous.source_updated_at : {};
  const updatedAt = { ...previousTimestamps };
  const health = {};
  const errors = [];
  let items = Array.isArray(previous?.items) ? previous.items.filter(validStoredTrend) : [];

  for (const source of SOURCES) {
    const state = sourceState(previous, source);
    const retryAt = Date.parse(state.next_attempt_at || '');
    // Retry timestamps are internal scheduling hints, not an authority to pause a
    // source indefinitely. Ignore corrupt or implausibly distant values; valid
    // exponential backoff is always capped by MAX_BACKOFF_MS.
    if (state.failures > 0 && Number.isFinite(retryAt) && retryAt > now && retryAt <= now + MAX_BACKOFF_MS) {
      health[source] = state;
      continue;
    }
    const lastSuccess = Date.parse(state.last_success_at || '');
    const interval = SOURCE_REFRESH_INTERVAL_MS[source] || 60_000;
    if (state.failures === 0 && Number.isFinite(lastSuccess) &&
        lastSuccess <= now + 60_000 && now - lastSuccess < interval) {
      health[source] = state;
      continue;
    }

    try {
      const fresh = source === 'Hacker News' ? await fetchHackerNews(now) : await fetchGitHub(env, now);
      items = items.filter(item => item?.source !== source).concat(fresh);
      updatedAt[source] = nowIso(now);
      health[source] = { failures: 0, next_attempt_at: null, last_success_at: updatedAt[source] };
    } catch (error) {
      const failures = Math.min(state.failures + 1, 17);
      const delay = Math.min(60_000 * (2 ** (failures - 1)), MAX_BACKOFF_MS);
      const nextAttempt = nowIso(now + delay);
      health[source] = { failures, next_attempt_at: nextAttempt, last_success_at: state.last_success_at };
      errors.push(`${source}: ${String(error?.message || error).slice(0, 180)}`);
    }
  }

  const seen = new Set();
  items = items.filter(item => !seen.has(item.id) && seen.add(item.id))
    .sort((a, b) => b.trend_score - a.trend_score)
    .slice(0, 18);

  const staleSources = SOURCES.filter(source => {
    const timestamp = Date.parse(updatedAt[source] || '');
    return health[source]?.failures > 0 || !Number.isFinite(timestamp) ||
      timestamp > now + 60_000 || now - timestamp > SOURCE_MAX_AGE_MS;
  });

  const payload = {
    generated_at: nowIso(now),
    cadence_seconds: 60,
    source_refresh_interval_seconds: { 'Hacker News': 60, GitHub: 300 },
    items,
    source_updated_at: updatedAt,
    source_health: health,
    stale_sources: staleSources,
    stale: staleSources.length > 0,
    source_errors: errors,
  };

  await env.DB.prepare(`
    INSERT INTO trend_snapshot (id, payload, generated_at, source_errors)
    VALUES (1, ?1, ?2, ?3)
    ON CONFLICT(id) DO UPDATE SET
      payload = excluded.payload,
      generated_at = excluded.generated_at,
      source_errors = excluded.source_errors
  `).bind(JSON.stringify(payload), payload.generated_at, JSON.stringify(errors)).run();

  return payload;
}

function healthPayload(snapshot, now = Date.now()) {
  const generated = Date.parse(snapshot?.generated_at || '');
  const timestampInvalid = !Number.isFinite(generated) || generated > now + 60_000;
  const age = timestampInvalid ? null : Math.max(0, Math.floor((now - generated) / 1000));
  const rawStaleSources = snapshot?.stale_sources;
  const invalidStaleSources = !Array.isArray(rawStaleSources) ||
    rawStaleSources.some(source => !SOURCES.includes(source));
  const staleSet = new Set(Array.isArray(rawStaleSources)
    ? rawStaleSources.filter(source => SOURCES.includes(source)) : SOURCES);
  // Corrupt or contradictory persisted health metadata must never look healthy.
  if (invalidStaleSources ||
      (Object.hasOwn(snapshot || {}, 'stale') && typeof snapshot.stale !== 'boolean') ||
      (snapshot?.stale === true && staleSet.size === 0)) {
    for (const source of SOURCES) staleSet.add(source);
  }
  for (const source of SOURCES) {
    const sourceTimestamp = Date.parse(snapshot?.source_updated_at?.[source] || '');
    const failures = snapshot?.source_health?.[source]?.failures;
    const invalidFailures = !Number.isInteger(failures) || failures < 0 || failures > 17;
    const sourceStale = !Number.isFinite(sourceTimestamp) || sourceTimestamp > now + 60_000 ||
      now - sourceTimestamp > SOURCE_MAX_AGE_MS || invalidFailures || failures > 0;
    if (sourceStale) staleSet.add(source);
  }
  if (timestampInvalid) for (const source of SOURCES) staleSet.add(source);
  const staleSources = SOURCES.filter(source => staleSet.has(source));
  return {
    ok: Boolean(snapshot && age !== null && age <= SNAPSHOT_MAX_AGE_MS / 1000 && staleSources.length === 0),
    generated_at: snapshot?.generated_at || null,
    age_seconds: age === null ? 'unavailable' : age,
    stale_sources: staleSources,
    source_updated_at: snapshot?.source_updated_at || {},
    source_health: snapshot?.source_health || {},
    source_refresh_interval_seconds: { 'Hacker News': 60, GitHub: 300 },
  };
}

export default {
  async scheduled(controller, env, ctx) {
    const scheduledAt = Number.isFinite(controller?.scheduledTime) ? controller.scheduledTime : Date.now();
    ctx.waitUntil(refreshAndStore(env, scheduledAt));
  },

  async fetch(request, env) {
    const cors = corsFor(request, env);
    if (cors === null) return jsonResponse({ error: 'Origin not allowed' }, 403);
    if (request.method === 'OPTIONS') {
      if (!request.headers.get('Origin')) return jsonResponse({ error: 'Origin required' }, 403);
      return new Response(null, { status: 204, headers: { ...cors, vary: 'Origin' } });
    }
    if (request.method !== 'GET') return jsonResponse({ error: 'Method not allowed' }, 405, cors);
    if (!env.DB) return jsonResponse({ error: 'Trend storage unavailable' }, 503, cors);

    const url = new URL(request.url);
    if (url.pathname !== '/api/trends' && url.pathname !== '/api/health' && url.pathname !== '/trends.json' && url.pathname !== '/') {
      return jsonResponse({ error: 'Not found' }, 404, cors);
    }

    try {
      const snapshot = await readSnapshot(env);
      if (url.pathname === '/api/health') return jsonResponse(healthPayload(snapshot), 200, cors);
      if (!snapshot) return jsonResponse({ error: 'Trend snapshot not ready' }, 503, cors);
      return jsonResponse(snapshot, 200, cors);
    } catch {
      return jsonResponse({ error: 'Trend storage unavailable' }, 503, cors);
    }
  },
};
