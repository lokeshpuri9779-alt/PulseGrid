const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');
const source=fs.readFileSync(new URL('../assets/telemetry.js',`file://${__filename}`),'utf8');
function harness(seed={},pathname='/tools/bmi.html'){
  const store=new Map(Object.entries(seed));
  const localStorage={getItem:key=>store.has(key)?store.get(key):null,setItem:(key,value)=>store.set(key,String(value)),removeItem:key=>store.delete(key)};
  const window={};
  vm.runInNewContext(source,{window,localStorage,location:{pathname},Date,JSON,Number,Object,String,Array,Math});
  return {api:window.pgTelemetry,store};
}
const json=value=>JSON.stringify(value);
test('analytics starts off and clears legacy data when consent is unset',()=>{const h=harness({pg_events:json([{name:'old'}]),pg_tool_usage:json({bmi:{uses:5}}),pg_learning:json({secret:1})});assert.equal(h.api.enabled(),false);assert.equal(h.store.get('pg_analytics_consent'),'no');assert.equal(h.store.has('pg_events'),false);assert.equal(h.store.has('pg_tool_usage'),false);assert.equal(h.store.has('pg_learning'),false)});
test('existing opt-out purges legacy analytics on startup',()=>{const h=harness({pg_analytics_consent:'no',pg_events:json([{name:'legacy'}]),pg_tool_usage:json({bmi:{uses:5}}),pg_learning:json({old:1})});assert.equal(h.api.enabled(),false);for(const key of ['pg_events','pg_tool_usage','pg_learning'])assert.equal(h.store.has(key),false)});
test('events are not recorded before explicit opt-in',()=>{const h=harness({pg_analytics_consent:'no'});h.api.record('search',{q:'private search'});assert.equal(h.store.has('pg_events'),false)});
test('opt-in records only allowlisted typed fields and truncates search terms',()=>{const h=harness({pg_analytics_consent:'yes'});h.api.record('search',{q:'q'.repeat(100),count:2,password:'secret',email:'person@example.com',saved:'yes',message:'private message',has_result:true});const events=JSON.parse(h.store.get('pg_events'));assert.equal(events.length,1);assert.equal(events[0].data.q.length,80);assert.equal(events[0].data.count,2);assert.equal(events[0].data.has_result,true);assert.equal('password'in events[0].data,false);assert.equal('email'in events[0].data,false);assert.equal('saved'in events[0].data,false);assert.equal('message'in events[0].data,false)});
test('event history is capped at 500 records',()=>{const h=harness({pg_analytics_consent:'yes'});for(let i=0;i<510;i++)h.api.record('tool_use',{count:i});assert.equal(JSON.parse(h.store.get('pg_events')).length,500)});
test('pruning removes events and tool usage older than 30 days',()=>{const old=new Date(Date.now()-31*86400000).toISOString(),recent=new Date().toISOString();const h=harness({pg_analytics_consent:'yes',pg_events:json([{name:'old',ts:old},{name:'recent',ts:recent}]),pg_tool_usage:json({old:{uses:4,last:old},fresh:{uses:2,last:recent}})});const snapshot=h.api.snapshot();assert.deepEqual(snapshot.events.map(e=>e.name),['recent']);assert.deepEqual(Object.keys(snapshot.usage),['fresh'])});
test('turning consent off deletes locally stored analytics',()=>{const h=harness({pg_analytics_consent:'yes',pg_events:json([{name:'search'}]),pg_tool_usage:json({bmi:{uses:1}}),pg_learning:json({x:1})});h.api.setEnabled(false);assert.equal(h.api.enabled(),false);for(const key of ['pg_events','pg_tool_usage','pg_learning'])assert.equal(h.store.has(key),false)});
test('summary export contains counts and aggregate usage, not raw search events',()=>{const h=harness({pg_analytics_consent:'yes'});h.api.record('search',{q:'sensitive term'});h.api.record('tool_use');const summary=h.api.exportSummary();assert.equal(summary.event_counts.search,1);assert.equal(summary.event_counts.tool_use,1);assert.equal(summary.retention_days,30);assert.equal(JSON.stringify(summary).includes('sensitive term'),false);assert.equal(summary.format,'pulsegrid-local-summary-v1')});
test('malformed local storage values produce safe empty snapshots',()=>{const h=harness({pg_analytics_consent:'yes',pg_events:json({not:'an array'}),pg_tool_usage:json(['bad'])});const snapshot=h.api.snapshot();assert.deepEqual(snapshot.events,[]);assert.deepEqual(snapshot.usage,{});assert.equal(h.api.exportSummary().event_counts&&Object.keys(h.api.exportSummary().event_counts).length,0)});
test('tool usage increments only supported counters',()=>{const h=harness({pg_analytics_consent:'yes'});h.api.record('tool_view');h.api.record('tool_use');h.api.record('tool_share');h.api.record('tool_copy');const usage=JSON.parse(h.store.get('pg_tool_usage'));assert.deepEqual([usage.bmi.views,usage.bmi.uses,usage.bmi.shares,usage.bmi.copies],[1,1,1,1])});
test('unsafe tool slugs cannot pollute object prototypes or create arbitrary usage keys',()=>{const h=harness({pg_analytics_consent:'yes'},'/tools/__proto__.html');h.api.record('tool_use');const usage=JSON.parse(h.store.get('pg_tool_usage')||'{}');assert.deepEqual(Object.keys(usage),[]);assert.equal(Object.prototype.polluted,undefined)});
test('tampered usage counters are normalized and bounded',()=>{const h=harness({pg_analytics_consent:'yes',pg_tool_usage:json({bmi:{uses:1e12,views:'not-a-number',last:new Date().toISOString()}})});h.api.record('tool_use');const usage=JSON.parse(h.store.get('pg_tool_usage'));assert.equal(usage.bmi.uses,1e9);h.api.record('tool_view');const after=JSON.parse(h.store.get('pg_tool_usage'));assert.equal(after.bmi.views,1)});

test('blocked browser storage fails closed without crashing telemetry',()=>{
  const localStorage={getItem(){throw new Error('storage blocked')},setItem(){throw new Error('storage blocked')},removeItem(){throw new Error('storage blocked')}};
  const window={};
  vm.runInNewContext(source,{window,localStorage,location:{pathname:'/tools/bmi.html'},Date,JSON,Number,Object,String,Array,Math});
  assert.equal(window.pgTelemetry.enabled(),false);
  assert.doesNotThrow(()=>window.pgTelemetry.setEnabled(true));
  assert.doesNotThrow(()=>window.pgTelemetry.record('tool_use'));
  const snapshot=window.pgTelemetry.snapshot();
  assert.equal(snapshot.events.length,0);
  assert.equal(Object.keys(snapshot.usage).length,0);
});
