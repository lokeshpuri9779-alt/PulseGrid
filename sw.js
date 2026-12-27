'use strict';

const CACHE = 'pulsegrid-static-v76-8';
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
  const vary = (response.headers.get('vary') || '').split(',').map(name => name.trim());
  return directives.some(directive => ['no-store', 'no-cache', 'private', 'must-revalidate'].includes(directive)) || vary.includes('*');
}
function isCacheableResponse(response, { navigation = false } = {}) {
  if (!response || response.status !== 200 || response.type !== 'basic' || response.redirected || hasUnsafeCachePolicy(response)) return false;
  const contentType = (response.headers.get('content-type') || '').toLowerCase();
  if (navigation) return contentType.includes('text/html');
  return !contentType.includes('text/html');
}

async function putBounded(cache, request, response) {
  await cache.put(request, response);
  const keys = await cache.keys();
  const protectedKeys = new Set(CORE);
  const runtimeKeys = keys.filter(key => !protectedKeys.has(new URL(key.url).pathname));
  const excess = keys.length - MAX_CACHE_ENTRIES;
  if (excess > 0) {
    await Promise.all(runtimeKeys.slice(0, excess).map(key => cache.delete(key)));
  }
}

self.addEventListener('install', event => {
  event.waitUntil(caches.open(CACHE).then(cache => cache.addAll(CORE)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', event => {
  event.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(key => key.startsWith('pulsegrid-static-') && key !== CACHE).map(key => caches.delete(key)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', event => {
  const request=event.request;
  if(request.method!=='GET')return;
  if(request.headers&&(request.headers.has('authorization')||request.headers.has('range')))return;
  const url=new URL(request.url);
  if(url.origin!==self.location.origin||url.pathname.startsWith('/api/')||NEVER_CACHE.has(url.pathname))return;
  if(request.mode==='navigate'||url.pathname.endsWith('.html')){
    event.respondWith((async()=>{
      try{const response=await fetch(request);if(isCacheableResponse(response,{navigation:true})&&!NEVER_CACHE.has(url.pathname)){const cache=await caches.open(CACHE);await putBounded(cache,request,response.clone())}return response}
      catch{const cached=await caches.match(request);return cached||caches.match('/offline.html')}
    })());return;
  }
  if(url.pathname.startsWith('/assets/')||url.pathname.startsWith('/tools/')||url.pathname.startsWith('/categories/')||url.pathname.startsWith('/guides/')||url.pathname==='/data/tools.json'||url.pathname==='/manifest.webmanifest'){
    if(request.cache==='no-store'){
      event.respondWith(fetch(request));
      return;
    }
    if(request.cache==='reload'||request.cache==='no-cache'){
      const refreshPromise=fetch(request).then(async response=>{
        const cache=await caches.open(CACHE);
        if(isCacheableResponse(response)){try{await putBounded(cache,request,response.clone())}catch{}}
        else if(hasUnsafeCachePolicy(response)){try{await cache.delete(request)}catch{}}
        else if(hasUnsafeCachePolicy(response)){try{await cache.delete(request)}catch{}}
        return response;
      });
      event.waitUntil(refreshPromise.then(()=>undefined,()=>undefined));
      event.respondWith(refreshPromise);
      return;
    }
    const cachePromise=caches.open(CACHE);
    const cachedPromise=cachePromise.then(cache=>cache.match(request));
    const networkPromise=cachedPromise.then(async()=>{
      const cache=await cachePromise;
      try{
        const response=await fetch(request);
        if(isCacheableResponse(response)){try{await putBounded(cache,request,response.clone())}catch{}}
        return response;
      }catch{return null}
    });
    // Register background work synchronously while the fetch event is active.
    event.waitUntil(networkPromise.then(()=>undefined));
    event.respondWith(cachedPromise.then(cached=>cached||networkPromise).then(response=>response||new Response('Offline',{status:503,statusText:'Offline'})));
  }
});
