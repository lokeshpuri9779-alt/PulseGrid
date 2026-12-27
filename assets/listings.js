import {verifiedDeals,verifiedOpportunities} from './listings-core.mjs';
const $=id=>document.getElementById(id);
const escapeHTML=v=>String(v??'').replace(/[&<>"']/g,ch=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[ch]));
async function load(path,validate){
  try{const response=await fetch(path,{cache:'no-store'});if(!response.ok)throw new Error('Feed unavailable');return validate(await response.json())}
  catch{return []}
}
function drawDeals(items){
  const node=$('verifiedDeals');if(!node)return;
  if(!items.length){node.innerHTML='<p class="muted">No currently verified offers. Compare your own prices using the free calculator.</p>';return;}
  node.innerHTML=items.slice(0,8).map(x=>`<article class="card"><b>${escapeHTML(x.title)}</b><span>${escapeHTML(x.merchant)} · ${escapeHTML(x.currency)} ${x.price.toLocaleString()}</span><small>Checked ${escapeHTML(new Date(x.verified_at).toLocaleString())} · Expires ${escapeHTML(new Date(x.expires_at).toLocaleDateString())}</small><a href="${escapeHTML(x.source_url)}" rel="noopener noreferrer nofollow" target="_blank">Original source ↗</a><a href="${escapeHTML(x.merchant_url)}" rel="noopener noreferrer sponsored" target="_blank">View offer ↗${x.affiliate?' (affiliate link)':''}</a></article>`).join('');
}
function drawOpportunities(items){
  const node=$('verifiedOpportunities');if(!node)return;
  if(!items.length){node.innerHTML='<p class="muted">No currently verified opportunities. Use the job comparison tool while the feed is being established.</p>';return;}
  node.innerHTML=items.slice(0,8).map(x=>`<article class="card"><b>${escapeHTML(x.title)}</b><span>${escapeHTML(x.organization)} · ${escapeHTML(x.location)} · ${escapeHTML(x.kind)}</span><small>Compensation: ${escapeHTML(x.compensation.status==='stated'?`${x.compensation.currency} ${x.compensation.min} / ${x.compensation.period}`:x.compensation.status.replace('_',' '))}</small><small>Checked ${escapeHTML(new Date(x.verified_at).toLocaleString())} · Expires ${escapeHTML(new Date(x.expires_at).toLocaleDateString())}</small><a href="${escapeHTML(x.source_url)}" rel="noopener noreferrer nofollow" target="_blank">Original listing ↗</a></article>`).join('');
}
async function loadHealth(){
  const el=$('sourceHealth');if(!el)return;
  const base=window.PULSEGRID_TREND_API||'';
  if(!base){el.textContent='Live refresh not connected. Showing bundled tools and any cached public data.';return;}
  try{
    const url=new URL(base,location.href);if(!['http:','https:'].includes(url.protocol))throw new Error('Invalid endpoint');
    url.pathname='/api/health';url.search='';
    const controller=new AbortController();const timer=setTimeout(()=>controller.abort(),6000);
    let response;try{response=await fetch(url.href,{cache:'no-store',signal:controller.signal})}finally{clearTimeout(timer)}
    if(!response.ok)throw new Error('Health check failed');
    const health=await response.json(),age=Number(health.age_seconds),partial=Array.isArray(health.stale_sources)&&health.stale_sources.length>0;
    const updated=health.source_updated_at||{},intervals=health.source_refresh_interval_seconds||{'Hacker News':60,GitHub:300};
    const detail=['Hacker News','GitHub'].map(source=>{const stamp=Date.parse(updated[source]||''),ageSeconds=(Date.now()-stamp)/1000,sourceAge=Number.isFinite(stamp)&&ageSeconds>=-60?`${Math.max(0,Math.round(ageSeconds))}s old`:'age unknown',cadence=Number(intervals[source])|| (source==='GitHub'?300:60);return `${source}: ${sourceAge} · refresh every ${cadence}s`}).join(' · ');
    const summary=partial&&Number.isFinite(age)&&age<300?`Partially degraded · ${health.stale_sources.join(', ')} unavailable; last successful snapshot ${Math.max(0,Math.round(age))}s ago`:health.ok?`Live source healthy · last snapshot ${Math.max(0,Math.round(age))}s ago`:'Live source stale or unavailable · fallback active';
    el.textContent=`${summary} · ${detail}`;
  }catch{el.textContent='Live source unreachable · fallback active';}
}
Promise.all([load('/data/deals.json',verifiedDeals),load('/data/opportunities.json',verifiedOpportunities)]).then(([deals,opps])=>{drawDeals(deals);drawOpportunities(opps)});
loadHealth();setInterval(()=>{if(!document.hidden)loadHealth()},300000);
