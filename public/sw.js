const CACHE = "dcrafts-public-shell-v1";
const PUBLIC_FILES = ["/offline.html", "/icons/flower-192.png", "/icons/flower-512.png"];
self.addEventListener("install", event => { event.waitUntil(caches.open(CACHE).then(cache=>cache.addAll(PUBLIC_FILES))); });
self.addEventListener("activate", event => { event.waitUntil(caches.keys().then(names=>Promise.all(names.filter(name=>name.startsWith("dcrafts-public-shell-") && name!==CACHE).map(name=>caches.delete(name))))); });
self.addEventListener("fetch", event=>{
 const req=event.request;const url=new URL(req.url);
 if(req.method!=="GET" || url.origin!==self.location.origin)return;
 if(PUBLIC_FILES.includes(url.pathname) && !url.search){event.respondWith(caches.open(CACHE).then(async cache=>(await cache.match(req))||fetch(req)));return;}
 if(req.mode==="navigate")event.respondWith(fetch(req).catch(async()=>(await caches.match("/offline.html"))||Response.error()));
});
