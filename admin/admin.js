/* Törnzeit – Verwaltung der Reservationen (ausgelagert wegen Content-Security-Policy) */
'use strict';
const $=s=>document.querySelector(s);
let pw=sessionStorage.getItem('tz-admin')||'';
const kopf=()=>({'authorization':'Bearer '+pw,'content-type':'application/json'});
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const datum=iso=>iso?new Date(iso).toLocaleDateString('de-CH',{day:'2-digit',month:'2-digit',year:'numeric'}):'';
function melde(t){const m=$('#meldung');m.textContent=t;m.classList.add('zeig');clearTimeout(m._t);m._t=setTimeout(()=>m.classList.remove('zeig'),2500)}

async function laden(){
  const r=await fetch('/api/admin',{headers:kopf()});
  if(r.status===401){abmelden();$('#loginFehler').textContent=pw?'Passwort falsch.':'';return}
  const d=await r.json();
  $('#login').hidden=true;$('#app').hidden=false;$('#abmelden').hidden=false;
  zeichne(d);
}
function abmelden(){pw='';sessionStorage.removeItem('tz-admin');$('#login').hidden=false;$('#app').hidden=true;$('#abmelden').hidden=true}

let zustand={};
function zeichne(d){
  zustand=d;
  $('#app').innerHTML=Object.entries(d).map(([id,t])=>{
    const g=t.plaetze?100*t.gebucht/t.plaetze:0, r=t.plaetze?100*t.reserviert/t.plaetze:0;
    const zeilen=t.eintraege.length?t.eintraege.map(e=>`
      <tr data-id="${e.id}" data-json="${esc(JSON.stringify(e))}">
        <td data-l="Name"><b>${esc(e.name)}</b><small>${esc(e.email)}${e.telefon?' · '+esc(e.telefon):''}</small>${e.bemerkung?`<small>«${esc(e.bemerkung)}»</small>`:''}</td>
        <td data-l="Plätze">${e.einzelkabine?'2 <small>1 Person, Kabine allein</small>':e.personen}</td>
        <td data-l="Status"><span class="status ${e.status}">${e.status}</span><small>${datum(e.erstellt)}${e.quelle==='admin'?' · manuell':''}</small></td>
        <td><div class="aktionen">
          ${e.status==='reserviert'
            ?`<button class="knopf klein voll" data-a="status" data-t="${id}" data-id="${e.id}" data-s="gebucht">Als gebucht bestätigen</button>`
            :`<button class="knopf klein" data-a="status" data-t="${id}" data-id="${e.id}" data-s="reserviert">Zurück auf reserviert</button>`}
          <button class="knopf klein" data-a="bearbeiten" data-t="${id}" data-id="${e.id}">Bearbeiten</button>
          <button class="knopf klein rot" data-a="loeschen" data-t="${id}" data-id="${e.id}" data-n="${esc(e.name)}">Löschen</button>
        </div></td>
      </tr>`).join(''):`<tr><td colspan="4" class="leer">Noch keine Reservationen.</td></tr>`;
    return `
    <section class="toern">
      <div class="toern-kopf">
        <div><h2>${esc(t.name)}</h2><p>${esc(t.datum)}</p></div>
        <div class="plaetze">
          <div>${t.frei}<small>frei</small></div>
          <div>${t.reserviert}<small>reserviert</small></div>
          <div>${t.gebucht}<small>gebucht</small></div>
          <div style="color:var(--dunst)">${t.plaetze}<small>Plätze total</small></div>
        </div>
      </div>
      <div class="balken" title="dunkel: gebucht, hell: reserviert"><span class="g" style="width:${g}%"></span><span class="r" style="width:${r}%"></span></div>
      <table>
        <thead><tr><th>Name</th><th>Plätze</th><th>Status</th><th></th></tr></thead>
        <tbody>${zeilen}</tbody>
      </table>
      <details>
        <summary>Eintrag manuell erfassen</summary>
        <form class="neu" data-t="${id}">
          <div><label>Name</label><input name="name" required></div>
          <div><label>E-Mail</label><input name="email" type="email"></div>
          <div><label>Telefon</label><input name="telefon"></div>
          <div><label>Personen</label><input name="personen" type="number" min="1" max="${t.plaetze}" value="1"></div>
          <div><label>Status</label><select name="status"><option>reserviert</option><option>gebucht</option></select></div>
          ${t.einzelkabine?`<label class="check"><input type="checkbox" name="einzelkabine"> Doppelkabine allein (2 Plätze)</label>`:''}
          <div class="breit"><label>Bemerkung</label><input name="bemerkung"></div>
          <div><button class="knopf voll" type="submit">Erfassen</button></div>
        </form>
      </details>
    </section>`;
  }).join('');
}

async function aktion(body){
  const r=await fetch('/api/admin',{method:'POST',headers:kopf(),body:JSON.stringify(body)});
  const d=await r.json();
  if(!r.ok){melde(d.fehler||'Fehler');return false}
  await laden();return true;
}

$('#loginForm').addEventListener('submit',e=>{e.preventDefault();pw=$('#pw').value;sessionStorage.setItem('tz-admin',pw);$('#loginFehler').textContent='';laden()});
$('#abmelden').addEventListener('click',abmelden);
$('#app').addEventListener('click',async e=>{
  const b=e.target.closest('button[data-a]');if(!b)return;
  if(b.dataset.a==='status'){if(await aktion({aktion:'status',toern:b.dataset.t,id:b.dataset.id,status:b.dataset.s}))melde(b.dataset.s==='gebucht'?'Als gebucht bestätigt':'Auf reserviert gesetzt')}
  if(b.dataset.a==='bearbeiten'){
    const tr=b.closest('tr'); const e=JSON.parse(tr.dataset.json); const t=zustand[b.dataset.t];
    tr.classList.add('edit');
    tr.innerHTML=`<td colspan="4"><form class="editform" data-t="${b.dataset.t}" data-id="${e.id}">
      <div><label>Name</label><input name="name" value="${esc(e.name)}" required></div>
      <div><label>E-Mail</label><input name="email" type="email" value="${esc(e.email)}"></div>
      <div><label>Telefon</label><input name="telefon" value="${esc(e.telefon)}"></div>
      <div><label>Personen</label><input name="personen" type="number" min="1" max="${t.plaetze}" value="${e.personen}"></div>
      ${t.einzelkabine?`<label class="check"><input type="checkbox" name="einzelkabine" ${e.einzelkabine?'checked':''}> Kabine allein (2 Plätze)</label>`:''}
      <div class="breit"><label>Bemerkung</label><input name="bemerkung" value="${esc(e.bemerkung)}"></div>
      <div class="knoepfe"><button class="knopf voll" type="submit">Speichern</button><button class="knopf" type="button" data-a="abbrechen">Abbrechen</button></div>
    </form></td>`;
    tr.querySelector('input[name=name]').focus();
  }
  if(b.dataset.a==='abbrechen'){laden()}
  if(b.dataset.a==='loeschen'){if(confirm(`${b.dataset.n} wirklich löschen?`)&&await aktion({aktion:'loeschen',toern:b.dataset.t,id:b.dataset.id}))melde('Gelöscht')}
});
$('#app').addEventListener('submit',async e=>{
  const ef=e.target.closest('form.editform');
  if(ef){e.preventDefault();const fd=new FormData(ef);const body={aktion:'bearbeiten',toern:ef.dataset.t,id:ef.dataset.id};
    for(const [k,v] of fd.entries())body[k]=v;body.einzelkabine=fd.get('einzelkabine')==='on';
    if(await aktion(body))melde('Gespeichert');return}
  const f=e.target.closest('form.neu');if(!f)return;e.preventDefault();
  const fd=new FormData(f);const body={aktion:'neu',toern:f.dataset.t};
  for(const [k,v] of fd.entries())body[k]=v;body.einzelkabine=fd.get('einzelkabine')==='on';
  if(await aktion(body))melde('Erfasst');
});
if(pw)laden();
