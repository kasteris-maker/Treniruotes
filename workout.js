'use strict';
/* ===== Garsinis treneris (4 etapas) =====
   Moduli sistema: tiekėjai (providers) registruojami per Coach.register().
   'system' – įrenginio balsai (speechSynthesis). 'files' – lokalūs garso failai
   audio/<pack>/<raktas>.mp3 (pvz. būsimam FRIDAY ar JARVIS balsui). */
const Coach=(()=>{
  const PHR={prep:'Pasiruošk.',start:'Pradedam.',tense:'Įtempk raumenis.',relax:'Atpalaiduok.',rest:'Poilsis.',switch:'Keisk ranką.',switchLeg:'Keisk koją.',next:'Kitas pratimas.',done:'Treniruotė baigta.'};
  const providers={};let ac=null,gain=null;
  const cfg=()=>{S.cfg.audio=Object.assign({voice:true,beep:true,vib:true,silent:false,vol:.8,voiceURI:'',sel:'auto'},S.cfg.audio||{});return S.cfg.audio};
  const PACKS={'mb-lt1':'Įrašytas lietuviškas balsas 1','mb-lt2':'Įrašytas lietuviškas balsas 2'};
  const bufs={};
  function unlock(){try{if(!ac){ac=new (window.AudioContext||window.webkitAudioContext)();gain=ac.createGain();gain.connect(ac.destination)}if(ac.state==='suspended')ac.resume()}catch(e){}}
  function tone(freq,dur,at){if(!ac)return;const c=cfg();try{const o=ac.createOscillator(),g=ac.createGain();o.type='sine';o.frequency.value=freq;const t=ac.currentTime+(at||0);g.gain.setValueAtTime(0.0001,t);g.gain.exponentialRampToValueAtTime(Math.max(.001,.35*c.vol),t+.02);g.gain.exponentialRampToValueAtTime(.0001,t+dur);o.connect(g);g.connect(gain);o.start(t);o.stop(t+dur+.02)}catch(e){}}
  const PATTERN={prep:[[660,.15]],start:[[880,.25]],tense:[[880,.25]],relax:[[520,.3]],rest:[[520,.3]],switch:[[700,.12],[900,.12,.18]],switchLeg:[[700,.12],[900,.12,.18]],next:[[660,.12],[660,.12,.18]],done:[[660,.15],[880,.15,.2],[1100,.3,.4]]};
  function beepFor(key){(PATTERN[key]||[[800,.2]]).forEach(p=>tone(p[0],p[1],p[2]))}
  function vib(p){const c=cfg();if(c.silent||!c.vib)return;try{navigator.vibrate&&navigator.vibrate(p)}catch(e){}}
  function ltVoices(){try{return speechSynthesis.getVoices().filter(v=>/^lt/i.test(v.lang))}catch(e){return[]}}
  register('system',{
    available(){return 'speechSynthesis' in window},
    pickVoice(){const c=cfg();let vs=[];try{vs=speechSynthesis.getVoices()}catch(e){}const uri=c.sel.indexOf('sys:')===0?c.sel.slice(4):c.voiceURI;if(uri){const v=vs.find(x=>x.voiceURI===uri);if(v)return v}return vs.find(v=>/^lt/i.test(v.lang))||null},
    canSpeak(){return this.available()&&!!this.pickVoice()},
    speak(key,text){const v=this.pickVoice();if(!v)return false;try{speechSynthesis.cancel();const u=new SpeechSynthesisUtterance(text);u.voice=v;u.lang=v.lang;u.volume=cfg().vol;u.rate=1;speechSynthesis.speak(u);return true}catch(e){return false}}
  });
  /* Lokalūs garso failai: audio/<paketas>/<raktas>.mp3. Naujas balsas (pvz. FRIDAY, JARVIS) = naujas aplankas + įrašas PACKS. */
  function load(pack){Object.keys(PHR).forEach(k=>{const id=pack+'/'+k;if(bufs[id])return;bufs[id]='loading';fetch('audio/'+id+'.mp3').then(r=>r.arrayBuffer()).then(a=>new Promise((ok,no)=>ac.decodeAudioData(a,ok,no))).then(b=>bufs[id]=b).catch(()=>delete bufs[id])})}
  register('files',{
    canSpeak(pack){return !!PACKS[pack]},
    speak(key,text,pack){unlock();if(!ac)return false;const b=bufs[pack+'/'+key];if(!b||b==='loading'){load(pack);return false}try{const src=ac.createBufferSource(),g=ac.createGain();g.gain.value=Math.min(1,cfg().vol*1.2);src.buffer=b;src.connect(g);g.connect(gain);src.start();return true}catch(e){return false}}
  });
  function voicePlan(){const c=cfg();if(c.sel.indexOf('pack:')===0)return ['files',c.sel.slice(5)];if(c.sel.indexOf('sys:')===0)return ['system'];return providers.system.canSpeak()?['system']:['files','mb-lt1']}
  function preload(){unlock();const v=voicePlan();if(v[0]==='files'&&ac)load(v[1])}
  function register(name,p){providers[name]=p}
  function cue(key,extra){
    const c=cfg();if(c.silent)return;
    let spoke=false;
    if(c.voice){const v=voicePlan(),p=providers[v[0]];if(p&&p.canSpeak(v[1]))spoke=p.speak(key,(extra?extra+' ':'')+PHR[key],v[1])}
    if(!spoke&&c.beep){unlock();beepFor(key)}
    vib(key==='done'?[200,100,200,100,300]:key==='tense'||key==='start'?[180]:[90])
  }
  function tick(){const c=cfg();if(c.silent||!c.beep)return;unlock();tone(1000,.07)}
  return {PHR,PACKS,register,cue,tick,unlock,cfg,ltVoices,providers,preload,voicePlan};
})();
try{speechSynthesis.onvoiceschanged=()=>{if(typeof tab!=='undefined'&&tab==='rem')render(true)}}catch(e){}

/* ===== Treniruotės režimas (3 etapas) ===== */
const PHN={prep:'Pasiruošimas',tense:'Įtampa',move:'Judesys',rest:'Poilsis'};
function woSteps(e,first){
  const L=LIB[e.code]||{},T=(e.mins||1)*60,st=[];
  st.push({ph:'prep',s:first?15:10});
  const cyc=(n,w,r,side)=>{for(let i=0;i<n;i++){st.push({ph:'tense',s:w,c:i+1,n,side:side&&side(i)});if(r)st.push({ph:'rest',s:r,c:i+1,n,side:side&&side(i)})}};
  switch(e.code){
    case 'A1':{const p=PH[phase()-1];cyc(2,p[0],p[1]);break}
    case 'A2':cyc(2,10,50);break;
    case 'B1':cyc(8,5,10,i=>i<4?'Dešinė ranka':'Kairė ranka');break;
    case 'B2':cyc(6,8,10,i=>i<3?'Dešinė ranka':'Kairė ranka');break;
    case 'B3':cyc(6,4,6);st.push({ph:'rest',s:Math.max(0,T-60),tail:1});break;
    case 'C1':cyc(8,5,8,i=>i%2?'Kairė koja':'Dešinė koja');break;
    case 'C2':cyc(5,8,16);break;
    case 'C3':cyc(3,12,18);break;
    default:st.push({ph:'move',s:T});
  }
  return st.filter(x=>x.s>0);
}
let W=null,woTimer=null,woLock=null;
function woQueue(day,log){return day.exercises.filter(e=>!skipped(e,log))}
function woOpen(dayId){
  const key=ymd(new Date()),day=findDay(dayId);if(!day)return;
  const log=getLog(key,dayId);
  let ses=S.session&&S.session.date===key&&S.session.dayId===dayId?S.session:null;
  if(!ses){ses=S.session={date:key,dayId,ids:woQueue(day,log).map(e=>e.id),i:0,j:0,el:0,secs:0,started:false}}
  W={ses,day,log,paused:true,t0:0,last:Date.now(),note:''};
  Coach.cfg();
  let host=$('#wo');if(!host){host=document.createElement('div');host.id='wo';host.setAttribute('role','dialog');host.setAttribute('aria-modal','true');host.setAttribute('aria-label','Treniruotė');document.body.appendChild(host)}
  document.body.classList.add('wo-open');
  woDraw();
}
function woEx(i){return W.day.exercises.find(e=>e.id===W.ses.ids[i])}
function woStepsOf(i){const e=woEx(i);return e?woSteps(e,i===0):[]}
function woRemaining(){
  let ms=0;const ses=W.ses;
  for(let i=ses.i;i<ses.ids.length;i++){const st=woStepsOf(i);for(let j=(i===ses.i?ses.j:0);j<st.length;j++)ms+=st[j].s*1000}
  return Math.max(0,ms-ses.el);
}
function woTotal(){let ms=0;for(let i=0;i<W.ses.ids.length;i++)woStepsOf(i).forEach(s=>ms+=s.s*1000);return ms}
function fmtMS(ms){const t=Math.ceil(ms/1000);return Math.floor(t/60)+':'+pad(t%60)}
async function woWake(on){
  try{
    if(on&&'wakeLock' in navigator&&!woLock){woLock=await navigator.wakeLock.request('screen');woLock.addEventListener('release',()=>{woLock=null})}
    if(!on&&woLock){await woLock.release();woLock=null}
  }catch(e){woLock=null}
}
document.addEventListener('visibilitychange',()=>{if(W&&!W.paused&&document.visibilityState==='visible')woWake(true)});
function woSave(){save()}
function woCueStep(prevSide){
  const ses=W.ses,st=woStepsOf(ses.i)[ses.j];if(!st)return;
  const e=woEx(ses.i);
  if(st.ph==='prep'){Coach.cue(ses.i>0?'next':'prep');if(ses.i>0)setTimeout(()=>{},0)}
  else if(st.ph==='tense'){if(st.side&&prevSide&&st.side!==prevSide)Coach.cue(/koja/.test(st.side)?'switchLeg':'switch');else Coach.cue(st.c===1?'start':'tense')}
  else if(st.ph==='move')Coach.cue('start');
  else if(st.ph==='rest')Coach.cue(st.tail||st.s>=30?'rest':'relax');
}
function woAdvance(){
  const ses=W.ses,steps=woStepsOf(ses.i),prev=steps[ses.j];
  ses.j++;ses.el=0;
  if(ses.j>=steps.length){
    const e=woEx(ses.i);if(e){W.log.sets[e.id]=Array.from({length:Number(e.sets||1)},()=>true);if(W.log.skips)delete W.log.skips[e.id]}
    ses.i++;ses.j=0;
    if(ses.i>=ses.ids.length){woFinishScreen(true);return false}
  }
  woCueStep(prev&&prev.side);woSave();return true;
}
function woLoop(){
  if(!W||W.paused||W.screen)return;
  const now=Date.now(),ses=W.ses,st=woStepsOf(ses.i)[ses.j];
  if(!st){woFinishScreen(true);return}
  const dt=Math.min(now-W.last,2000);W.last=now;ses.secs+=dt/1000;
  ses.el=now-W.t0;
  const durMs=st.s*1000,left=durMs-ses.el;
  const sec=Math.ceil(left/1000);
  if(sec<=3&&sec>=1&&W.lastTick!==sec+':'+ses.i+':'+ses.j){W.lastTick=sec+':'+ses.i+':'+ses.j;if(!document.hidden)Coach.tick()}
  if(left<=0){
    const over=-left;
    if(!woAdvance())return;
    if(over>15000){W.paused=true;W.away=true;ses.el=0;woWake(false);woSave();woDraw();return}
    W.t0=now-(over<3000?over:0);ses.el=now-W.t0;
    woDraw();return;
  }
  woUpdate();
}
function woStart(){
  Coach.preload();const ses=W.ses;
  if(!ses.started){ses.started=true;woCueStep(null)}
  W.paused=false;W.away=false;W.t0=Date.now()-ses.el;W.last=Date.now();
  woWake(true);clearInterval(woTimer);woTimer=setInterval(woLoop,200);woSave();woDraw();
}
function woPause(){if(!W)return;W.paused=true;W.ses.el=Date.now()-W.t0;woWake(false);woSave();woDraw()}
function woJump(d){
  const ses=W.ses,ni=Math.max(0,Math.min(ses.ids.length-1,ses.i+d));
  ses.i=ni;ses.j=0;ses.el=0;W.t0=Date.now();W.last=Date.now();woCueStep(null);woSave();woDraw();
}
function woSkip(){
  const ses=W.ses,e=woEx(ses.i);if(!e)return;
  W.log.skips=W.log.skips||{};W.log.skips[e.id]='praleista treniruotės metu';
  ses.ids.splice(ses.i,1);ses.j=0;ses.el=0;W.t0=Date.now();W.last=Date.now();
  if(ses.i>=ses.ids.length){woFinishScreen(false);return}
  woCueStep(null);woSave();woDraw();
}
function woClose(){if(W&&!W.paused)woPause();clearInterval(woTimer);woWake(false);W=null;const h=$('#wo');if(h)h.remove();document.body.classList.remove('wo-open');render(true)}
function woFinishScreen(all){
  clearInterval(woTimer);W.paused=true;W.screen='finish';W.all=all;woWake(false);
  if(all)Coach.cue('done');woSave();woDraw();
}
function woSaveFinish(){
  const l=W.log,ses=W.ses;
  l.secs=Math.round((l.secs||0)+ses.secs);l.done=true;l.finishedAt=new Date().toISOString();
  const n=$('#woNote');if(n&&n.value.trim())l.note=(l.note?l.note+'\n':'')+n.value.trim();
  W.day.exercises.forEach(e=>{const st=l.sets[e.id]||[];const done=st.filter(Boolean).length>=Number(e.sets||1);if(!done&&!skipped(e,l)&&!(l.skips&&l.skips[e.id])){l.skips=l.skips||{};l.skips[e.id]='neatlikta'}});
  S.session=null;save();woClose();
}
function painRow(field,lbl,area){const v=(W.log[field]||{})[area];return '<div class="sw"><span>'+lbl+'</span><div class="chips">'+[0,1,2,3].map(x=>'<button class="chip '+(v===x?'on':'')+'" aria-pressed="'+(v===x)+'" data-wo="pain" data-f="'+field+'" data-a="'+area+'" data-v="'+x+'">'+x+'</button>').join('')+'</div></div>'}
function painBlock(field,title){return '<div class="wo-card"><b>'+title+'</b><div class="muted" style="margin:2px 0 4px">0 nieko, 3 stipriai. Neprivaloma.</div>'+painRow(field,'Petys','petys')+painRow(field,'Juosmuo','juosmuo')+painRow(field,'Kelis','kelis')+'</div>'}
const R_C=2*Math.PI*100;
function woDraw(){
  const h=$('#wo');if(!h||!W)return;const ses=W.ses;
  if(W.screen==='finish'){
    const done=ses.ids.length,sk=Object.keys(W.log.skips||{}).length;
    h.innerHTML='<div class="wo-wrap"><div class="wo-top"><span></span><b>Treniruotė baigta</b><button class="wo-x" data-wo="close" aria-label="Uždaryti">×</button></div><div class="wo-scroll"><div class="wo-sum"><div><b>'+fmtMS(ses.secs*1000)+'</b><span>laikas</span></div><div><b>'+W.day.exercises.filter(e=>(W.log.sets[e.id]||[]).some(Boolean)).length+'</b><span>pratimai</span></div><div><b>'+sk+'</b><span>praleista</span></div></div>'+painBlock('pain','Savijauta po treniruotės')+'<div class="wo-card"><label class="f" for="woNote">Pastabos</label><textarea id="woNote" style="min-height:70px;font-family:var(--body);font-size:16px" placeholder="Kaip jautėsi petys, juosmuo, kelis?"></textarea></div><p class="muted">Jei rytoj bus blogiau nei šiandien, nedidink krūvio.</p></div><div class="wo-ctl"><button class="primary big" data-wo="save">Išsaugoti</button></div></div>';
    return;
  }
  if(!ses.started){
    h.innerHTML='<div class="wo-wrap"><div class="wo-top"><span></span><b>'+esc(W.day.name)+'</b><button class="wo-x" data-wo="close" aria-label="Uždaryti">×</button></div><div class="wo-scroll"><div class="wo-card"><b>'+ses.ids.length+' pratimai · apie '+Math.round(woTotal()/60000)+' min</b>'+ses.ids.map((id,i)=>{const e=woEx(i);return '<div class="hist"><span><span class="code">'+esc(e.code||'')+'</span>'+esc(e.name)+'</span><span class="muted">'+fmtEx(e)+'</span></div>'}).join('')+'</div>'+painBlock('painBefore','Savijauta prieš treniruotę')+'<p class="muted">Jei kelis patinęs ar petys skauda, uždaryk ir pažymėk tai pagrindiniame lange. Tada tie pratimai bus praleisti.</p></div><div class="wo-ctl"><button class="primary big" data-wo="start">Pradėti</button></div></div>';
    return;
  }
  const e=woEx(ses.i),L=LIB[e.code]||{},steps=woStepsOf(ses.i),st=steps[ses.j]||steps[0],nx=woEx(ses.i+1);
  const tot=woTotal(),rem=woRemaining(),pct=tot?Math.round((1-rem/tot)*100):0;
  h.innerHTML='<div class="wo-wrap ph-'+st.ph+'"><div class="wo-top"><span class="muted">'+(ses.i+1)+' / '+ses.ids.length+'</span><b>Liko <span id="woRem">'+fmtMS(rem)+'</span></b><button class="wo-x" data-wo="close" aria-label="Sustabdyti ir uždaryti">×</button></div>'
  +'<div class="bar" style="margin:0 16px"><i id="woBar" style="width:'+pct+'%"></i></div>'
  +'<div class="wo-scroll"><div class="wo-ex"><span class="code">'+esc(e.code||'')+'</span><h2>'+esc(e.name)+'</h2></div>'
  +'<div class="wo-pill">'+PHN[st.ph]+(st.c?' · ciklas '+st.c+'/'+st.n:'')+'</div>'
  +(st.side?'<div class="wo-side">'+esc(st.side)+'</div>':'')
  +'<div class="wo-ring"><svg viewBox="0 0 220 220"><circle class="tr" cx="110" cy="110" r="100"/><circle id="woArc" class="pv" cx="110" cy="110" r="100" stroke-dasharray="'+R_C.toFixed(1)+'" stroke-dashoffset="0"/></svg><b id="woT">'+fmtMS(st.s*1000-ses.el)+'</b></div>'
  +(W.away?'<div class="banner warn">Pristabdyta, kol programėlė buvo uždaryta. Tęsk, kai būsi pasiruošęs.</div>':'')
  +'<div class="wo-card wo-how">'+(st.ph==='prep'&&L.start?'<p><b>Pradinė padėtis.</b> '+esc(L.start)+'</p><p><b>Atlikimas.</b> '+esc(L.do)+'</p>':'<p>'+esc(shortOf(e))+'</p>'+(L.avoid?'<p class="muted"><b>Venk.</b> '+esc(L.avoid)+'</p>':''))+(typeof mediaFor==='function'?mediaFor(e.code,true):'')+'</div>'
  +(nx?'<div class="muted wo-next">Toliau: '+esc(nx.name)+'</div>':'<div class="muted wo-next">Paskutinis pratimas</div>')
  +'</div><div class="wo-ctl"><div class="wo-row"><button data-wo="prev" aria-label="Ankstesnis pratimas" '+(ses.i===0?'disabled':'')+'>‹ Atgal</button><button class="primary wo-play" data-wo="'+(W.paused?'start':'pause')+'">'+(W.paused?(ses.el>0||ses.j>0||ses.i>0?'Tęsti':'Pradėti'):'Pauzė')+'</button><button data-wo="next" aria-label="Kitas pratimas" '+(ses.i>=ses.ids.length-1?'disabled':'')+'>Kitas ›</button></div><div class="wo-row"><button class="ghost" data-wo="skip">Praleisti pratimą</button><button class="ghost danger" data-wo="end">Baigti treniruotę</button></div></div></div>';
  woUpdate();
}
function woUpdate(){
  if(!W||W.screen)return;const ses=W.ses,st=woStepsOf(ses.i)[ses.j];if(!st)return;
  const el=W.paused?ses.el:Date.now()-W.t0,left=Math.max(0,st.s*1000-el);
  const t=$('#woT'),a=$('#woArc'),r=$('#woRem'),b=$('#woBar');
  if(t)t.textContent=fmtMS(left);
  if(a)a.setAttribute('stroke-dashoffset',(R_C*(1-left/(st.s*1000))).toFixed(1));
  const tot=woTotal(),rem=Math.max(0,woRemaining()-(W.paused?0:el-ses.el));
  if(r)r.textContent=fmtMS(rem);if(b)b.style.width=Math.round((1-rem/tot)*100)+'%';
}
document.addEventListener('click',ev=>{
  const el=ev.target.closest('[data-wo]');if(!el||el.disabled||!W)return;const a=el.dataset.wo;
  if(a==='start')woStart();
  else if(a==='pause')woPause();
  else if(a==='prev')woJump(-1);
  else if(a==='next')woJump(1);
  else if(a==='skip')woSkip();
  else if(a==='end'){woPause();woFinishScreen(false)}
  else if(a==='close')woClose();
  else if(a==='save')woSaveFinish();
  else if(a==='pain'){const f=el.dataset.f;W.log[f]=W.log[f]||{};const v=+el.dataset.v;W.log[f][el.dataset.a]=W.log[f][el.dataset.a]===v?undefined:v;save();const sc=$('.wo-scroll');const y=sc?sc.scrollTop:0;woDraw();const s2=$('.wo-scroll');if(s2)s2.scrollTop=y}
});
document.addEventListener('keydown',ev=>{if(!W||W.screen)return;if(ev.key===' '){ev.preventDefault();W.paused?woStart():woPause()}else if(ev.key==='Escape')woClose()});
