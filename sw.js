/* Užgrūdintas 2.0 service worker. Keičiant programėlę padidink VERSION. */
const VERSION='2.6.0';
const CACHE='trenas-'+VERSION, RUNTIME='trenas-runtime';
const SHELL=['./','index.html','workout.js','media.js','sync.js','manifest.json','icon-192.png','icon-512.png','icon-maskable-192.png','icon-maskable-512.png','favicon.png','media/A1.svg','media/A1-anim.svg','media/A2.svg','media/A2-anim.svg','media/A3.svg','media/A3-anim.svg','media/B1.svg','media/B1-anim.svg','media/B2.svg','media/B2-anim.svg','media/B3.svg','media/B3-anim.svg','media/C1.svg','media/C1-anim.svg','media/C2.svg','media/C2-anim.svg','media/C3.svg','media/C3-anim.svg','media/M0.svg','media/M0-anim.svg','media/M1.svg','media/M1-anim.svg','media/M2.svg','media/M2-anim.svg','media/M3.svg','media/M3-anim.svg','media/M4.svg','media/M4-anim.svg','media/M5.svg','media/M5-anim.svg','media/BR.svg','media/BR-anim.svg','audio/mb-lt1/prep.mp3','audio/mb-lt1/start.mp3','audio/mb-lt1/tense.mp3','audio/mb-lt1/relax.mp3','audio/mb-lt1/rest.mp3','audio/mb-lt1/switch.mp3','audio/mb-lt1/switchLeg.mp3','audio/mb-lt1/next.mp3','audio/mb-lt1/done.mp3','audio/mb-lt2/prep.mp3','audio/mb-lt2/start.mp3','audio/mb-lt2/tense.mp3','audio/mb-lt2/relax.mp3','audio/mb-lt2/rest.mp3','audio/mb-lt2/switch.mp3','audio/mb-lt2/switchLeg.mp3','audio/mb-lt2/next.mp3','audio/mb-lt2/done.mp3'];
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

/* Fono priminimas (Periodic Background Sync, Android įdiegta PWA). */
const WDS=[6,0,1,2,3,4,5];
async function bgCheck(){
  const c=await caches.open('trenas-data');const r=await c.match('reminders.json');if(!r)return;
  const d=await r.json();if(!d.on)return;
  const now=new Date(),key=now.getFullYear()+'-'+String(now.getMonth()+1).padStart(2,'0')+'-'+String(now.getDate()).padStart(2,'0');
  if(key<d.start||key>d.end)return;
  const last=await c.match('last.txt');if(last&&(await last.text())===key)return;
  const wd=WDS[now.getDay()],day=d.days.find(x=>x.wd.includes(wd));if(!day)return;
  const [h,m]=(day.time||'21:00').split(':').map(Number);if(now.getHours()*60+now.getMinutes()>h*60+m)return;
  await self.registration.showNotification('Šiandien treniruotė '+(day.time||''),{body:day.name+'. Apie 10 min.',icon:'icon-192.png',badge:'icon-192.png',tag:'treniruote'});
  await c.put('last.txt',new Response(key));
}
self.addEventListener('periodicsync',e=>{if(e.tag==='treniruote')e.waitUntil(bgCheck())});
self.addEventListener('notificationclick',e=>{e.notification.close();e.waitUntil(self.clients.matchAll({type:'window'}).then(cs=>{for(const c of cs){if('focus' in c)return c.focus()}return self.clients.openWindow('./')}))});
