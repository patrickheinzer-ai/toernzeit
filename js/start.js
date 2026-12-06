/* Törnzeit – Startseite (ausgelagert wegen Content-Security-Policy) */
'use strict';
// Kopfzeile wird nach dem Hero deckend
const kopf=document.getElementById('kopf');
const fest=()=>kopf.classList.toggle('fest',scrollY>40);
addEventListener('scroll',fest,{passive:true});fest();

// Menü auf kleinen Bildschirmen
const knopf=document.getElementById('menue'),nav=document.getElementById('nav');
knopf.addEventListener('click',()=>{
  const offen=nav.classList.toggle('offen');
  knopf.setAttribute('aria-expanded',offen);
  if(offen)kopf.classList.add('fest');
});
nav.addEventListener('click',e=>{if(e.target.tagName==='A'){nav.classList.remove('offen');knopf.setAttribute('aria-expanded',false)}});

// Countdown pro Törn-Karte. Startzeit steht im Attribut data-start der jeweiligen .uhr
const uhren=[...document.querySelectorAll('.uhr[data-start]')].map(el=>({el,start:new Date(el.dataset.start),felder:el.querySelectorAll('b')}));
const pad=n=>String(n).padStart(2,'0');
function tick(){
  const jetzt=Date.now();
  for(const u of uhren){
    const ms=u.start-jetzt;
    if(ms<=0){ if(!u.el.classList.contains('vorbei')){u.el.classList.add('vorbei');u.el.textContent='Leinen los!';} continue; }
    const d=Math.floor(ms/864e5),h=Math.floor(ms%864e5/36e5),m=Math.floor(ms%36e5/6e4),s=Math.floor(ms%6e4/1e3);
    u.felder[0].textContent=d; u.felder[1].textContent=pad(h); u.felder[2].textContent=pad(m); u.felder[3].textContent=pad(s);
  }
}
tick();setInterval(tick,1000);

// «Reservieren»-Knöpfe auf den Karten wählen den Törn im Formular vor
document.querySelectorAll('a[data-wahl]').forEach(a=>a.addEventListener('click',()=>{
  const sel=document.getElementById('rToern'); if(sel&&[...sel.options].some(o=>o.value===a.dataset.wahl)){sel.value=a.dataset.wahl;sel.dispatchEvent(new Event('change'));}
}));
document.getElementById('jahr').textContent=new Date().getFullYear();

// Reservationsformular
const rForm=document.getElementById('resForm'),rToern=document.getElementById('rToern'),rPers=document.getElementById('rPersonen'),
      rEinzel=document.getElementById('einzelkabine'),rEinzelWrap=document.getElementById('einzelWrap'),rStand=document.getElementById('resStand'),
      rPunkte=document.getElementById('resPunkte'),rStandText=document.getElementById('resStandText'),rKnopf=document.getElementById('resKnopf'),rMeld=document.getElementById('resMeldung');
let plaetze={};
function punkte(el,z){el.innerHTML='';for(let i=0;i<z.plaetze;i++){const d=document.createElement('i');if(i<z.gebucht)d.className='g';else if(i<z.gebucht+z.reserviert)d.className='r';el.appendChild(d)}}
function toernWahl(){
  const z=plaetze[rToern.value]; if(!z){rStand.hidden=true;rEinzelWrap.hidden=true;return}
  rStand.hidden=false; punkte(rPunkte,z);
  rStandText.innerHTML=z.frei===0?'<b>Ausgebucht</b>, schreib mir für die Warteliste':`<b>${z.frei} von ${z.plaetze}</b> ${z.frei===1?'Platz':'Plätzen'} frei`;
  [...rPers.options].forEach(o=>o.disabled=Number(o.value)>z.frei); if(rPers.selectedOptions[0]?.disabled)rPers.value='1';
  rEinzelWrap.hidden=!z.einzelkabine; if(!z.einzelkabine)rEinzel.checked=false;
  rKnopf.disabled=z.frei===0; rKnopf.textContent=z.frei===0?'Ausgebucht':'Platz reservieren';
}
function fuelleToerns(){
  const akt=rToern.value; rToern.innerHTML='<option value="">Bitte wählen …</option>';
  for(const [id,z] of Object.entries(plaetze)){const o=document.createElement('option');o.value=id;o.textContent=`${z.name} · ${z.datum} · ${z.frei===0?'ausgebucht':z.frei+' frei'}`;rToern.appendChild(o)}
  const h=location.hash.match(/toern=([\w-]+)/); rToern.value=akt||(h&&plaetze[h[1]]?h[1]:''); toernWahl();
}
rToern.addEventListener('change',toernWahl);
rPers.addEventListener('change',()=>{rEinzel.disabled=rPers.value!=='1';if(rEinzel.disabled)rEinzel.checked=false});
rForm.addEventListener('submit',async e=>{
  e.preventDefault(); rMeld.className='res-meldung';
  const fd=new FormData(rForm); const body=Object.fromEntries(fd.entries()); body.einzelkabine=fd.get('einzelkabine')==='on';
  const fehl=m=>{rMeld.textContent=m;rMeld.className='res-meldung fehler'};
  if(!body.toern)return fehl('Bitte wähle einen Törn.');
  if(!body.name||body.name.trim().length<2)return fehl('Bitte gib deinen Namen an.');
  if(!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(body.email||''))return fehl('Bitte gib eine gültige E-Mail-Adresse an.');
  rKnopf.disabled=true; rKnopf.textContent='Wird gesendet …';
  try{
    const r=await fetch('/api/reservieren',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify(body)});
    const d=await r.json();
    if(!r.ok){fehl(d.fehler||'Das hat nicht geklappt. Bitte versuch es nochmals oder schreib mir direkt.');rKnopf.disabled=false;rKnopf.textContent='Platz reservieren';return}
    plaetze[body.toern]={...plaetze[body.toern],...d}; const gew=body.toern; rForm.reset(); rToern.value=gew; fuelleToerns(); zeigeKarten();
    rMeld.textContent='Danke, '+body.name.trim()+'! Dein Platz ist vorgemerkt. Ich melde mich in den nächsten Tagen per E-Mail bei dir.'; rMeld.className='res-meldung ok';
  }catch(err){fehl('Keine Verbindung. Bitte versuch es später nochmals.');rKnopf.disabled=false;rKnopf.textContent='Platz reservieren'}
});

// Freie Plätze pro Törn auf den Karten
function zeigeKarten(){const d=plaetze;
  document.querySelectorAll('.toern .frei[data-toern]').forEach(el=>{
    const z=d[el.dataset.toern]; if(!z){el.remove();return}
    const p=el.querySelector('.punkte'); p.innerHTML='';
    for(let i=0;i<z.plaetze;i++){const dot=document.createElement('i'); if(i<z.gebucht)dot.className='g'; else if(i<z.gebucht+z.reserviert)dot.className='r'; p.appendChild(dot);}
    el.querySelector('.freitext').innerHTML=z.frei===0?'<b>Ausgebucht</b>, Warteliste möglich':`<b>${z.frei} von ${z.plaetze}</b> ${z.frei===1?'Platz':'Plätzen'} frei`;
  });
}
fetch('/api/plaetze').then(r=>r.json()).then(d=>{plaetze=d;fuelleToerns();zeigeKarten()})
  .catch(()=>{document.querySelectorAll('.toern .frei').forEach(el=>el.remove());rToern.innerHTML='<option value="">Törns konnten nicht geladen werden</option>'});
