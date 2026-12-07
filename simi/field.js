const descriptions = [
 'Ekki hægt að halda vinnu áfram',
 'Vinna við skert afköst',
 'Hópur þarf að skipta um svæði',
 'Slys, hætta eða tjón á búnaði'
];

function fieldChoice(kind, index) {
 return `<button class="choice" onclick="register(${index})">
  <span class="symbol" style="color:${colors[index]};background:${colors[index]}16">${icon(glyphs[index],27)}</span>
  <span>${kind}<small>${descriptions[index]}</small></span>
 </button>`;
}

function fieldRow(row) {
 return `<button class="field-row" onclick="showRecord(${row.id})">
  <span class="row"><span style="color:${colors[row.kind]}">${icon(glyphs[row.kind],20)}</span>
   <span>${kinds[row.kind]}<small>${esc(row.area)} · ${row.created.slice(11,16)}</small></span>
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
    <div class="brand"><span class="mark"><i></i><i></i><i></i></span>ÍSTAK</div>
    <button class="signal" onclick="connection()">${icon(online()?'Wifi':'WifiOff')} ${online()?'Í sambandi':'Án sambands'}</button>
   </div>
  </div>
  <main class="field-main">
   <div class="line job"><span class="row">${icon('Building2')} Sundahöfn · Áfangi 2</span><small>Sýniútgáfa</small></div>
   <h1>Skrá atvik</h1>
   <div class="field-choices">${kinds.map(fieldChoice).join('')}</div>
   ${pending?btn('Í bið á þessu tæki · '+pending,'connection()','CloudOff','notice'):''}
   <div class="line today"><h2>Mín atvik</h2><small>${date(today())}</small></div>
   <section class="card">${recent.map(fieldRow).join('')||'<p class="empty">Engin atvik skráð í dag.</p>'}</section>
   <a class="supervisor" href="../">${icon('ClipboardCheck')} Yfirlit verkstjóra</a>
   <footer>${esc(people[0])} · Sýnigögn vistast í þessum vafra.</footer>
  </main>`;
}

function showRecord(id) {
 const row=state.rows.find(item=>item.id===id);
 popup(kinds[row.original.kind],`<div class="pad">
  <div class="line"><b>${row.received?uid(row):'Bíður sendingar'}</b>${row.received?badge(row):''}</div>
  <p>${esc(row.original.area)} · ${row.original.count} starfsm.</p>
  <p>${esc(row.original.safety)} ${esc(row.original.desc)}</p>
  <div class="photos">${photos(row)}</div>
  <p>Skráð í síma · ${stamp(row.created)}</p>
  <p>${row.received?'Móttekið á sýndarþjóni · '+stamp(row.received):'Sendist sjálfkrafa þegar samband næst með síðuna opna.'}</p>
  ${row.status===2?`<div class="notice">${esc(row.question)}</div>`:''}
  ${row.received?'<a class="supervisor" href="../#'+uid(row)+'">Opna í yfirferð verkstjóra</a>':''}
 </div>`);
}
