/* Pure validators. Feed content is never assumed verified solely because it is present in JSON. */
const httpsUrl=value=>{
  try{
    const url=new URL(value),host=url.hostname.toLowerCase().replace(/^\[|\]$/g,'');
    if(url.protocol!=='https:'||url.username||url.password||!host.includes('.')||host==='example.com'||host==='example.net'||host==='example.org'||['.example.com','.example.net','.example.org','.localhost','.local','.internal','.test','.invalid','.example'].some(suffix=>host.endsWith(suffix))||host==='localhost'||host.includes(':')||/^\d+(?:\.\d+){3}$/.test(host))return null;
    return url.href;
  }catch{return null}
};
const dateMs=value=>{const n=Date.parse(value||'');return Number.isFinite(n)?n:null};
const str=(value,max=200)=>typeof value==='string'?value.trim().slice(0,max):'';
const VALID_CURRENCIES=new Set(['INR','USD','EUR','GBP','CAD','AUD','SGD','AED']);
const MAX_RECORDS=100;
export function verifiedDeals(feed,now=Date.now()){
  if(feed?.schema_version!==1||!Array.isArray(feed.records))return [];
  const seen=new Set();
  return feed.records.slice(0,MAX_RECORDS).flatMap(record=>{
    const id=str(record?.id,100),source=httpsUrl(record?.source_url),merchant=httpsUrl(record?.merchant_url),verified=dateMs(record?.verified_at),expiry=dateMs(record?.expires_at);
    if(!id||seen.has(id)||!source||!merchant||!str(record?.title)||!str(record?.merchant,80)||!verified||verified>now+60000||now-verified>24*3600000||!expiry||expiry<=now||expiry>now+90*86400000)return [];
    if(!VALID_CURRENCIES.has(record.currency)||typeof record.price!=='number'||!Number.isFinite(record.price)||record.price<0||record.price>1e12)return [];
    if(typeof record.affiliate!=='boolean')return [];
    seen.add(id);
    return [{id,title:str(record.title,180),merchant:str(record.merchant,80),price:record.price,currency:record.currency,source_url:source,merchant_url:merchant,verified_at:new Date(verified).toISOString(),expires_at:new Date(expiry).toISOString(),affiliate:record.affiliate}];
  });
}
export function verifiedOpportunities(feed,now=Date.now()){
  if(feed?.schema_version!==1||!Array.isArray(feed.records))return [];
  const seen=new Set();
  return feed.records.slice(0,MAX_RECORDS).flatMap(record=>{
    const id=str(record?.id,100),source=httpsUrl(record?.source_url),verified=dateMs(record?.verified_at),expiry=dateMs(record?.expires_at);
    if(!id||seen.has(id)||!source||!verified||verified>now+60000||now-verified>7*86400000||!expiry||expiry<=now||expiry>now+365*86400000)return [];
    if(!str(record?.title)||!str(record?.organization)||!str(record?.location)||!['job','internship','grant','scholarship','contest'].includes(record.kind))return [];
    const pay=record.compensation;
    if(!pay||!['stated','not_disclosed','unpaid'].includes(pay.status))return [];
    if(pay.status==='stated'&&(!VALID_CURRENCIES.has(pay.currency)||!Number.isFinite(pay.min)||pay.min<0||pay.min>1e12||!['hour','month','year','one_time'].includes(pay.period)))return [];
    seen.add(id);
    return [{id,title:str(record.title,180),organization:str(record.organization,100),location:str(record.location,100),kind:record.kind,compensation:pay,source_url:source,verified_at:new Date(verified).toISOString(),expires_at:new Date(expiry).toISOString()}];
  });
}
