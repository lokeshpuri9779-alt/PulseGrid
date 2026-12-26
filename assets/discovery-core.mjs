// Pure, browser-independent discovery helpers. No tracking or remote queries.
export function filterDiscoveryItems(items, type='all') {
  if (!Array.isArray(items)) return [];
  return type === 'all' ? items : items.filter(item => item?.type === type);
}
const QUERY_ALIASES = Object.freeze({
  salary:['income','wage','job','opportunity'], wages:['income','salary','job'], takehome:['net','income','salary'],
  loan:['emi','interest','repayment'], mortgage:['emi','loan','interest'], tax:['gst','vat'], gst:['tax','vat'],
  coupon:['discount','cashback'], discount:['coupon','savings','cashback'], photo:['image','picture'], picture:['image','photo'],
  resize:['resizer','dimensions'], compress:['compressor','compression'], password:['passphrase','random'],
  pdf:['document'], qr:['barcode'], roi:['return','investment'],
});
function normalized(value) { return String(value??'').normalize('NFKD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[^a-z0-9]+/g,' ').trim(); }
export function rankDiscoveryItems(records, query, limit=12, preferences={}) {
  if (!Array.isArray(records) || typeof query!=='string') return [];
  const q=normalized(query).slice(0,100); if(q.length<2)return [];
  const tokens=q.split(/\s+/).slice(0,8),ranked=[];
  for(const item of records){
    if(!item||typeof item.title!=='string')continue;
    const title=normalized(item.title),description=normalized(item.description??item.desc),category=normalized(item.category??item.type),tags=normalized(item.keywords??''),fields=[title,description,category,tags];
    let score=title===q?90:title.includes(q)?60:0,matches=true;
    for(const token of tokens){
      const options=[token,...(QUERY_ALIASES[token]||[])],hit=options.some(term=>fields.some(field=>field.includes(term)));
      if(!hit){matches=false;break;}
      if(title.includes(token))score+=20;else if(description.includes(token))score+=7;else if(category.includes(token))score+=5;else score+=2;
    }
    if(matches){
      const slug=typeof item.slug==='string'?item.slug:/^\/tools\/([a-z0-9-]+)\.html$/.exec(item.url||'')?.[1];
      const saved=Array.isArray(preferences.saved)&&(preferences.saved.includes(item.id)||preferences.saved.includes(\`tool-\${slug}\`));
      const usage=preferences.consent===true&&slug&&preferences.usage?.[slug];
      const views=Number.isSafeInteger(usage?.views)&&usage.views>0?usage.views:0,uses=Number.isSafeInteger(usage?.uses)&&usage.uses>0?usage.uses:0;
      const personalBoost=(saved?3:0)+Math.min(3,Math.log2(1+views+uses*2));
      ranked.push({item,score,personalBoost});
    }
  }
  const safeLimit=Number.isFinite(limit)?Math.max(0,Math.min(50,Math.floor(limit))):12;
  return ranked.sort((a,b)=>(b.score+b.personalBoost)-(a.score+a.personalBoost)||a.item.title.localeCompare(b.item.title)).slice(0,safeLimit).map(x=>x.item);
}
export function searchToolIndex(records,query,limit=12,preferences={}) {
  return rankDiscoveryItems(records,query,limit,preferences)
    .filter(record=>/^[a-z0-9-]+$/.test(record.slug||'')&&record.url===\`/tools/\${record.slug}.html\`)
    .map(record=>({type:'tool',id:\`tool-\${record.slug}\`,title:record.title,desc:record.description,velocity:record.category,url:record.url,source:'PulseGrid tool'}));
}
export function mergeDiscoveryResults(...groups) {
  const seen=new Set();
  return groups.flat().filter(item=>{if(!item||!item.id)return false;const key=item.url||item.id;if(seen.has(key))return false;seen.add(key);return true});
}
