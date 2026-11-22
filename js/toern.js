/* Törnzeit – Törnseiten (ausgelagert wegen Content-Security-Policy).
   Welcher Törn gemeint ist, steht im Attribut data-toern des <script>-Tags. */
'use strict';
(function(){
  const navToggle = document.getElementById('navToggle');
  const navLinks = document.getElementById('navLinks');
  navToggle.addEventListener('click', () => navLinks.classList.toggle('open'));
  navLinks.querySelectorAll('a').forEach(a => a.addEventListener('click', () => navLinks.classList.remove('open')));

  const lightbox = document.getElementById('lightbox');
  const lightboxImg = document.getElementById('lightboxImg');
  const lightboxCap = document.getElementById('lightboxCap');
  document.querySelectorAll('#gallery .mcard').forEach(card => {
    card.addEventListener('click', () => {
      lightboxImg.src = card.dataset.full;
      lightboxCap.textContent = card.querySelector('h3').textContent;
      lightbox.classList.add('open');
    });
  });
  document.getElementById('lightboxClose').addEventListener('click', () => lightbox.classList.remove('open'));
  lightbox.addEventListener('click', (e) => { if(e.target === lightbox) lightbox.classList.remove('open'); });
  document.addEventListener('keydown', (e) => { if(e.key === 'Escape') lightbox.classList.remove('open'); });

  const itinTabs = document.querySelectorAll('.itin-tab');
  const itinDays = document.querySelectorAll('.itin-day');
  let itinIndex = 0;
  function setItinDay(i){
    itinIndex = (i + itinDays.length) % itinDays.length;
    itinTabs.forEach(t => t.classList.toggle('active', Number(t.dataset.day) === itinIndex));
    itinDays.forEach(d => d.classList.toggle('active', Number(d.dataset.day) === itinIndex));
  }
  itinTabs.forEach(t => t.addEventListener('click', () => setItinDay(Number(t.dataset.day))));
  document.getElementById('itinPrev').addEventListener('click', () => setItinDay(itinIndex - 1));
  document.getElementById('itinNext').addEventListener('click', () => setItinDay(itinIndex + 1));

  document.querySelectorAll('.packcol .rm').forEach(btn => {
    btn.addEventListener('click', () => btn.closest('li').remove());
  });
  document.querySelectorAll('.packcol').forEach(col => {
    const input = col.querySelector('.addrow input');
    const addBtn = col.querySelector('.addrow button.add');
    const list = col.querySelector('ul');
    function addItem(){
      const val = input.value.trim();
      if(!val) return;
      const li = document.createElement('li');
      const lab = document.createElement('label'), cb = document.createElement('input'), rm = document.createElement('button');
      cb.type = 'checkbox'; lab.append(cb, ' ' + val);
      rm.className = 'rm'; rm.setAttribute('aria-label', 'Entfernen'); rm.textContent = '✕';
      li.append(lab, rm);
      list.appendChild(li);
      li.querySelector('.rm').addEventListener('click', () => li.remove());
      input.value = '';
      input.focus();
    }
    addBtn.addEventListener('click', addItem);
    input.addEventListener('keydown', (e) => { if(e.key === 'Enter'){ e.preventDefault(); addItem(); } });
  });
})();

(function(){
  const T=(document.currentScript&&document.currentScript.dataset.toern)||'woche-1';
  const frei=document.getElementById('resFrei'), freiText=document.getElementById('resFreiText');
  const bg=document.getElementById('resBalkenG'), br=document.getElementById('resBalkenR');
  const form=document.getElementById('resForm'), knopf=document.getElementById('resKnopf'), meld=document.getElementById('resMeldung');
  const pers=document.getElementById('rPersonen'), einzel=document.getElementById('einzelkabine');
  function zeige(z){
    frei.textContent=z.frei; freiText.textContent=(z.frei===1?'Platz frei':'Plätze frei')+' von '+z.plaetze;
    bg.style.width=(100*z.gebucht/z.plaetze)+'%'; br.style.width=(100*z.reserviert/z.plaetze)+'%';
    if(z.frei===0){knopf.disabled=true; knopf.textContent='Ausgebucht'; freiText.textContent='Plätze frei, schreib mir für die Warteliste';}
    [...pers.options].forEach(o=>o.disabled=Number(o.value)>z.frei);
  }
  fetch('/api/plaetze').then(r=>r.json()).then(d=>{if(d[T])zeige(d[T]);}).catch(()=>{frei.textContent='–';});
  if(einzel){ pers.addEventListener('change',()=>{einzel.disabled=pers.value!=='1'; if(einzel.disabled)einzel.checked=false;}); }
  form.addEventListener('submit',async e=>{
    e.preventDefault(); meld.className='res-meldung';
    const fd=new FormData(form); const body=Object.fromEntries(fd.entries()); body.einzelkabine=fd.get('einzelkabine')==='on';
    if(!body.name||body.name.trim().length<2){meld.textContent='Bitte gib deinen Namen an.'; meld.className='res-meldung fehler'; return;}
    if(!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(body.email||'')){meld.textContent='Bitte gib eine gültige E-Mail-Adresse an.'; meld.className='res-meldung fehler'; return;}
    knopf.disabled=true; const alt=knopf.textContent; knopf.textContent='Wird gesendet …';
    try{
      const r=await fetch('/api/reservieren',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify(body)});
      const d=await r.json();
      if(!r.ok){meld.textContent=d.fehler||'Das hat nicht geklappt. Bitte versuch es nochmals oder schreib mir direkt.'; meld.className='res-meldung fehler'; knopf.disabled=false; knopf.textContent=alt; return;}
      zeige(d); form.reset();
      meld.textContent='Danke, '+body.name.trim()+'! Dein Platz ist vorgemerkt. Ich melde mich in den nächsten Tagen per E-Mail bei dir.'; meld.className='res-meldung ok';
      knopf.textContent=alt; knopf.disabled=d.frei===0;
    }catch(err){meld.textContent='Keine Verbindung. Bitte versuch es später nochmals.'; meld.className='res-meldung fehler'; knopf.disabled=false; knopf.textContent=alt;}
  });
})();
