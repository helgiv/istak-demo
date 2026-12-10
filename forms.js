function selectField(key,values,value,label=fields[key],required=false,idx=false){
 return `<label>${label}<select name="${key}" ${required?'required':''}>${required?'':option('','Óskráð',value)}${opts(values,value,idx)}</select></label>`
}
function input(key,val,type='text',label=fields[key],required=false){
 return `<label>${label}<input type="${type}" name="${key}" value="${esc(val)}" ${required?'required':''} ${type==='number'?'min="'+(key==='count'?1:0)+'" step="1"':''}></label>`;
}
function areaText(key,val,label=fields[key],required=false){
 return `<label class="span">${label}<textarea rows="2" name="${key}" ${required?'required':''}>${esc(val)}</textarea></label>`;
}
const photoInput=()=>'<label class="span">Myndir (valfrjálst)<input type="file" accept="image/*" name="photos" multiple></label>';
const wings=['1','2','3','4','5'];
const floors=['K1','K2','1','2','3','4','5','M'];
const zones=['N','C','S','M'];
function splitArea(code){
 const [wing='',floor='',zone='',...room]=code.split('.');
 return [wing.replace(/^S/,''),floor.replace(/H$/,''),zone,room.join('.')].map(v=>v==='–'?'':v);
}
function lbsFields(code='',prefix=''){
 const [wing,floor,zone,room]=splitArea(code);
 const choices=zones.includes(zone)||!zone?zones:[...zones,zone];
 return `<div class="lbs-grid">
  ${selectField(prefix+'wing',wings,wing,'Stöng')}
  ${selectField(prefix+'floor',floors,floor,'Hæð')}
  ${selectField(prefix+'zone',choices,zone,'Svæði')}
  <label>Herbergi <small>(valfrjálst)</small><input name="${prefix}room" maxlength="40" value="${esc(room)}" placeholder="Kóði" autocomplete="off"></label>
 </div>`;
}
function locationCode(f,prefix='',previous=''){
 const parts=['wing','floor','zone','room'].map(key=>(f.get(prefix+key)||'').trim());
 const oldParts=splitArea(previous);
 if(parts.every((v,i)=>v===oldParts[i]))return previous;
 if(!parts.some(Boolean))return '';
 const [wing,floor,zone,room]=parts;
 const components=[wing&&'S'+wing,floor&&(/^\d+$/.test(floor)?floor+'H':floor),zone];
 if(room)components.push(room);
 return components.map(v=>v||'–').join('.');
}
function timeInputs(r){
 const decimal=(key,value)=>`<label>${fields[key]}<input type="text" inputmode="decimal" name="${key}" value="${String(value).replace('.',',')}" placeholder="${key==='duration'?'0,5':'Óskráð'}"></label>`;
 return `<div class="time-grid span">${decimal('duration',r.duration)}${decimal('efficiency',r.efficiency)}
  <label>Heildartímatap (klst.)<output id="totalTime" aria-live="polite"></output></label></div>
  <div id="live" class="span"></div>
  ${r.full!==''||r.slow!==''?`<small class="span">Eldri tímaskráning · Fullt stopp ${r.full||0} mín. · Hægari vinna ${r.slow||0} mín.</small>`:''}`;
}
function decimalValue(text){
 const value=text.trim().replace(',','.');
 if(!value)return '';
 return /^(?:\d+\.?\d*|\.\d+)$/.test(value)?Number(value):NaN;
}
function timeValues(form){
 const duration=decimalValue(form.elements.duration.value);
 const efficiency=decimalValue(form.elements.efficiency.value);
 if(duration!==''&&(!Number.isFinite(duration)||duration<0))return {error:'Skráðu tímalengd í klukkustundum, t.d. 2,3.'};
 if(efficiency!==''&&(!Number.isFinite(efficiency)||efficiency<0||efficiency>100))return {error:'Afköst þurfa að vera á bilinu 0–100%.'};
 return {duration,efficiency};
}
function updateEfficiency(form,initial=false){
 const input=form.elements.efficiency;
 const stopped=isStop({kind:Number(form.elements.kind.value)});
 if(stopped&&!input.readOnly){
  input.dataset.previous=initial?'100':input.value;
  input.value='0';
 }else if(!stopped&&input.readOnly){
  input.value=input.dataset.previous;
 }
 input.readOnly=stopped;
 liveImpact();
}
function liveImpact(){
 const form=$('reviewForm');
 const {duration,efficiency,error}=timeValues(form);
 const count=form.elements.count.valueAsNumber;
 const total=error||!form.elements.count.validity.valid?'':timeLoss({count,duration,efficiency});
 $('totalTime').textContent=total===''?'—':hoursText(total);
 if(total===''){
  $('live').textContent=error||'Heildartímatap = fjöldi starfsmanna × tímalengd × (1 − afköst / 100).';
  return;
 }
 const singular=n=>n%10===1&&n%100!==11;
 const staff=singular(count)?'starfsmaður':'starfsmenn';
 const unit=singular(total)?'mannstund':'mannstundir';
 $('live').textContent=`${count} ${staff} × ${hoursText(duration)} klst. × (1 − ${hoursText(efficiency)}%) = ${hoursText(total)} ${unit} samtals`;
}
function register(selectedKind){
 popup(selectedKind===undefined?'Skrá atvik':kinds[selectedKind],`<form id="newForm" class="pad" onsubmit="newRecord(event)">
 <div class="choices">${visibleKinds.map(i=>`<button type="button" data-kind="${i}" onclick="chooseKind(${i})" aria-pressed="false" style="--c:${colors[i]}">${icon(glyphs[i],23)}${kinds[i]}</button>`).join('')}</div>
 <input type="hidden" name="kind" value=""><div id="safety"></div>
 <div class="formgrid"><div class="span">${input('count','','number','Fjöldi starfsmanna',true)}</div>
 <div id="details" class="span">${areaText('desc','','Hvað gerðist?',true)}</div>
 <details class="span lbs-optional"><summary>LBS-svæði · valfrjálst</summary>${lbsFields()}</details>
 ${photoInput()}</div><p class="muted">${people[0]} · Skráningartími vistast sjálfkrafa.</p>
 <button class="primary tall" type="submit">${icon('Save')} <span id="submitLabel">${online()?'Skrá atvik':'Vista í biðröð'}</span></button></form>`);
 if(selectedKind!==undefined){
  chooseKind(selectedKind);
  dirty=false;
  $('newForm').elements.count.setAttribute('inputmode','numeric');
 }
}
function chooseKind(i){
 dirty=true;
 const form=$('newForm');form.elements.kind.value=i;
 form.querySelectorAll('.choices button').forEach(b=>b.setAttribute('aria-pressed',i===Number(b.dataset.kind)));
 const types=state.types.filter(t=>t.active);
 $('safety').innerHTML=i!==3?'':state.mode==='Valmynd'?`<label>Tegund öryggistilviks<select name="safety" onchange="toggleDescription()" required>${option('','Veldu tegund','')}${opts(types.map(t=>t.name),'')}</select></label>`:`<div class="checks">${types.map(t=>`<label><input type="checkbox" name="safety" value="${esc(t.name)}" onchange="toggleDescription()">${esc(t.name)}</label>`).join('')}</div>`;
 toggleDescription();
}
function toggleDescription(){
 const form=$('newForm'),values=new FormData(form),types=state.types.filter(t=>values.getAll('safety').includes(t.name));
 const normal=values.get('kind')!=='3';
 $('details').hidden=!normal&&!types.some(t=>t.text);
 form.elements.desc.required=normal||types.some(t=>t.required);
}
async function newRecord(e){
 e.preventDefault();
 const f=new FormData(e.target),kind=f.get('kind'),safety=f.getAll('safety').join(', ');
 if(!kind||!visibleKinds.includes(+kind))return notify('Veldu tegund atviks.');
 if(kind==='3'&&!safety)return notify('Veldu öryggisflokk.');
 const desc=$('details').hidden?'':f.get('desc').trim();
 if(e.target.elements.desc.required&&!desc)return notify('Skráðu stutta lýsingu.');
 const data={kind:+kind,safety,desc,count:+f.get('count'),area:locationCode(f),moved:kind==='2'};
 const id=Math.max(0,...state.rows.map(r=>r.id))+1,created=now(),receivedAt=online()?now():null;
 const record=create(id,data,created,people[0],receivedAt,f.getAll('photos').filter(p=>p.size));
 await commit(s=>{s.rows.push(record);s.lastArea=data.area},receivedAt?uid(record)+' skráð · +1 prik':'Vistað í síma · Bíður sendingar · +1 prik',()=>{page=0;range='14';clearFilters()});
}
function photos(r){
 return r.photos.map((file,i)=>{
 const url=URL.createObjectURL(file);photoLinks.push(url);
 return `<a href="${url}" target="_blank" rel="noopener"><img alt="Mynd ${i+1} við atvik" src="${url}"></a>`}).join('');
}
function refRow(ref=''){
 const type=refTypes.find(x=>ref.startsWith(x+'-'))||'RFI';
 return `<div class="row ref"><select aria-label="Tegund máls" name="refType">${opts(refTypes,type)}</select><input aria-label="Málsnúmer" name="refNumber" placeholder="Málsnúmer" value="${esc(ref.slice(type.length+1))}"><button type="button" aria-label="Fjarlægja tengingu" onclick="this.parentNode.remove();dirty=true">${icon('Trash2')}</button></div>`;
}
function recordHistory(r){
 return `<div class="pad"><h3>Frumskráning</h3><div class="original"><b>${esc(r.author)} · ${stamp(r.created)}</b>
 <p>${originalKind(r)} · ${esc(r.original.area)} · ${r.original.count} starfsm.</p>
 ${esc(r.original.safety)} ${esc(r.original.desc)}
 <p>${r.photos.length} myndir við frumskráningu</p></div>
 <h3>Breytingasaga</h3>${[...r.history].reverse().map(h=>`<div class="log"><b>${esc(h.action)}</b><small>${esc(h.by)} · ${stamp(h.when)}</small>${h.diff.map(([k,a,b])=>`<p>${fields[k]} · <del>${esc(a)}</del> → <strong>${esc(b)}</strong></p>`).join('')}</div>`).join('')||'Engar breytingar skráðar.'}</div>`;
}
function tab(i){
 $('reviewForm').hidden=!!i;$('historyPanel').hidden=!i;
 modal.querySelectorAll('.tabs button').forEach((b,n)=>b.classList.toggle('active',i===n));
}
function review(id){
 const r=state.rows.find(x=>x.id===id);
 const done=r.status>=3,must=state.requireLead&&r.status===0;
 const action=(v,label,style='')=>`<button type="submit" name="action" class="${style}" value="${v}">${label}</button>`;
 popup(uid(r)+' · '+kinds[r.kind],`<div class="metadata"><div class="line">${badge(r)}<b>${esc(r.author)}</b></div>
 <small>Skráð í síma ${stamp(r.created)} · Móttekið ${stamp(r.received)}</small>
 <p>${esc(r.desc)||esc(r.safety)}</p><div class="photos">${photos(r)}</div></div>
 <div class="tabs">${btn('Yfirferð','tab(0)','ClipboardCheck','active')}${btn('Breytingasaga ('+r.history.length+')','tab(1)','History')}</div>
 <div id="historyPanel" hidden>${recordHistory(r)}</div>
 <form id="reviewForm" oninput="liveImpact()" onsubmit="saveReview(event,${id})">
 <button type="submit" hidden disabled></button>
 <div class="pad">
 ${r.status===2?`<div class="notice"><b>Óskað eftir upplýsingum</b><p>${esc(r.question)}</p>${areaText('answer',r.answer,'Svar skrásetjara')}</div>`:''}
 ${r.reason?`<p>Ástæða höfnunar · ${esc(r.reason)}</p>`:''}
 ${r.answer&&r.status!==2?`<p>Svar skrásetjara · ${esc(r.answer)}</p>`:''}
 <fieldset ${done||r.status===2?'disabled':''}>
 <h3>Atvik og tímaáhrif</h3><div class="formgrid">
 ${r.kind===3?input('safety',r.safety,'text','Öryggisflokkur',true):`<label>Tegund<select name="kind" onchange="updateEfficiency(this.form)">${productionKinds.map(i=>option(i,kinds[i],r.kind)).join('')}</select></label>`}
 ${selectField('cause',causes,r.cause)}
 <div class="span location"><b>LBS-svæði</b> · fyllist út fyrir samþykki${lbsFields(r.area)}</div>
 ${areaText('desc',r.desc,'Lýsing á atviki',r.kind!==3)}
 ${areaText('materials',r.materials)}
 <div class="span">${input('count',r.count,'number','Fjöldi starfsmanna',true)}</div>
 <div class="span"><label>Fjöldi skæralyfta<input type="number" name="lifts" min="0" step="1" value="${r.lifts}" required></label></div>
 ${timeInputs(r)}
 <label class="tick span"><input name="moved" type="checkbox" ${r.moved?'checked':''} onchange="$('destination').hidden=!this.checked">Hópur færði sig</label>
 <div class="span location" id="destination" ${r.moved?'':'hidden'}>Áfangasvæði${lbsFields(r.to,'to')}</div></div>
 <h3>Framkvæmd</h3><div class="formgrid">${selectField('sub',subs,r.sub)}${selectField('team',teams,r.team)}${selectField('phase',phases,r.phase)}</div>
 <h3>Tengd mál</h3><div id="refs">${(r.refs.length?r.refs:['']).map(refRow).join('')}</div>
 ${btn('Bæta við máli',"$('refs').insertAdjacentHTML('beforeend',refRow());dirty=true",'Plus','link')}
 ${areaText('notes',r.notes)}
 </fieldset>
 ${r.status===0?`<div class="lead"><b>Yfirferð hópstjóra · ${lead}</b><p>${must?'Staðfesting hópstjóra er áskilin.':'Hópstjóri getur staðfest áður en verkstjóri afgreiðir.'}</p>${action('verify','Staðfesta sem hópstjóri')} ${action('askLead','Óska upplýsinga sem hópstjóri')}</div>`:''}
 <p class="muted">Samþykki gildir um skráningu atviks. Mat á kröfu eða greiðsluskyldu fer fram sérstaklega.</p></div>
 <div class="actions">
 ${done?action('reopen','Opna aftur')+(r.status===5?'':action('close','Loka atviki','primary')):
 r.status===2?action('reply','Svara og senda aftur','primary'):
 action('save','Vista')+action('ask','Óska upplýsinga')+(must?'':action('reject','Hafna','danger')+action('approve','Samþykkja','primary'))}
 </div></form>`,true);
 if(r.kind===3)liveImpact();
 else updateEfficiency($('reviewForm'),true);
}
async function saveReview(e,id){
 e.preventDefault();
 const form=e.target,f=new FormData(form),a=e.submitter?.value||'save';
 const old=state.rows.find(r=>r.id===id);
 const commands={save:[old.status,'Breytingar vistaðar'],verify:[1,'Hópstjóri staðfesti'],askLead:[2,'Hópstjóri óskaði upplýsinga'],ask:[2,'Verkstjóri óskaði upplýsinga'],reject:[4,'Skráningu hafnað'],approve:[3,'Skráning samþykkt'],close:[5,'Atviki lokað'],reopen:[0,'Atvik opnað aftur'],reply:[0,'Svar skráð og sent aftur']};
 const [status,action]=commands[a];
 let values={status};
 if(old.status<2){
  for(const k of ['desc','materials','cause','sub','team','phase','notes','safety','kind','lifts','count']){
   if(f.has(k))values[k]=['kind','lifts','count'].includes(k)&&f.get(k)!==''?Number(f.get(k)):f.get(k).trim();
  }
  if(old.kind!==3&&!values.desc)return notify('Lýsing þarf að fylgja atvikinu.');
  values.area=locationCode(f,'',old.area);
  if(a==='approve'&&!splitArea(values.area).slice(0,3).every(Boolean)){
   notify('Fylltu út stöng, hæð og svæði fyrir samþykki.');
   const missing=['wing','floor','zone'].find(k=>!f.get(k).trim()||f.get(k).trim()==='–');
   if(missing)form.elements[missing].focus();
   return;
  }
  const timing=timeValues(form);
  if(timing.error)return notify(timing.error);
  if(timing.efficiency===''&&(old.efficiency!==''||a==='approve'))return notify('Skráðu afköst á bilinu 0–100%.');
  values.duration=timing.duration;
  values.efficiency=isStop(values)?0:timing.efficiency;
  values.moved=f.has('moved');
  values.to=values.moved?locationCode(f,'to',old.to):'';
  if(values.to&&values.to===values.area)return notify('Veldu annað áfangasvæði.');
  const types=f.getAll('refType');
  values.refs=[...new Set(f.getAll('refNumber').map((n,i)=>{
   const t=types[i],v=n.trim();return !v?'':v.toLowerCase().startsWith(t.toLowerCase()+'-')?t+v.slice(t.length):t+'-'+v;
  }).filter(Boolean))];
 }
 if(a==='ask'||a==='askLead'||a==='reject'){
  const text=prompt(a==='reject'?'Af hverju er skráningunni hafnað?':'Hvaða upplýsingar vantar?')?.trim();
  if(!text)return;
  if(a==='reject')values.reason=text;
  else {values.question=text;values.answer=''}
 }
 if(a==='reply'){values.answer=f.get('answer').trim();if(!values.answer)return notify('Skrifaðu svar áður en þú sendir.')}
 if(a==='reopen')values.reason='';
 const by=a==='reply'?old.author:['verify','askLead'].includes(a)?lead:manager;
 const message=a==='approve'&&!approvalBonus(old)?action+' · +1 prik til skrásetjara':action;
 await commit(s=>changes(s.rows.find(r=>r.id===id),values,by,action),message);
}
function typeFields(t){
 return `<div class="typeRow"><input aria-label="Heiti öryggisflokks" value="${esc(t.name)}" required>
 ${[['active','Virkur'],['text','Textasvið'],['required','Skyldutexti']].map(([k,label])=>`<label><input type="checkbox" name="${k}" ${t[k]?'checked':''}>${label}</label>`).join('')}</div>`;
}
function settings(){
 return `<form class="card pad" onsubmit="saveSettings(event)"><h2>Ábyrgðarkeðja</h2>
 <label class="tick"><input type="checkbox" name="lead" ${state.requireLead?'checked':''}>Krefjast yfirferðar hópstjóra fyrir afgreiðslu verkstjóra</label>
 ${showSafety?`<h3>Tegundir öryggistilvika</h3>${selectField('mode',['Valmynd','Gátreitir'],state.mode,'Val á tegund',true)}
 <div id="types">${state.types.map(typeFields).join('')}</div>
 ${btn('Nýr flokkur',"$('types').insertAdjacentHTML('beforeend',typeFields({name:'',active:true,text:true}))",'Plus')}`:''}
 <button class="primary">Vista stillingar</button></form>
 <section class="card pad"><h2>Sýniútgáfa</h2><p>Allar færslur og myndir vistast í þessum vafra. Hlutverk og móttaka netþjóns eru hermd.</p>
 ${btn('Endurstilla sýnigögn','resetDemo()','RefreshCw')}</section>`;
}
function saveSettings(e){
 e.preventDefault();const f=new FormData(e.target);
 if(!showSafety)return commit(s=>{s.requireLead=f.has('lead')},'Stillingar vistaðar');
 const types=[...e.target.querySelectorAll('.typeRow')].map(div=>{
 const [name,active,text,required]=div.querySelectorAll('input');
 return {name:name.value.trim(),active:active.checked,text:text.checked||required.checked,required:required.checked};
 });
 if(!types.some(t=>t.active)||types.some(t=>!t.name)||new Set(types.map(t=>t.name.toLowerCase())).size!==types.length)return notify('Veldu virkan flokk og gefðu hverjum flokki einstakt heiti.');
 commit(s=>{s.types=types;s.mode=f.get('mode');s.requireLead=f.has('lead')},'Stillingar vistaðar');
}
function resetDemo(){
 if(confirm('Endurstilla öll sýnigögn? Færslum, myndum og breytingum í þessari sýniútgáfu verður eytt.'))commit(s=>{s.rows=samples();s.requireLead=false;s.types=initialTypes;s.mode='Valmynd';s.lastArea=areas[0];s.sampleDay=today()},'Sýnigögn endurstillt',()=>{range='14';page=0;clearFilters()});
}
window.addEventListener('online',sync);window.addEventListener('offline',sync);
async function refreshProject(){
 if(!state||busy||document.hidden||modal.open)return;
 try{await transact();await sync()}catch(error){notify(error.message)}
}
document.addEventListener('visibilitychange',refreshProject);
window.addEventListener('pageshow',event=>{if(event.persisted)refreshProject()});
async function start(){
 try{
  await openDb();
  await transact();
  if(state.revision===1&&state.sampleDay!==today())await transact(s=>{s.rows=samples();s.sampleDay=today();s.revision=0});
  await sync();
  if(!document.body.classList.contains('field-view')&&location.hash.startsWith('#EVT-')){
   const item=received().find(r=>uid(r)===location.hash.slice(1));
   window.history.replaceState(null,'',location.pathname+location.search);
   if(item)review(item.id);
  }
 }
 catch(error){$('shell').innerHTML='<p class="pad">Ekki tókst að opna gagnageymslu. Opnaðu skrána í Edge eða Chrome og leyfðu staðbundna vistun.</p>';console.error(error)}
}
start();
