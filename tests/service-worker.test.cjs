const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const source = fs.readFileSync(new URL('../sw.js', `file://${__filename}`), 'utf8');
function harness({ fetchImpl = async () => new Response('ok'), cachedOffline = new Response('offline'), cachedAsset = null, failCacheDelete = false, failCacheKeys = false, failCacheOpen = false } = {}) {
 const listeners = {}, deleted = [], stored = [], opened = [], entries = new Map(), lifecycle = { claimed: 0 };
 const cacheKey = request => {const url=new URL(typeof request==='string'?request:request.url,'https://pulsegrid.example');return url.pathname+url.search};
 const cache = {
  async addAll(paths){for(const pathname of paths){if(!stored.includes(pathname))stored.push(pathname);entries.set(pathname,new Response('precache '+pathname))}},
  async put(request,response){const pathname=cacheKey(request);const index=stored.indexOf(pathname);if(index>=0)stored.splice(index,1);stored.push(pathname);entries.set(pathname,response.clone())},
  async keys(){return stored.map(path=>new Request('https://pulsegrid.example'+path))},
  async delete(request){const pathname=cacheKey(request);const index=stored.indexOf(pathname);if(index>=0)stored.splice(index,1);entries.delete(pathname);return index>=0},
  async match(request){const pathname=cacheKey(request);const url=new URL(typeof request==='string'?request:request.url,'https://pulsegrid.example');if(entries.has(pathname))return entries.get(pathname).clone();if(url.pathname==='/offline.html')return cachedOffline;if(cachedAsset&&url.pathname.startsWith('/assets/')){if(!stored.includes(pathname))stored.push(pathname);entries.set(pathname,cachedAsset.clone());return cachedAsset.clone()}return undefined}
 };
 const caches = { async open(name){opened.push(name);if(failCacheOpen)throw Error('cache open failed');return cache}, async keys(){if(failCacheKeys)throw Error('cache enumeration failed');return ['pulsegrid-static-old','unrelated-cache','pulsegrid-other']}, async delete(key){deleted.push(key);if(failCacheDelete)throw Error('cache cleanup failed');return true}, async match(request){return cache.match(request)} };
 const self = { location:{origin:'https://pulsegrid.example'}, clients:{async claim(){lifecycle.claimed++}}, async skipWaiting(){}, addEventListener(name,fn){listeners[name]=fn} };
 const wrappedFetch=async(...args)=>{const response=await fetchImpl(...args);if(response&&response.type==='default')Object.defineProperty(response,'type',{value:'basic'});return response};
 vm.runInNewContext(source,{self,caches,fetch:wrappedFetch,URL,Promise,Set,Response,Request},{filename:'sw.js'});
 return {listeners,deleted,stored,opened,caches,cache,lifecycle};
}
function dispatchFetch(h,url,{method='GET',mode='cors',cache='default',headers={}}={}){let responsePromise;h.background=[];h.listeners.fetch({request:{url,method,mode,cache,headers:new Headers(headers)},waitUntil(promise){h.background.push(promise)},respondWith(promise){responsePromise=promise}});return responsePromise}
test('service worker never intercepts admin, feeds, API, or cross-origin requests',()=>{const h=harness();for(const url of ['https://pulsegrid.example/admin.html','https://pulsegrid.example/data/trends.json','https://pulsegrid.example/data/deals.json','https://pulsegrid.example/data/opportunities.json','https://pulsegrid.example/api/trends','https://third-party.example/library.js'])assert.equal(dispatchFetch(h,url),undefined,url)});
test('service worker does not intercept non-GET requests',()=>{const h=harness();assert.equal(dispatchFetch(h,'https://pulsegrid.example/tools/bmi.html',{method:'POST'}),undefined)});
test('offline navigation falls back to the cached offline page',async()=>{const h=harness({fetchImpl:async()=>{throw Error('offline')}});const r=await dispatchFetch(h,'https://pulsegrid.example/tools/bmi.html',{mode:'navigate'});assert.equal(await r.text(),'offline')});
test('activation deletes only old PulseGrid static caches',async()=>{const h=harness();let p;h.listeners.activate({waitUntil(x){p=x}});await p;assert.deepEqual(h.deleted,['pulsegrid-static-old'])});
test('activation claims clients even when obsolete cache cleanup fails',async()=>{const h=harness({failCacheDelete:true});let p;h.listeners.activate({waitUntil(x){p=x}});await p;assert.deepEqual(h.deleted,['pulsegrid-static-old']);assert.equal(h.lifecycle.claimed,1)});
test('activation claims clients when cache enumeration fails',async()=>{const h=harness({failCacheKeys:true});let p;h.listeners.activate({waitUntil(x){p=x}});await p;assert.equal(h.lifecycle.claimed,1)});
test('install precaches only declared core resources',async()=>{const h=harness();let p;h.listeners.install({waitUntil(x){p=x}});await p;assert.ok(h.stored.includes('/offline.html'));assert.ok(h.stored.includes('/assets/styles.css'));assert.ok(!h.stored.includes('/admin.html'));assert.ok(!h.stored.includes('/data/trends.json'))});
test('cached static assets remain available when the network is offline',async()=>{const cached=new Response('cached stylesheet');const h=harness({fetchImpl:async()=>{throw Error('offline')},cachedAsset:cached});const r=await dispatchFetch(h,'https://pulsegrid.example/assets/styles.css');assert.equal(await r.text(),'cached stylesheet')});
test('frontend asset revision uses a fresh versioned cache namespace',async()=>{const h=harness();let pending;h.listeners.install({waitUntil(p){pending=p}});await pending;assert.deepEqual(h.opened,['pulsegrid-static-v76-18'])});
test('precache manifest includes the complete first-party app runtime contract',()=>{const match=/const CORE = \[([\s\S]*?)\]/.exec(source);assert.ok(match,'CORE manifest must exist');const paths=[...match[1].matchAll(/'([^']+)'/g)].map(x=>x[1]);for(const required of ['/','/offline.html','/tools.html','/assets/styles.css','/assets/app.js','/assets/tool-runtime.js','/assets/trend-visibility.mjs','/assets/discovery-core.mjs','/assets/listings.js','/assets/listings-core.mjs','/assets/runtime-config.js','/assets/telemetry.js','/data/tools.json','/manifest.webmanifest'])assert.ok(paths.includes(required),required);});

test('static asset refresh registers its lifetime promise synchronously and serves cache first',async()=>{
 const cached=new Response('cached asset');
 let fetched=0;
 const h=harness({cachedAsset:cached,fetchImpl:async()=>{fetched++;return new Response('fresh asset',{headers:{'content-type':'text/css'}})}});
 const responsePromise=dispatchFetch(h,'https://pulsegrid.example/assets/styles.css');
 assert.equal(h.background.length,1,'waitUntil must be registered during fetch dispatch');
 const response=await responsePromise;
 assert.equal(await response.text(),'cached asset');
 await Promise.all(h.background);
 assert.equal(fetched,1);
 assert.ok(h.stored.includes('/assets/styles.css'));
});

test('runtime cache prunes oldest entries when the bounded cache limit is exceeded',async()=>{
 const h=harness({fetchImpl:async()=>new Response('asset',{headers:{'content-type':'text/javascript'}})});
 let install;
 h.listeners.install({waitUntil(p){install=p}});
 await install;
 for(let i=0;i<125;i++){
  const response=dispatchFetch(h,'https://pulsegrid.example/assets/generated-'+i+'.js');
  await response;
  await Promise.all(h.background);
 }
 assert.equal(h.stored.length,120);
 assert.ok(h.stored.includes('/offline.html'),'core offline fallback must remain cached');
 assert.ok(h.stored.includes('/assets/styles.css'),'core stylesheet must remain cached');
 assert.ok(!h.stored.includes('/assets/generated-0.js'));
 assert.ok(h.stored.includes('/assets/generated-124.js'));
});

test('HTML fallback responses are never stored under static asset URLs',async()=>{
 const h=harness({fetchImpl:async()=>new Response('<html>not found</html>',{headers:{'content-type':'text/html'}})});
 const response=await dispatchFetch(h,'https://pulsegrid.example/assets/app.js');
 assert.equal(response.status,200);
 await Promise.all(h.background);
 assert.ok(!h.stored.includes('/assets/app.js'));
});
test('non-200 static responses are never stored in the runtime cache',async()=>{
 const h=harness({fetchImpl:async()=>new Response('missing',{status:404,headers:{'content-type':'text/plain'}})});
 const response=await dispatchFetch(h,'https://pulsegrid.example/assets/missing.js');
 assert.equal(response.status,404);
 await Promise.all(h.background);
 assert.ok(!h.stored.includes('/assets/missing.js'));
});

test('no-store static responses are never written to Cache Storage',async()=>{
 const h=harness({fetchImpl:async()=>new Response('private asset',{headers:{'cache-control':'public, no-store','content-type':'text/javascript'}})});
 await dispatchFetch(h,'https://pulsegrid.example/assets/private.js');
 await Promise.all(h.background);
 assert.ok(!h.stored.includes('/assets/private.js'));
});

test('Vary star responses are never written to Cache Storage',async()=>{
 const h=harness({fetchImpl:async()=>new Response('varying asset',{headers:{'vary':'Accept-Encoding, *','content-type':'text/javascript'}})});
 await dispatchFetch(h,'https://pulsegrid.example/assets/varying.js');
 await Promise.all(h.background);
 assert.ok(!h.stored.includes('/assets/varying.js'));
});

test('partial content responses are never written to Cache Storage',async()=>{
 const h=harness({fetchImpl:async()=>new Response('partial',{status:206,headers:{'content-type':'text/javascript'}})});
 const response=await dispatchFetch(h,'https://pulsegrid.example/assets/partial.js');
 assert.equal(response.status,206);
 await Promise.all(h.background);
 assert.ok(!h.stored.includes('/assets/partial.js'));
});

test('private cache-control responses are not persisted by the service worker',async()=>{
 const h=harness({fetchImpl:async()=>new Response('account-specific',{headers:{'cache-control':'private, max-age=300','content-type':'text/javascript'}})});
 await dispatchFetch(h,'https://pulsegrid.example/assets/account.js');
 await Promise.all(h.background);
 assert.ok(!h.stored.includes('/assets/account.js'));
});

test('no-cache responses are not stored for cache-first reuse',async()=>{
 const h=harness({fetchImpl:async()=>new Response('must revalidate',{headers:{'cache-control':'public, no-cache','content-type':'text/javascript'}})});
 await dispatchFetch(h,'https://pulsegrid.example/assets/revalidate.js');
 await Promise.all(h.background);
 assert.ok(!h.stored.includes('/assets/revalidate.js'));
});

test('must-revalidate responses are not stored for cache-first reuse',async()=>{
 const h=harness({fetchImpl:async()=>new Response('revalidate',{headers:{'cache-control':'max-age=600, must-revalidate','content-type':'text/javascript'}})});
 await dispatchFetch(h,'https://pulsegrid.example/assets/must-revalidate.js');
 await Promise.all(h.background);
 assert.ok(!h.stored.includes('/assets/must-revalidate.js'));
});

test('request cache no-store bypasses the service-worker runtime cache',()=>{
 let fetched=0;
 const h=harness({cachedAsset:new Response('stale'),fetchImpl:async()=>{fetched++;return new Response('network')}});
 const response=dispatchFetch(h,'https://pulsegrid.example/assets/no-store.js',{cache:'no-store'});
 assert.equal(response,undefined);
 assert.equal(fetched,0,'the browser owns the network request when the worker does not intercept it');
 assert.equal(h.background.length,0);
 assert.ok(!h.stored.includes('/assets/no-store.js'));
});

test('request cache reload bypasses cached content and refreshes the runtime cache',async()=>{
 const h=harness({cachedAsset:new Response('stale'),fetchImpl:async()=>new Response('reloaded',{headers:{'content-type':'text/javascript'}})});
 const response=await dispatchFetch(h,'https://pulsegrid.example/assets/reload.js',{cache:'reload'});
 assert.equal(await response.text(),'reloaded');
 assert.equal(h.background.length,1);
 await Promise.all(h.background);
 assert.ok(h.stored.includes('/assets/reload.js'));
});

test('request cache no-cache bypasses cached content and re-fetches',async()=>{
 const h=harness({cachedAsset:new Response('stale'),fetchImpl:async()=>new Response('revalidated',{headers:{'content-type':'text/javascript'}})});
 const response=await dispatchFetch(h,'https://pulsegrid.example/assets/no-cache.js',{cache:'no-cache'});
 assert.equal(await response.text(),'revalidated');
 await Promise.all(h.background);
 assert.ok(h.stored.includes('/assets/no-cache.js'));
});

test('a new no-store response evicts an older cached asset',async()=>{
 const h=harness({cachedAsset:new Response('old cached copy'),fetchImpl:async()=>new Response('private now',{headers:{'cache-control':'no-store','content-type':'text/javascript'}})});
 h.stored.push('/assets/changed-policy.js');
 await dispatchFetch(h,'https://pulsegrid.example/assets/changed-policy.js');
 await Promise.all(h.background);
 assert.ok(!h.stored.includes('/assets/changed-policy.js'));
});

test('a new Vary star response evicts an older cached asset',async()=>{
 const h=harness({cachedAsset:new Response('old cached copy'),fetchImpl:async()=>new Response('varying now',{headers:{'vary':'*','content-type':'text/javascript'}})});
 h.stored.push('/assets/changed-vary.js');
 await dispatchFetch(h,'https://pulsegrid.example/assets/changed-vary.js');
 await Promise.all(h.background);
 assert.ok(!h.stored.includes('/assets/changed-vary.js'));
});

test('authorization-bearing asset requests bypass the service worker',()=>{
 const h=harness();
 assert.equal(dispatchFetch(h,'https://pulsegrid.example/assets/account.js',{headers:{authorization:'Bearer secret'}}),undefined);
 assert.deepEqual(h.opened,[]);
});

test('range asset requests bypass the service worker',()=>{
 const h=harness();
 assert.equal(dispatchFetch(h,'https://pulsegrid.example/assets/media.bin',{headers:{range:'bytes=0-99'}}),undefined);
 assert.deepEqual(h.opened,[]);
});

test('no-store navigation requests bypass service-worker interception',()=>{
 const h=harness();
 assert.equal(dispatchFetch(h,'https://pulsegrid.example/article.html',{mode:'navigate',cache:'no-store'}),undefined);
 assert.deepEqual(h.opened,[]);
});

test('default asset refresh evicts a stale entry when the server sends no-store',async()=>{
 const h=harness({fetchImpl:async()=>new Response('now private',{headers:{'cache-control':'no-store','content-type':'text/javascript'}})});
 h.stored.push('/assets/policy-flip.js');
 await dispatchFetch(h,'https://pulsegrid.example/assets/policy-flip.js');
 await Promise.all(h.background);
 assert.ok(!h.stored.includes('/assets/policy-flip.js'));
});

test('default asset refresh evicts a stale entry when the server sends private',async()=>{
 const h=harness({fetchImpl:async()=>new Response('now private',{headers:{'cache-control':'private, max-age=600','content-type':'text/javascript'}})});
 h.stored.push('/assets/private-flip.js');
 await dispatchFetch(h,'https://pulsegrid.example/assets/private-flip.js');
 await Promise.all(h.background);
 assert.ok(!h.stored.includes('/assets/private-flip.js'));
});

test('navigation refresh evicts a stale entry when the server sends no-store',async()=>{
 const h=harness({fetchImpl:async()=>new Response('<html>private</html>',{headers:{'cache-control':'no-store','content-type':'text/html'}})});
 h.stored.push('/account.html');
 await dispatchFetch(h,'https://pulsegrid.example/account.html',{mode:'navigate'});
 await Promise.all(h.background);
 assert.ok(!h.stored.includes('/account.html'));
});

test('JavaScript assets with a non-JavaScript MIME type are not cached',async()=>{
 const h=harness({fetchImpl:async()=>new Response('not javascript',{headers:{'content-type':'text/plain'}})});
 await dispatchFetch(h,'https://pulsegrid.example/assets/wrong.js');
 await Promise.all(h.background);
 assert.ok(!h.stored.includes('/assets/wrong.js'));
});

test('CSS assets with a non-CSS MIME type are not cached',async()=>{
 const h=harness({fetchImpl:async()=>new Response('not css',{headers:{'content-type':'application/javascript'}})});
 await dispatchFetch(h,'https://pulsegrid.example/assets/wrong.css');
 await Promise.all(h.background);
 assert.ok(!h.stored.includes('/assets/wrong.css'));
});

test('valid JavaScript MIME types are cached despite charset parameters',async()=>{
 const h=harness({fetchImpl:async()=>new Response('export const ready=true',{headers:{'content-type':'text/javascript; charset=utf-8'}})});
 await dispatchFetch(h,'https://pulsegrid.example/assets/valid.mjs');
 await Promise.all(h.background);
 assert.ok(h.stored.includes('/assets/valid.mjs'));
});

test('CSS assets with the correct MIME type and charset are cached',async()=>{
 const h=harness({fetchImpl:async()=>new Response('body{}',{headers:{'content-type':'text/css; charset=utf-8'}})});
 await dispatchFetch(h,'https://pulsegrid.example/assets/valid.css');
 await Promise.all(h.background);
 assert.ok(h.stored.includes('/assets/valid.css'));
});

test('JSON data assets with application/json are cached',async()=>{
 const h=harness({fetchImpl:async()=>new Response('{}',{headers:{'content-type':'application/json'}})});
 await dispatchFetch(h,'https://pulsegrid.example/data/tools.json');
 await Promise.all(h.background);
 assert.ok(h.stored.includes('/data/tools.json'));
});

test('web manifest assets with the manifest MIME type are cached',async()=>{
 const h=harness({fetchImpl:async()=>new Response('{}',{headers:{'content-type':'application/manifest+json'}})});
 await dispatchFetch(h,'https://pulsegrid.example/manifest.webmanifest');
 await Promise.all(h.background);
 assert.ok(h.stored.includes('/manifest.webmanifest'));
});

test('known static assets with no content type are not cached',async()=>{
 const h=harness({fetchImpl:async()=>new Response('unknown bytes')});
 await dispatchFetch(h,'https://pulsegrid.example/assets/unknown.css');
 await Promise.all(h.background);
 assert.ok(!h.stored.includes('/assets/unknown.css'));
});

test('only-if-cached requests return a cached asset without network access',async()=>{
 let fetched=0;
 const h=harness({cachedAsset:new Response('cached only'),fetchImpl:async()=>{fetched++;return new Response('network')}});
 const response=await dispatchFetch(h,'https://pulsegrid.example/assets/only-cached.js',{cache:'only-if-cached',mode:'same-origin'});
 assert.equal(await response.text(),'cached only');
 assert.equal(fetched,0);
});

test('only-if-cached requests return 504 on a cache miss without network access',async()=>{
 let fetched=0;
 const h=harness({fetchImpl:async()=>{fetched++;return new Response('network')}});
 const response=await dispatchFetch(h,'https://pulsegrid.example/assets/cache-miss.js',{cache:'only-if-cached',mode:'same-origin'});
 assert.equal(response.status,504);
 assert.equal(fetched,0);
});

test('force-cache requests serve an existing cache entry without refreshing',async()=>{
 let fetched=0;
 const h=harness({cachedAsset:new Response('cached forced'),fetchImpl:async()=>{fetched++;return new Response('network')}});
 const response=await dispatchFetch(h,'https://pulsegrid.example/assets/force-hit.js',{cache:'force-cache'});
 assert.equal(await response.text(),'cached forced');
 assert.equal(fetched,0);
});

test('force-cache requests fetch and cache on a miss',async()=>{
 let fetched=0;
 const h=harness({fetchImpl:async()=>{fetched++;return new Response('network',{headers:{'content-type':'text/javascript'}})}});
 const response=await dispatchFetch(h,'https://pulsegrid.example/assets/force-miss.js',{cache:'force-cache'});
 assert.equal(await response.text(),'network');
 assert.equal(fetched,1);
 assert.ok(h.stored.includes('/assets/force-miss.js'));
});

test('cache pruning treats versioned core URLs as runtime entries',async()=>{
 const h=harness({fetchImpl:async()=>new Response('body{}',{headers:{'content-type':'text/css'}})});
 let install;
 h.listeners.install({waitUntil(p){install=p}});
 await install;
 for(let i=0;i<106;i++){
  const response=await dispatchFetch(h,'https://pulsegrid.example/assets/styles.css?v='+i);
  await response;
  await Promise.all(h.background);
 }
 assert.equal(h.stored.length,120);
 assert.ok(h.stored.includes('/assets/styles.css'),'the exact core stylesheet URL remains protected');
 assert.ok(!h.stored.includes('/assets/styles.css?v=0'),'old query variants are pruned');
 assert.ok(h.stored.includes('/assets/styles.css?v=105'),'the newest query variant remains cached');
});

test('forced reload evicts an older cache entry when the response is no-store',async()=>{
 const h=harness({fetchImpl:async()=>new Response('private reload',{headers:{'cache-control':'no-store','content-type':'text/javascript'}})});
 h.stored.push('/assets/reload-policy.js');
 const response=await dispatchFetch(h,'https://pulsegrid.example/assets/reload-policy.js',{cache:'reload'});
 assert.equal(await response.text(),'private reload');
 await Promise.all(h.background);
 assert.ok(!h.stored.includes('/assets/reload-policy.js'));
});

test('request Cache-Control no-store bypasses service-worker interception',()=>{
 const h=harness();
 assert.equal(dispatchFetch(h,'https://pulsegrid.example/assets/header-no-store.js',{headers:{'cache-control':'no-store'}}),undefined);
 assert.deepEqual(h.opened,[]);
});

test('request Cache-Control no-cache bypasses cached assets and revalidates',async()=>{
 const h=harness({cachedAsset:new Response('stale'),fetchImpl:async()=>new Response('fresh',{headers:{'content-type':'text/javascript'}})});
 const response=await dispatchFetch(h,'https://pulsegrid.example/assets/header-no-cache.js',{headers:{'cache-control':'no-cache'}});
 assert.equal(await response.text(),'fresh');
 await Promise.all(h.background);
 assert.ok(h.stored.includes('/assets/header-no-cache.js'));
});

test('request Pragma no-cache bypasses cached assets and revalidates',async()=>{
 const h=harness({cachedAsset:new Response('stale'),fetchImpl:async()=>new Response('fresh',{headers:{'content-type':'text/javascript'}})});
 const response=await dispatchFetch(h,'https://pulsegrid.example/assets/pragma-no-cache.js',{headers:{pragma:'no-cache'}});
 assert.equal(await response.text(),'fresh');
 await Promise.all(h.background);
 assert.ok(h.stored.includes('/assets/pragma-no-cache.js'));
});

test('max-age zero responses are not persisted in the runtime cache',async()=>{
 const h=harness({fetchImpl:async()=>new Response('immediately stale',{headers:{'cache-control':'public, max-age=0','content-type':'text/javascript'}})});
 await dispatchFetch(h,'https://pulsegrid.example/assets/max-age-zero.js');
 await Promise.all(h.background);
 assert.ok(!h.stored.includes('/assets/max-age-zero.js'));
});

test('max-age zero responses evict previously cached assets',async()=>{
 const h=harness({fetchImpl:async()=>new Response('now stale',{headers:{'cache-control':'max-age=0','content-type':'text/javascript'}})});
 h.stored.push('/assets/max-age-flip.js');
 await dispatchFetch(h,'https://pulsegrid.example/assets/max-age-flip.js');
 await Promise.all(h.background);
 assert.ok(!h.stored.includes('/assets/max-age-flip.js'));
});

test('request Cache-Control max-age zero bypasses cached assets and revalidates',async()=>{
 const h=harness({cachedAsset:new Response('stale'),fetchImpl:async()=>new Response('fresh',{headers:{'content-type':'text/javascript'}})});
 const response=await dispatchFetch(h,'https://pulsegrid.example/assets/request-max-age-zero.js',{headers:{'cache-control':'max-age=0'}});
 assert.equal(await response.text(),'fresh');
 await Promise.all(h.background);
 assert.ok(h.stored.includes('/assets/request-max-age-zero.js'));
});

test('Vary Cookie responses are not persisted in the runtime cache',async()=>{
 const h=harness({fetchImpl:async()=>new Response('personalized',{headers:{'vary':'Cookie','content-type':'text/javascript'}})});
 await dispatchFetch(h,'https://pulsegrid.example/assets/vary-cookie.js');
 await Promise.all(h.background);
 assert.ok(!h.stored.includes('/assets/vary-cookie.js'));
});

test('Vary Authorization responses are not persisted in the runtime cache',async()=>{
 const h=harness({fetchImpl:async()=>new Response('credential-specific',{headers:{'vary':'Authorization','content-type':'text/javascript'}})});
 await dispatchFetch(h,'https://pulsegrid.example/assets/vary-auth.js');
 await Promise.all(h.background);
 assert.ok(!h.stored.includes('/assets/vary-auth.js'));
});

test('Vary Cookie responses evict previously cached asset copies',async()=>{
 const h=harness({fetchImpl:async()=>new Response('personalized now',{headers:{'vary':'Cookie','content-type':'text/javascript'}})});
 h.stored.push('/assets/cookie-policy-flip.js');
 await dispatchFetch(h,'https://pulsegrid.example/assets/cookie-policy-flip.js');
 await Promise.all(h.background);
 assert.ok(!h.stored.includes('/assets/cookie-policy-flip.js'));
});

test('navigation requests with Cache-Control no-store bypass service-worker interception',()=>{
 const h=harness();
 assert.equal(dispatchFetch(h,'https://pulsegrid.example/article.html',{mode:'navigate',headers:{'cache-control':'no-store'}}),undefined);
 assert.deepEqual(h.opened,[]);
});


test('cache-first asset refresh validates response MIME type against requested extension',async()=>{
 const h=harness({fetchImpl:async()=>new Response('not JavaScript',{headers:{'content-type':'text/plain'}})});
 const response=await dispatchFetch(h,'https://pulsegrid.example/assets/mismatched-cache-first.js');
 assert.equal(response.status,200);
 await Promise.all(h.background);
 assert.ok(!h.stored.includes('/assets/mismatched-cache-first.js'));
});
test('cache-first unknown asset extensions are never persisted',async()=>{
 const h=harness({fetchImpl:async()=>new Response('unclassified',{headers:{'content-type':'text/plain'}})});
 await dispatchFetch(h,'https://pulsegrid.example/assets/cache-first-unknown.unknown');
 await Promise.all(h.background);
 assert.ok(!h.stored.includes('/assets/cache-first-unknown.unknown'));
});
test('unknown asset extensions are not cached by default',async()=>{
 const h=harness({fetchImpl:async()=>new Response('unclassified',{headers:{'content-type':'text/plain'}})});
 await dispatchFetch(h,'https://pulsegrid.example/assets/unclassified.unknown');
 await Promise.all(h.background);
 assert.ok(!h.stored.includes('/assets/unclassified.unknown'));
});

test('AVIF assets are cached only with the AVIF MIME type',async()=>{
 const h=harness({fetchImpl:async()=>new Response('image',{headers:{'content-type':'image/avif'}})});
 await dispatchFetch(h,'https://pulsegrid.example/assets/photo.avif');
 await Promise.all(h.background);
 assert.ok(h.stored.includes('/assets/photo.avif'));
});

test('WebAssembly assets are cached only with the WebAssembly MIME type',async()=>{
 const h=harness({fetchImpl:async()=>new Response('module',{headers:{'content-type':'application/wasm'}})});
 await dispatchFetch(h,'https://pulsegrid.example/assets/module.wasm');
 await Promise.all(h.background);
 assert.ok(h.stored.includes('/assets/module.wasm'));
});


test('image assets with a mismatched MIME type are not cached',async()=>{
 const h=harness({fetchImpl:async()=>new Response('not an image',{headers:{'content-type':'text/plain'}})});
 await dispatchFetch(h,'https://pulsegrid.example/assets/photo.png');
 await Promise.all(h.background);
 assert.ok(!h.stored.includes('/assets/photo.png'));
});

test('font assets with a mismatched MIME type are not cached',async()=>{
 const h=harness({fetchImpl:async()=>new Response('not a font',{headers:{'content-type':'font/woff'}})});
 await dispatchFetch(h,'https://pulsegrid.example/assets/site.woff2');
 await Promise.all(h.background);
 assert.ok(!h.stored.includes('/assets/site.woff2'));
});


test('a definitive 404 response evicts a previously cached asset',async()=>{
 const h=harness({fetchImpl:async()=>new Response('missing',{status:404,headers:{'content-type':'text/plain'}})});
 h.stored.push('/assets/removed.js');
 const response=await dispatchFetch(h,'https://pulsegrid.example/assets/removed.js');
 assert.equal(response.status,404);
 await Promise.all(h.background);
 assert.ok(!h.stored.includes('/assets/removed.js'));
});

test('a successful response with the wrong MIME type evicts a stale cached asset',async()=>{
 const h=harness({fetchImpl:async()=>new Response('not javascript',{headers:{'content-type':'text/plain'}})});
 h.stored.push('/assets/retyped.js');
 await dispatchFetch(h,'https://pulsegrid.example/assets/retyped.js');
 await Promise.all(h.background);
 assert.ok(!h.stored.includes('/assets/retyped.js'));
});


test('navigation returns a successful network response when CacheStorage cannot open',async()=>{
 const h=harness({failCacheOpen:true,fetchImpl:async()=>new Response('<html>fresh page</html>',{headers:{'content-type':'text/html'}})});
 const response=await dispatchFetch(h,'https://pulsegrid.example/article.html',{mode:'navigate'});
 assert.equal(response.status,200);
 assert.match(await response.text(),/fresh page/);
});

test('force-cache requests fetch successfully when CacheStorage cannot open',async()=>{
 const h=harness({failCacheOpen:true,fetchImpl:async()=>new Response('network asset',{headers:{'content-type':'text/javascript'}})});
 const response=await dispatchFetch(h,'https://pulsegrid.example/assets/force-open-failure.js',{cache:'force-cache'});
 assert.equal(await response.text(),'network asset');
});

test('revalidation returns the network response when CacheStorage cannot open',async()=>{
 const h=harness({failCacheOpen:true,fetchImpl:async()=>new Response('revalidated asset',{headers:{'content-type':'text/javascript'}})});
 const response=await dispatchFetch(h,'https://pulsegrid.example/assets/revalidate-open-failure.js',{cache:'reload'});
 assert.equal(await response.text(),'revalidated asset');
 await Promise.all(h.background);
});

test('cache-first requests still fetch from network when CacheStorage cannot open',async()=>{
 const h=harness({failCacheOpen:true,fetchImpl:async()=>new Response('network despite cache failure',{headers:{'content-type':'text/javascript'}})});
 const response=await dispatchFetch(h,'https://pulsegrid.example/assets/cache-open-failure.js');
 assert.equal(await response.text(),'network despite cache failure');
 await Promise.all(h.background);
});

test('Cache-Control no-store request header bypasses service-worker interception',()=>{
 const h=harness();
 assert.equal(dispatchFetch(h,'https://pulsegrid.example/assets/header-no-store.js',{headers:{'cache-control':'public, no-store'}}),undefined);
 assert.deepEqual(h.opened,[]);
});

test('Cache-Control no-cache and max-age=0 request headers force network revalidation',async()=>{
 for(const directive of ['no-cache','max-age=0']){
  const h=harness({cachedAsset:new Response('stale'),fetchImpl:async()=>new Response('fresh',{headers:{'content-type':'text/javascript'}})});
  const response=await dispatchFetch(h,'https://pulsegrid.example/assets/header-revalidate.js',{headers:{'cache-control':directive}});
  assert.equal(await response.text(),'fresh',directive);
  await Promise.all(h.background);
  assert.ok(h.stored.includes('/assets/header-revalidate.js'),directive);
 }
});

test('Pragma no-cache request header forces network revalidation',async()=>{
 const h=harness({cachedAsset:new Response('stale'),fetchImpl:async()=>new Response('fresh',{headers:{'content-type':'text/javascript'}})});
 const response=await dispatchFetch(h,'https://pulsegrid.example/assets/pragma-revalidate.js',{headers:{pragma:'no-cache'}});
 assert.equal(await response.text(),'fresh');
 await Promise.all(h.background);
 assert.ok(h.stored.includes('/assets/pragma-revalidate.js'));
});

