const CACHE="meu-ponto-web-shell-v18";
const ASSETS=["./","./index.html","./app.js","./payroll.js","./pdf-export.js","./icon.svg","./manifest.webmanifest"];
self.addEventListener("install",event=>{
 event.waitUntil(caches.open(CACHE).then(cache=>cache.addAll(ASSETS)).then(()=>self.skipWaiting()));
});
self.addEventListener("activate",event=>{
 event.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(k=>k.startsWith("meu-ponto-web-shell-")&&k!==CACHE).map(k=>caches.delete(k)))).then(()=>self.clients.claim()));
});
self.addEventListener("fetch",event=>{
 const request=event.request;
 if(request.method!=="GET")return;
 const url=new URL(request.url);
 if(url.origin!==self.location.origin)return;
 event.respondWith(fetch(request).then(response=>{
  if(response.ok&&response.type==="basic"){
   const copy=response.clone();caches.open(CACHE).then(cache=>cache.put(request,copy));
  }
  return response;
 }).catch(async()=>await caches.match(request)||await caches.match("./index.html")||Response.error()));
});
