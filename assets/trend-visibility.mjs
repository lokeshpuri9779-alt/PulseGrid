// Pure presentation gate: a scheduled cron tick is not evidence of fresh data.
const SIX_HOURS = 6 * 60 * 60 * 1000;
const TWO_HOURS = 2 * 60 * 60 * 1000;
const TRUSTED_SOURCES = new Set(['Hacker News','GitHub']);
function validExternalUrl(value){try{const url=new URL(value);return url.protocol==='https:' && Boolean(url.hostname)}catch{return false}}
function isRecent(value, maxAge, now) {
  const time = Date.parse(value || '');
  return Number.isFinite(time) && time <= now + 60_000 && now - time <= maxAge;
}
export function selectVisibleTrends(data, now=Date.now()) {
  if (!data || !isRecent(data.generated_at, SIX_HOURS, now) || !Array.isArray(data.items)) return [];
  const stale = new Set(Array.isArray(data.stale_sources) ? data.stale_sources : []);
  const timestamps = data.source_updated_at && typeof data.source_updated_at==='object' ? data.source_updated_at : {};
  const seen = new Set();
  return data.items.filter(item => {
    if (!item || item.type !== 'trend' || typeof item.id !== 'string' || typeof item.title !== 'string'
      || !item.id.trim() || !item.title.trim() || !TRUSTED_SOURCES.has(item.source) || !validExternalUrl(item.url)) return false;
    if (stale.has(item.source)) return false;
    if (!Object.hasOwn(timestamps,item.source) || !isRecent(timestamps[item.source],TWO_HOURS,now)) return false;
    if (seen.has(item.id)) return false;
    seen.add(item.id);
    return true;
  }).slice(0,18);
}
