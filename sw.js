/* Užgrūdintas 2.0 service worker. Keičiant programėlę padidink VERSION. */
const VERSION='2.2.0';
const CACHE='trenas-'+VERSION, RUNTIME='trenas-runtime';
const SHELL=['./','index.html','workout.js','media.js','manifest.json','icon-192.png','icon-512.png','icon-maskable-192.png','icon-maskable-512.png','favicon.png','media/A1.svg','media/A1-anim.svg','media/A2.svg','media/A2-anim.svg','media/A3.svg','media/A3-anim.svg','media/B1.svg','media/B1-anim.svg','media/B2.svg','media/B2-anim.svg','media/B3.svg','media/B3-anim.svg','media/C1.svg','media/C1-anim.svg','media/C2.svg','media/C2-anim.svg','media/C3.svg','media/C3-anim.svg','media/M0.svg','media/M0-anim.svg','media/M1.svg','media/M1-anim.svg','media/M2.svg','media/M2-anim.svg','media/M3.svg','media/M3-anim.svg','media/M4.svg','media/M4-anim.svg','media/M5.svg','media/M5-anim.svg','media/BR.svg','media/BR-anim.svg'];
self.addEventListener('install',e=>{e.waitUntil(caches.open(CACHE).then(c=>c.addAll(SHELL.map(u=>new Request(u,{cache:'reload'})))))});
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x!==CACHE&&x!==RUNTIME).map(x=>caches.delete(x)))).then(()=>self.clients.claim()))});
self.addEventListener('message',e=>{if(e.data==='SKIP_WAITING')self.skipWaiting();if(e.data==='VERSION'&&e.source)e.source.postMessage({version:VERSION})});
self.addEventListener('fetch',e=>{
  const r=e.request;if(r.method!=='GET')return;
  const u=new URL(r.url);
  if(u.hostname.endsWith('fonts.googleapis.com')||u.hostname.endsWith('fonts.gstatic.com')){
    e.respondWith(caches.open(RUNTIME).then(c=>c.match(r).then(m=>m||fetch(r).then(res=>{c.put(r,res.clone());return res}))).catch(()=>caches.match(r)));return;
  }
  if(u.origin!==location.origin)return;
  if(r.mode==='navigate'){
    e.respondWith(caches.match('index.html').then(m=>m||fetch(r)));return;
  }
  // Programėlės failai: iš talpyklos (tos pačios versijos), kad versija būtų nuosekli.
  e.respondWith(caches.match(r,{ignoreSearch:true}).then(m=>m||fetch(r)));
});
