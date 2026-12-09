const descriptions = [
 'Vinna stöðvast og menn þurfa að bíða.',
 'Vinna heldur áfram en með skertum afköstum.',
 'Vinna stöðvast og menn þurfa að færa sig í annað verk eða á annað svæði.',
 'Slys, hætta eða tjón á búnaði.',
 'Vinna umfram það sem upphaflega var gert ráð fyrir.',
 'Aðrar truflanir.'
];

function rewards(){
 const mine=visibleRows().filter(r=>r.author===people[0]);
 const approved=mine.filter(approvalBonus).length;
 popup('Mín prik',`<div class="pad">
  <div class="reward-total">${mine.length+approved} prik</div>
  <p>${mine.length} fyrir skráningar · ${approved} fyrir samþykki</p>
  <p>Þú færð eitt prik fyrir hvert skráð atvik og annað þegar verkstjóri samþykkir það í fyrsta sinn.</p>
  <small>Öll þín atvik í sýniútgáfunni á þessu tæki telja með.</small>
  ${mine.sort((a,b)=>b.id-a.id).map(r=>`<div class="line reward-row"><span>${r.received?uid(r):'Í bið'} · ${kinds[r.kind]}</span><b>${earned(r)} prik</b></div>`).join('')}
 </div>`);
}

function fieldChoice(kind, index) {
 return `<button class="choice" onclick="register(${index})">
  <span class="symbol" style="color:${colors[index]};background:${colors[index]}16">${icon(glyphs[index],27)}</span>
  <span>${kind}<small>${descriptions[index]}</small></span>
 </button>`;
}

function fieldRow(row) {
 return `<button class="field-row" onclick="showRecord(${row.id})">
  <span class="row"><span style="color:${colors[row.kind]}">${icon(glyphs[row.kind],20)}</span>
   <span>${kinds[row.kind]}<small>${esc(areaLabel(row))} · ${row.created.slice(11,16)}</small></span>
  </span>
  <span class="right">${row.received?uid(row):'Bíður sendingar'}
   <small>${row.received?statusNames[row.status]:'Vistað í síma'}</small>
  </span>
 </button>`;
}

function renderField() {
 const mine=sorted().filter(row=>row.author===people[0]);
 const recent=mine.filter(row=>row.created.slice(0,10)===today()||!row.received);
 const pending=mine.filter(row=>!row.received).length;
 if($('submitLabel'))$('submitLabel').textContent=online()?'Skrá atvik':'Vista í biðröð';
 $('shell').innerHTML=`
  <div class="field-top">
   <div class="line">
    <div class="brand">${brand}</div>
    <button class="signal" onclick="connection()">${icon(online()?'Wifi':'WifiOff')} ${online()?'Í sambandi':'Án sambands'}</button>
   </div>
  </div>
  <main class="field-main">
   <div class="line job"><span class="row">${icon('Building2')} Landspítalinn - Áfangi 2</span><small>Sýniútgáfa</small></div>
   <div class="line field-title"><h1>Skrá atvik</h1>
   <button class="prik" onclick="rewards()">${icon('BadgeCheck')} ${sum(mine,earned)} prik</button></div>
   <div class="field-choices">${productionKinds.map(i=>fieldChoice(kinds[i],i)).join('')}</div>
   ${showSafety?`<button class="safety-link" onclick="register(3)">${icon('ShieldAlert',21)} Skrá öryggistilvik</button>`:''}
   ${pending?btn('Í bið á þessu tæki · '+pending,'connection()','CloudOff','notice'):''}
   <div class="line today"><h2>Mín atvik</h2><small>${date(today())}</small></div>
   <section class="card">${recent.map(fieldRow).join('')||'<p class="empty">Engin atvik skráð í dag.</p>'}</section>
   <a class="supervisor" href="../">${icon('ClipboardCheck')} Yfirlit verkstjóra</a>
   <footer>${esc(people[0])} · Sýnigögn vistast í þessum vafra.</footer>
  </main>`;
}

function showRecord(id) {
 const row=state.rows.find(item=>item.id===id);
 popup(originalKind(row),`<div class="pad">
  <div class="line"><b>${row.received?uid(row):'Bíður sendingar'}</b>${row.received?badge(row):''}</div>
  <p>${esc(areaLabel(row))} · ${row.original.count} starfsm.</p>
  <p>${esc(row.original.safety)} ${esc(row.original.desc)}</p>
  <p class="reward-note">${earned(row)} prik · ${approvalBonus(row)?"Skráning og samþykki":"Skráning"}</p>
  <div class="photos">${photos(row)}</div>
  <p>Skráð í síma · ${stamp(row.created)}</p>
  <p>${row.received?'Móttekið á sýndarþjóni · '+stamp(row.received):'Sendist sjálfkrafa þegar samband næst með síðuna opna.'}</p>
  ${row.status===2?`<div class="notice">${esc(row.question)}</div>`:''}
  ${row.received?'<a class="supervisor" href="../#'+uid(row)+'">Opna í yfirferð verkstjóra</a>':''}
 </div>`);
}
