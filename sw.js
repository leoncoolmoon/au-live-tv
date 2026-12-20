const V='au-tv-v13',SHELL=['./','index.html','manifest.webmanifest','radio.json','icon-192.png','icon-512.png',
'https://cdnjs.cloudflare.com/ajax/libs/hls.js/1.5.13/hls.min.js'];

self.addEventListener('install',e=>{
  e.waitUntil(caches.open(V).then(c=>c.addAll(SHELL)).catch(()=>{}));
  self.skipWaiting();
});

self.addEventListener('activate',e=>{
  e.waitUntil(caches.keys().then(k=>Promise.all(
    k.filter(x=>x!==V&&!x.startsWith('ads-')).map(x=>caches.delete(x))
  )));
  self.clients.claim();
});

self.addEventListener('fetch',e=>{
  const u=new URL(e.request.url);
  if(e.request.method!=='GET')return;
  if(/\.(m3u8?|ts|m4s|mp4|aac)$/i.test(u.pathname))return;            // never cache streams

  // Pages: network-first, so a new deploy shows up on the next load.
  if(e.request.mode==='navigate'||/\.html$/i.test(u.pathname)||u.pathname.endsWith('/')){
    e.respondWith(
      fetch(e.request).then(r=>{
        if(r&&r.ok){const c=r.clone();caches.open(V).then(x=>x.put(e.request,c))}
        return r;
      }).catch(async()=>{
        const hit=await caches.match(e.request);
        return hit||caches.match('index.html')||caches.match('./');
      })
    );
    return;
  }

  if(u.origin===location.origin&&/\.json$/.test(u.pathname)){          // network-first for data
    e.respondWith(fetch(e.request).then(r=>{const c=r.clone();caches.open(V).then(x=>x.put(e.request,c));return r}).catch(()=>caches.match(e.request)));
    return;
  }

  if(u.origin===location.origin||u.host==='cdnjs.cloudflare.com')
    e.respondWith(caches.match(e.request).then(r=>r||fetch(e.request)));
});
