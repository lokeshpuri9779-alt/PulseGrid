'use strict';

const CACHE = 'pulsegrid-static-v76-18';
const CORE = [
  '/', '/offline.html', '/tools.html', '/assets/styles.css', '/assets/app.js',
  '/assets/tool-runtime.js', '/assets/trend-visibility.mjs', '/assets/discovery-core.mjs',
  '/assets/listings.js', '/assets/listings-core.mjs', '/assets/runtime-config.js',
  '/assets/telemetry.js', '/data/tools.json', '/manifest.webmanifest', '/assets/icon-192.png'
];
const MAX_CACHE_ENTRIES = 120;
const NEVER_CACHE = new Set(['/admin.html','/data/trends.json','/data/deals.json','/data/opportunities.json']);
function hasUnsafeCachePolicy(response) {
  if (!response) return false;
  const cacheControl = (response.headers.get('cache-control') || '').toLowerCase();
  const directives = cacheControl.split(',').map(directive => directive.split('=', 1)[0].trim());
  const vary = (response.headers.get('vary') || '').split(',').map(name => name.trim().toLowerCase());
  const zeroMaxAge = cacheControl.split(',').some(value => {
    const [name, amount] = value.trim().split('=', 2);
    return name.trim() === 'max-age' && Number(String(amount || '').replace(/"/g, '').trim()) === 0;
  });
  return directives.some(directive => ['no-store', 'no-cache', 'private', 'must-revalidate'].includes(directive)) ||
    zeroMaxAge || vary.includes('*') || vary.includes('cookie') || vary.includes('authorization');
}
function isCacheableResponse(response, { navigation = false, request } = {}) {
  if (!response || response.status !== 200 || response.type !== 'basic' || response.redirected || hasUnsafeCachePolicy(response)) return false;
  const contentType = (response.headers.get('content-type') || '').split(';', 1)[0].trim().toLowerCase();
  if (navigation) return contentType === 'text/html';
  if (!contentType || contentType === 'text/html') return false;
  if (!request) return true;
  const pathname = new URL(request.url).pathname.toLowerCase();
  const extension = pathname.slice(pathname.lastIndexOf('.') + 1);
  const allowed = {
    css: ['text/css'],
    js: ['application/javascript', 'text/javascript', 'application/ecmascript', 'text/ecmascript'],
    mjs: ['application/javascript', 'text/javascript', 'application/ecmascript', 'text/ecmascript'],
    json: ['application/json'],
    webmanifest: ['application/manifest+json', 'application/json'],
    svg: ['image/svg+xml'],
    png: ['image/png'],
    jpg: ['image/jpeg'],
    jpeg: ['image/jpeg'],
    gif: ['image/gif'],
    webp: ['image/webp'],
    ico: ['image/x-icon', 'image/vnd.microsoft.icon'],
    woff: ['font/woff', 'application/font-woff'],
    woff2: ['font/woff2'],
    ttf: ['font/ttf', 'application/x-font-ttf'],
    otf: ['font/otf', 'application/x-font-opentype'],
    eot: ['application/vnd.ms-fontobject'],
    avif: ['image/avif'],
    bmp: ['image/bmp'],
    pdf: ['application/pdf'],
    mp4: ['video/mp4'],
    webm: ['video/webm'],
    wasm: ['application/wasm'],
    xml: ['application/xml', 'text/xml'],
    txt: ['text/plain'],
    csv: ['text/csv', 'application/csv'],
    mp3: ['audio/mpeg'],
    ogg: ['audio/ogg', 'video/ogg'],
  }[extension];
  return Boolean(allowed && allowed.includes(contentType));
}
async function updateCacheEntry(cache, request, response, options = {}) {
  if (isCacheableResponse(response, options)) {
    try { await putBounded(cache, request, response.clone()); } catch {}
  } else if (hasUnsafeCachePolicy(response) || response?.status === 404 || response?.status === 410 ||
      (response?.status === 200 && response.type === 'basic')) {
    // Do not let an older cached copy mask a definitive route/content change.
    // Preserve cached content for transient server errors and network failures.
    try { await cache.delete(request); } catch {}
  }
}

async function putBounded(cache, request, response) {
  await cache.put(request, response);
  const keys = await cache.keys();
  const protectedKeys = new Set(CORE.map(path => new URL(path, self.location.origin).href));
  const runtimeKeys = keys.filter(key => !protectedKeys.has(new URL(key.url).href));
  const excess = keys.length - MAX_CACHE_ENTRIES;
  if (excess > 0) {
    await Promise.all(runtimeKeys.slice(0, excess).map(key => cache.delete(key)));
  }
}

self.addEventListener('install', event => {
  event.waitUntil(caches.open(CACHE).then(cache => cache.addAll(CORE)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', event => {
  event.waitUntil(caches.keys().catch(() => [])
    .then(keys => Promise.all(keys
      .filter(key => key.startsWith('pulsegrid-static-') && key !== CACHE)
      .map(key => Promise.resolve().then(() => caches.delete(key)).catch(() => false))))
    .then(() => self.clients.claim()));
});
self.addEventListener('fetch', event => {
  const request=event.request;
  const requestCacheDirectives=(request.headers.get('cache-control')||'').toLowerCase().split(',').map(value=>value.trim());
  const requestHasDirective=name=>requestCacheDirectives.some(value=>value.split('=',1)[0].trim()===name);
  const requestZeroMaxAge=requestCacheDirectives.some(value=>{
    const [name,amount]=value.split('=',2);
    return name.trim()==='max-age'&&Number(String(amount||'').replace(/"/g,'').trim())===0;
  });
  const pragmaDirectives=(request.headers.get('pragma')||'').toLowerCase().split(',').map(value=>value.trim());
  const requestNoStore=request.cache==='no-store'||requestHasDirective('no-store');
  const requestNeedsRevalidation=request.cache==='reload'||request.cache==='no-cache'||requestHasDirective('no-cache')||requestZeroMaxAge||pragmaDirectives.includes('no-cache');
  if(request.method!=='GET'||requestNoStore)return;
  if(request.headers&&(request.headers.has('authorization')||request.headers.has('range')))return;
  const url=new URL(request.url);
  if(url.origin!==self.location.origin||url.pathname.startsWith('/api/')||NEVER_CACHE.has(url.pathname))return;
  if(request.cache==='only-if-cached'){
    event.respondWith(caches.match(request).then(cached=>cached||new Response('',{status:504,statusText:'Gateway Timeout'})));
    return;
  }
  if(request.mode==='navigate'||url.pathname.endsWith('.html')){
    event.respondWith((async()=>{
      try{const response=await fetch(request);if(!NEVER_CACHE.has(url.pathname)){try{const cache=await caches.open(CACHE);await updateCacheEntry(cache,request,response,{navigation:true,request})}catch{}}return response}
      catch{try{const cached=await caches.match(request);return cached||await caches.match('/offline.html')||new Response('Offline',{status:503,statusText:'Offline'})}catch{return new Response('Offline',{status:503,statusText:'Offline'})}}
    })());return;
  }
  if(url.pathname.startsWith('/assets/')||url.pathname.startsWith('/tools/')||url.pathname.startsWith('/categories/')||url.pathname.startsWith('/guides/')||url.pathname==='/data/tools.json'||url.pathname==='/manifest.webmanifest'){
    if(request.cache==='force-cache'&&!requestNeedsRevalidation){
      const forcePromise=(async()=>{
        let cache=null;
        try{cache=await caches.open(CACHE);const cached=await cache.match(request);if(cached)return cached}catch{}
        try{
          const response=await fetch(request);
          if(cache)await updateCacheEntry(cache,request,response,{request});
          return response;
        }catch{return new Response('Offline',{status:503,statusText:'Offline'})}
      })();
      event.respondWith(forcePromise);
      return;
    }
    if(requestNeedsRevalidation){
      const refreshPromise=fetch(request).then(async response=>{
        try{const cache=await caches.open(CACHE);await updateCacheEntry(cache,request,response,{request})}catch{}
        return response;
      });
      event.waitUntil(refreshPromise.then(()=>undefined,()=>undefined));
      event.respondWith(refreshPromise);
      return;
    }
    const cachePromise=caches.open(CACHE).catch(()=>null);
    const cachedPromise=cachePromise.then(cache=>cache?cache.match(request).catch(()=>null):null);
    const networkPromise=cachedPromise.then(async()=>{
      const cache=await cachePromise;
      try{
        const response=await fetch(request);
        if(cache)try{await updateCacheEntry(cache,request,response,{request})}catch{}
        return response;
      }catch{return null}
    });
    // Register background work synchronously while the fetch event is active.
    event.waitUntil(networkPromise.then(()=>undefined));
    event.respondWith(cachedPromise.then(cached=>cached||networkPromise).then(response=>response||new Response('Offline',{status:503,statusText:'Offline'})));
  }
});
