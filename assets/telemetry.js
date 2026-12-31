/* Browser-only, opt-in metrics. No requests, cookies, or remote identifiers. */
(()=>{
  const DAY=86400000, RETENTION=30*DAY, MAX_EVENTS=500;
  const get=(key,fallback)=>{try{return JSON.parse(localStorage.getItem(key)||'null')??fallback}catch{return fallback}};
  const readEvents=()=>{const value=get('pg_events',[]);return Array.isArray(value)?value:[]};
  const readUsage=()=>{const value=get('pg_tool_usage',{});return value&&typeof value==='object'&&!Array.isArray(value)?value:{}};
  const enabled=()=>{try{return localStorage.getItem('pg_analytics_consent')==='yes'}catch{return false}};
  function prune(){
    try{
      const cutoff=Date.now()-RETENTION;
      const events=readEvents().filter(e=>e&&typeof e==='object'&&Number.isFinite(Date.parse(e.ts))&&Date.parse(e.ts)>=cutoff).slice(-MAX_EVENTS);
      localStorage.setItem('pg_events',JSON.stringify(events));
      const usage=readUsage();
      for(const [slug,row] of Object.entries(usage))if(!row||!Number.isFinite(Date.parse(row.last))||Date.parse(row.last)<cutoff)delete usage[slug];
      localStorage.setItem('pg_tool_usage',JSON.stringify(usage));
      localStorage.removeItem('pg_learning');
    }catch{}
  }
  function record(name,data={}){
    if(!enabled())return;
    try{
      prune();
      const ts=new Date().toISOString();
      const filtered={};
      const strings=new Set(['q','id','filter','source','page','poll','option','surface']);
      const booleans=new Set(['saved','has_result']);
      for(const [k,v] of Object.entries(data||{})){
        if(strings.has(k)&&typeof v==='string')filtered[k]=v.slice(0,k==='q'?80:160);
        else if(booleans.has(k)&&typeof v==='boolean')filtered[k]=v;
        else if(k==='count'&&typeof v==='number'&&Number.isFinite(v))filtered[k]=Math.max(0,Math.min(1000000,v));
      }
      const events=readEvents();
      events.push({name:String(name).slice(0,60),data:filtered,ts,page:location.pathname});
      localStorage.setItem('pg_events',JSON.stringify(events.slice(-MAX_EVENTS)));
      if(typeof name==='string'&&name.startsWith('tool_')){
        const usage=readUsage(),slug=location.pathname.split('/').pop().replace('.html','')||'home';
        if(!/^[a-z0-9-]{1,120}$/i.test(slug))return;
        const stored=Object.prototype.hasOwnProperty.call(usage,slug)?usage[slug]:null;
        const row=stored&&typeof stored==='object'&&!Array.isArray(stored)?stored:{views:0,uses:0,shares:0,copies:0};
        const field={tool_view:'views',tool_use:'uses',tool_share:'shares',tool_copy:'copies'}[name];
        if(field){const prior=Number(row[field]);row[field]=Number.isFinite(prior)?Math.min(1e9,Math.max(0,prior)+1):1;}
        row.last=ts;usage[slug]=row;
        localStorage.setItem('pg_tool_usage',JSON.stringify(usage));
      }
    }catch{}
  }
  function setEnabled(value){
    try{localStorage.setItem('pg_analytics_consent',value?'yes':'no');if(!value)clear();}catch{}
  }
  function clear(){for(const k of ['pg_events','pg_tool_usage','pg_learning'])try{localStorage.removeItem(k)}catch{}}
  function snapshot(){prune();return {events:readEvents(),usage:readUsage()};}
  function exportSummary(){
    const {events,usage}=snapshot(),counts=Object.create(null);
    for(const e of events)counts[e.name]=(counts[e.name]||0)+1;
    return {format:'pulsegrid-local-summary-v1',created_at:new Date().toISOString(),retention_days:30,consent:enabled(),event_counts:counts,tool_usage:usage,notes:'Local browser-only summary. Raw searches, profile names and event history excluded.'};
  }
  window.pgTelemetry={enabled,setEnabled,clear,record,prune,snapshot,exportSummary};
  try{if(localStorage.getItem('pg_analytics_consent')===null)localStorage.setItem('pg_analytics_consent','no');if(!enabled())clear()}catch{}
  if(enabled())prune();
})();
