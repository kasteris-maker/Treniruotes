'use strict';
/* ===== Sinchronizavimas per privatų GitHub Gist =====
   Be serverio: duomenys saugomi vartotojo privačiame gist'e.
   Kiekvienas įrašas turi laiko žymę (u); sujungiant laimi naujesnis. */
const SYNC_KEY='treniruotes.sync',GIST_FILE='treniruotes-data.json',GIST_DESC='Užgrūdintas 2.0 – treniruočių duomenys';
let SY=(()=>{try{return JSON.parse(localStorage.getItem(SYNC_KEY))||{}}catch(e){return {}}})();
function sySave(){try{localStorage.setItem(SYNC_KEY,JSON.stringify(SY))}catch(e){}}
/* Laiko žymės: palyginame su paskutine nuotrauka ir pažymime pasikeitusius įrašus. */
let snap=null;
function stamp(){
  const now=Date.now(),cur={plan:JSON.stringify(S.plan),cfg:JSON.stringify(cfgSyncable()),checks:JSON.stringify(S.checks),logs:{}};
  Object.keys(S.logs).forEach(k=>{const l=Object.assign({},S.logs[k]);delete l.u;cur.logs[k]=JSON.stringify(l)});
  if(snap){
    if(cur.plan!==snap.plan)S.planU=now;
    if(cur.cfg!==snap.cfg)S.cfgU=now;
    if(cur.checks!==snap.checks)S.checksU=now;
    Object.keys(cur.logs).forEach(k=>{if(cur.logs[k]!==snap.logs[k])S.logs[k].u=now});
  }
  snap=cur;
}
const LOCAL_CFG=['notify','bg','audio','theme','phaseSnooze'];
function cfgSyncable(){const c=Object.assign({},S.cfg);LOCAL_CFG.forEach(k=>delete c[k]);return c}
function payload(){return {v:3,app:typeof APP_VER!=='undefined'?APP_VER:'',plan:S.plan,planU:S.planU||0,cfg:cfgSyncable(),cfgU:S.cfgU||0,checks:S.checks,checksU:S.checksU||0,logs:S.logs,deleted:S.deleted||{}}}
function merge(r){
  if(!r||!r.plan)return false;let ch=false;
  if((r.planU||0)>(S.planU||0)){S.plan=r.plan;S.planU=r.planU;ch=true}
  if((r.cfgU||0)>(S.cfgU||0)){LOCAL_CFG.forEach(k=>{if(k in S.cfg)r.cfg[k]=S.cfg[k]});S.cfg=Object.assign({},S.cfg,r.cfg);S.cfgU=r.cfgU;ch=true}
  if((r.checksU||0)>(S.checksU||0)){S.checks=r.checks||[];S.checksU=r.checksU;ch=true}
  Object.keys(r.logs||{}).forEach(k=>{const a=S.logs[k],b=r.logs[k];if(!a||(b.u||0)>(a.u||0)){S.logs[k]=b;ch=true}});
  return ch;
}
async function gh(path,opt){
  const res=await fetch('https://api.github.com'+path,Object.assign({headers:{'Authorization':'Bearer '+SY.token,'Accept':'application/vnd.github+json'}},opt||{}));
  if(res.status===401)throw new Error('Netinkamas raktas (token). Patikrink jį.');
  if(!res.ok)throw new Error('GitHub klaida '+res.status);
  return res.json();
}
async function syConnect(token){
  SY={token:token.trim()};
  const list=await gh('/gists?per_page=100');
  const g=list.find(x=>x.files&&x.files[GIST_FILE]);
  if(g)SY.gist=g.id;
  else{const n=await gh('/gists',{method:'POST',body:JSON.stringify({description:GIST_DESC,public:false,files:{[GIST_FILE]:{content:JSON.stringify(payload())}}})});SY.gist=n.id}
  sySave();return syncNow();
}
let syBusy=false;
async function syncNow(){
  if(!SY.token||!SY.gist||syBusy||!navigator.onLine)return;
  syBusy=true;SY.err='';
  try{
    stamp();
    const g=await gh('/gists/'+SY.gist);const f=g.files&&g.files[GIST_FILE];
    let remote=null;
    if(f){let txt=f.content;if(f.truncated){const r=await fetch(f.raw_url);txt=await r.text()}try{remote=JSON.parse(txt)}catch(e){}}
    const changed=merge(remote);
    if(changed){localStorage.setItem(KEY,JSON.stringify(S));snap=null;stamp()}
    const out=JSON.stringify(payload());
    if(!remote||out!==JSON.stringify(Object.assign({},remote,{app:payload().app})))await gh('/gists/'+SY.gist,{method:'PATCH',body:JSON.stringify({files:{[GIST_FILE]:{content:out}}})});
    SY.last=Date.now();sySave();
    if(changed&&!(typeof W!=='undefined'&&W))render(true);
  }catch(e){SY.err=e.message;sySave()}
  finally{syBusy=false;const el=document.getElementById('syStat');if(el)el.textContent=syStatus()}
}
function syStatus(){if(!SY.token)return 'neprijungta';if(SY.err)return 'klaida: '+SY.err;return SY.last?'sinchronizuota '+new Date(SY.last).toLocaleString('lt-LT',{month:'long',day:'numeric',hour:'2-digit',minute:'2-digit'}):'laukiama'}
let syT=null;
function syLater(){if(!SY.token)return;clearTimeout(syT);syT=setTimeout(syncNow,4000)}
window.addEventListener('online',()=>syncNow());
document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='visible')syncNow()});
function syncCard(){
  let h='<div class="card"><h2>Sinchronizavimas</h2><p class="muted">Telefonas ir kompiuteris naudos tuos pačius duomenis. Jie saugomi tavo privačiame GitHub Gist. Reikia GitHub rakto su leidimu tik „gist“.</p>';
  if(SY.token){
    h+='<div class="hist"><span>Būsena</span><span id="syStat" class="muted">'+esc(syStatus())+'</span></div><div class="row" style="margin-top:8px"><button class="primary" data-act="sy-now">Sinchronizuoti dabar</button><button class="ghost danger" data-act="sy-off">Atjungti</button></div><p class="muted" style="margin-bottom:0">Kitame įrenginyje įvesk tą patį raktą. Pirmas sujungimas sulies abiejų įrenginių istoriją.</p>';
  }else{
    h+='<ol class="muted" style="padding-left:20px;margin:8px 0"><li>Atidaryk <a href="https://github.com/settings/tokens/new?scopes=gist&description=Treniruotes" target="_blank" rel="noopener">github.com/settings/tokens/new</a> (pažymėta tik „gist“).</li><li>Galiojimą nustatyk, pvz., „No expiration“ arba 1 metams, ir spausk „Generate token“.</li><li>Nukopijuok raktą ir įklijuok čia.</li></ol><label class="f" for="syTok">GitHub raktas</label><input id="syTok" type="password" autocomplete="off" placeholder="ghp_…"><div id="syMsg" class="muted" style="margin:6px 0"></div><button class="primary" data-act="sy-on">Prijungti</button>';
  }
  return h+'</div>';
}
document.addEventListener('click',async ev=>{
  const el=ev.target.closest('[data-act^="sy-"]');if(!el)return;const a=el.dataset.act;
  if(a==='sy-on'){const t=($('#syTok')||{}).value||'';const m=$('#syMsg');if(!t.trim()){m.textContent='Įklijuok raktą.';return}m.textContent='Jungiamasi…';el.disabled=true;
    try{await syConnect(t);if(SY.err)throw new Error(SY.err);render(true)}catch(e){SY={};sySave();m.textContent='Nepavyko: '+e.message;el.disabled=false}}
  if(a==='sy-now'){el.disabled=true;await syncNow();el.disabled=false}
  if(a==='sy-off'){if(!confirm('Atjungti sinchronizavimą šiame įrenginyje? Duomenys liks ir čia, ir gist\'e.'))return;SY={};sySave();render(true)}
});
