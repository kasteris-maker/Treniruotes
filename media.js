'use strict';
/* ===== Pratimų vaizdinė biblioteka (5 etapas) =====
   Kiekvienas pratimas gali turėti: aprašymą (LIB), aktyvius raumenis (MUSCLES),
   statinį paveikslėlį ir pasikartojančią animaciją (MEDIA). Failai laikomi
   aplanke media/ ir talpinami service worker'iu, todėl veikia be interneto.
   Naujam pratimui: įdėk media/<KODAS>.svg ir media/<KODAS>-anim.svg,
   tada pridėk įrašą į MEDIA. */
const MEDIA_CODES=['A1','A2','A3','B1','B2','B3','C1','C2','C3','M0','M1','M2','M3','M4','M5','BR'];
const MEDIA={};MEDIA_CODES.forEach(c=>MEDIA[c]={img:'media/'+c+'.svg',anim:'media/'+c+'-anim.svg'});
const MUSCLES={A1:['core'],A2:['glutes','hams'],A3:['core','hips'],B1:['biceps'],B2:['forearm'],B3:['upper'],C1:['quads'],C2:['calves'],C3:['glutes'],M0:['quads','calves'],M1:['shoulder'],M2:['upper'],M3:['lower','hips'],M4:['calves'],M5:['hips']};
const MUSCLE_LT={core:'pilvo ir liemens raumenys',glutes:'sėdmenys',hams:'šlaunų užpakalinė dalis',hips:'klubai',biceps:'bicepsas',forearm:'dilbis ir plaštaka',upper:'viršutinė nugara, mentės',quads:'šlaunų priekis',calves:'blauzdos',shoulder:'petys',lower:'juosmuo'};
function bodyMap(m){
  const on=k=>m.includes(k)?'var(--accent)':'var(--soft)';
  const base='fill="var(--soft)"';
  const fig=(x,front)=>'<g transform="translate('+x+',0)"><circle cx="30" cy="12" r="9" '+base+'/>'
   +'<rect x="16" y="24" width="28" height="40" rx="8" fill="'+(front?on('core'):on('upper'))+'"/>'
   +(front?'':'<rect x="19" y="48" width="22" height="14" rx="5" fill="'+on('lower')+'"/>')
   +'<rect x="4" y="26" width="10" height="24" rx="5" fill="'+(front?on('biceps'):on('shoulder'))+'"/><rect x="46" y="26" width="10" height="24" rx="5" fill="'+(front?on('biceps'):on('shoulder'))+'"/>'
   +'<rect x="3" y="52" width="9" height="20" rx="4.5" fill="'+on('forearm')+'"/><rect x="48" y="52" width="9" height="20" rx="4.5" fill="'+on('forearm')+'"/>'
   +'<rect x="16" y="64" width="28" height="12" rx="6" fill="'+(front?on('hips'):on('glutes'))+'"/>'
   +'<rect x="16" y="78" width="12" height="30" rx="6" fill="'+(front?on('quads'):on('hams'))+'"/><rect x="32" y="78" width="12" height="30" rx="6" fill="'+(front?on('quads'):on('hams'))+'"/>'
   +'<rect x="17" y="110" width="10" height="28" rx="5" fill="'+(front?'var(--soft)':on('calves'))+'"/><rect x="33" y="110" width="10" height="28" rx="5" fill="'+(front?'var(--soft)':on('calves'))+'"/>'
   +'<text x="30" y="152" text-anchor="middle" font-size="10" fill="var(--muted)">'+(front?'priekis':'nugara')+'</text></g>';
  return '<svg class="bodymap" viewBox="0 0 140 156" role="img" aria-label="Aktyvūs raumenys: '+esc(m.map(k=>MUSCLE_LT[k]).join(', '))+'">'+fig(4,true)+fig(76,false)+'</svg>';
}
function mediaFor(code,compact){
  const md=MEDIA[code],m=MUSCLES[code]||[];
  let h='';
  if(md&&md.anim)h+='<img class="exanim" src="'+md.anim+'" alt="Animacija: '+esc((LIB[code]||{}).name||'')+'" loading="lazy">';
  if(compact)return h;
  if(md&&md.img)h+='<img class="exstatic" src="'+md.img+'" alt="Pradinė ir galinė padėtis" loading="lazy">';
  if(m.length)h+='<div class="muscles">'+bodyMap(m)+'<div><b>Aktyvūs raumenys</b><div class="muted">'+esc(m.map(k=>MUSCLE_LT[k]).join(', '))+'</div></div></div>';
  return h;
}
