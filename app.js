const pages=['Yfirlit','Atvik','Dagslok','Greining','Stillingar'];
const navigation=['LayoutDashboard','ClipboardList','CalendarCheck2','ChartColumn','Settings'];
let page=0,range='14',from='',until='',filters={},query='',expanded=false,metric='count',group='cause',dirty=false,toastTimer,photoLinks=[];
const modal=$('modal');
const sum=(arr,fn)=>arr.reduce((n,r)=>n+Number(fn(r)||0),0);
const active=r=>r.status!==4&&!(r.status===5&&r.reason);
function eventTime(r,minutes,applicable){
 if(!active(r))return 0;
 // Preserve both recorded intervals on older incidents until their duration is revised.
 if((r.full!==''||r.slow!=='')&&r.duration===(Number(r.full)+Number(r.slow))/60)return Number(minutes)/60;
 return applicable?Number(r.duration):0;
}
const stopTime=r=>eventTime(r,r.full,isStop(r));
const stopHours=r=>r.count*stopTime(r);
const lostHours=r=>active(r)?Number(timeLoss(r)):0;
const liftHours=r=>active(r)?r.lifts*Number(r.duration):0;
const slowTime=r=>eventTime(r,r.slow,r.kind===1);
const waiting=r=>r.status<3;
const selectedDays=()=>page===2?'1':range;
function dates(){
 const span=selectedDays();
 return span==='custom'?[from,until]:span==='all'?['','']:[offset(1-Number(span)),today()];
}
function matches(r){
 const [start,end]=dates(),day=r.created.slice(0,10);
 if((start&&day<start)||(end&&day>end))return false;
 const hay=[uid(r),r.author,...Object.keys(fields).map(k=>display(k,r[k]))].join(' ').toLowerCase();
 if(query&&!hay.includes(query.trim().toLowerCase()))return false;
 for(const [key,val] of Object.entries(filters)){
  if(val===''||!val?.length&&typeof val!=='number')continue;
  if(key==='open'){if(!waiting(r))return false}
  else if(key==='stops'){if(!isStop(r))return false}
  else if(key==='loss'){if(!lostHours(r))return false}
  else if(key==='area'){if(!val.includes(areaLabel(r)))return false}
  else if(key==='refExact'){if(!r.refs.includes(val))return false}
  else if(key==='ref'){if(!r.refs.some(v=>v.toLowerCase().includes(val.toLowerCase())))return false}
  else if(key==='moved'){if(String(+r.moved)!==val)return false}
  else if(key.startsWith('min')||key.startsWith('max')){
   const field=key.slice(3);
   if(r[field]===''||(key.startsWith('min')?r[field]<+val:r[field]>+val))return false;
  }else if(String(r[key]|| (r[key]===0?'0':'Óflokkað'))!==String(val))return false;
 }
 return true;
}
const filtered=()=>received().filter(matches);
const option=(v,label,current)=>`<option value="${esc(v)}" ${String(current)===String(v)?'selected':''}>${esc(label)}</option>`;
const opts=(arr,current,index=false)=>arr.map((s,i)=>option(index?i:s,s,current)).join('');
const btn=(text,fn,glyph='',style='')=>`<button type="button" class="${style}" onclick="${fn}">${glyph?icon(glyph):''}${esc(text)}</button>`;
function notify(text){
 if(modal.open){let note=$('dialogNotice');if(!note){note=document.createElement('div');note.id='dialogNotice';modal.querySelector('.modalhead').after(note)}note.textContent=text;note.scrollIntoView({block:'center'});return}
 $('toast').textContent=text;$('toast').classList.add('show');
 clearTimeout(toastTimer);toastTimer=setTimeout(()=>$('toast').classList.remove('show'),4000);
}
function dismiss(force=false){
 if(!force&&dirty&&!confirm('Hætta við óvistaðar breytingar?'))return;
 dirty=false;modal.close();modal.innerHTML='';
 photoLinks.forEach(s=>URL.revokeObjectURL(s));photoLinks=[];
}
modal.oncancel=e=>{e.preventDefault();dismiss()};
modal.oninput=()=>dirty=true;
function popup(title,html,wide=false){
 modal.className=wide?'wide':'';
 modal.innerHTML=`<div class="modalhead line"><h2>${esc(title)}</h2><button class="plain" aria-label="Loka glugga" onclick="dismiss()">${icon('X',22)}</button></div>${html}`;
 dirty=false;modal.showModal();modal.scrollTop=0;
}
function clearFilters(){filters={};query='';expanded=false}
function go(n){page=n;clearFilters();render();window.scrollTo(0,0)}
function drill(f={},day=''){
 filters=f;query='';if(day){range='custom';from=until=day}
 if(page===2&&!day)range='1';
 page=1;expanded=false;render();window.scrollTo(0,0);
}
function period(){
 return `<div class="period">${icon('CalendarDays')}<select aria-label="Tímabil" onchange="range=this.value;render()">${[['1','Í dag'],['7','Síðustu 7 dagar'],['14','Síðustu 14 dagar'],['30','Síðustu 30 dagar'],['all','Allur tíminn'],['custom','Velja tímabil']].map(a=>option(a[0],a[1],range)).join('')}</select></div>`;
}
function render(){
 if(document.body.classList.contains('field-view'))return renderField();
 const data=filtered(),pending=visibleRows().filter(r=>!r.received);
 const [start,end]=dates();
 const title=['Yfirlit verkstjóra','Atvikaskrá','Dagslokayfirferð','Greining atvika','Stillingar verkefnis'][page];
 $('shell').innerHTML=`<aside id="side">
 <div class="brand">${brand}</div>
 <div class="project"><small>VERKEFNI</small><div>${icon('Building2',20)}<div>Landspítalinn<small>Áfangi 2</small></div></div></div>
 <nav>${pages.map((p,i)=>btn(p,'go('+i+')',navigation[i],i===page?'on':'')).join('')}</nav>
 <a href="./simi/" class="field-link">${icon('HardHat')} Skráning í síma</a>
 <div class="bottom"><div class="profile"><b>AB</b><div>Anna Björk<small>Verkstjóri</small></div></div></div></aside>
 <main><header class="line"><div class="row"><button class="plain mobile" aria-label="Valmynd" onclick="$('side').classList.toggle('visible')">${icon('Menu',24)}</button>
 <span class="crumb">ÍSTAK | Truflunarskrá ${icon('ChevronRight',15)}</span><b>${pages[page]}</b></div>
 <div class="row"><button aria-label="Tenging og biðröð" class="plain network ${online()?'':'offline'}" onclick="connection()">${icon(online()?'Wifi':'WifiOff',17)}${pending.length?pending.length+' í bið':online()?'Í sambandi':'Án sambands'}</button><span class="demo">Sýniútgáfa</span>${[0,3].includes(page)?btn('Kynning','present()','Presentation','presentBtn'):''}
 ${btn('Skrá atvik','register()','Plus','primary')}</div></header>
 <div class="content"><div class="line title"><div><h1>${title}</h1><div class="muted">${page===4?'Landspítalinn - Áfangi 2':start===end&&start?date(start):start&&end?date(start)+' – '+date(end):'Öll skráð tímabil'}</div></div>
 <div class="row">${page!==4?(page===2?'':period())+btn('Flytja út','exportDialog()','Download'):''}</div></div>
 ${range==='custom'&&page!==2&&page!==4?`<div class="row datepick">Frá <input type="date" aria-label="Frá" value="${from}" onchange="from=this.value;render()"> til <input type="date" aria-label="Til" value="${until}" onchange="until=this.value;render()">${from>until&&until?'Athugaðu dagsetningar':''}</div>`:''}
 ${pending.length?`<button class="notice" onclick="connection()">${icon('CloudOff')} ${pending.length} í bið á þessu tæki · Skoða biðröð</button>`:''}
 ${state.sampleDay!==today()&&page===0?btn('Sýnigögn frá '+date(state.sampleDay)+' · Uppfæra fyrir daginn í dag','resetDemo()','RefreshCw','notice'):''}
 <div id="view">${page===0?dashboard(data):page===3?analysis(data):page===4?settings():registry(data)}</div>
 <footer>Sýnigögn · Landspítalinn · Gögn vistast í þessum vafra</footer></div></main>`;
}
function toggleConnection(){
 disconnected=!disconnected;
 sessionStorage.setItem('istakOffline',disconnected?'yes':'no');
 dismiss(true);sync();
}
function connection(){
 popup('Tenging og biðröð',`<div class="pad"><p>${online()?'Sýndarþjónn er tengdur.':'Færslur sendast sjálfkrafa þegar samband næst í opnum vafra.'}</p>
 ${btn(disconnected?'Endurheimta samband':'Líkja eftir sambandsleysi','toggleConnection()','Wifi','primary')}
 ${sorted().filter(r=>!r.received).map(r=>`<p>${esc(kinds[r.kind])} · ${esc(areaLabel(r))}<br>${esc(r.desc)}<br>${stamp(r.created)} · Bíður sendingar</p>`).join('')}</div>`)
}
function buckets(data){
 let [a,b]=dates();
 if(!a)a=data.at(-1)?.created.slice(0,10)||today();
 if(!b)b=data[0]?.created.slice(0,10)||today();
 const n=Math.max(1,Math.round((Date.parse(b)-Date.parse(a))/86400000)+1);
 const step=Math.max(1,Math.ceil(n/16));
 return Array.from({length:Math.ceil(n/step)},(_,i)=>{
 const first=offset(step*i,a),last=offset(Math.min(n-1,step*i+step-1),a);
 return {first,last,rows:data.filter(r=>r.created.slice(0,10)>=first&&r.created.slice(0,10)<=last)}
 });
}
function spark(vals,color){
 const max=Math.max(1,...vals),w=95/Math.max(1,vals.length-1);
 const pts=vals.map((v,i)=>(2+w*i)+','+(29-v/max*24)).join(' ');
 return `<svg class="spark" viewBox="0 0 100 34" aria-hidden="true"><polygon fill="${color}" opacity=".09" points="2,33 ${pts} 97,33"/><polyline fill="none" stroke="${color}" stroke-width="2.2" stroke-linejoin="round" stroke-linecap="round" points="${pts}"/></svg>`;
}
function kpis(data){
 const bins=buckets(data);
 return '<div class="kpis">'+[
 ['Skráð atvik','ClipboardList','#386cce',r=>1,'{}','Skoða öll atvik'],
 ['Bíða afgreiðslu','Clock3','#df791f',r=>+waiting(r),'{open:1}','Ný, yfirfarin eða í fyrirspurn'],
 ['Vinnustopp','OctagonPause','#da5037',r=>+isStop(r),'{stops:1}','Vinnustopp með og án færslu'],
 ['Heildartímatap (klst.)','Users','#09867d',lostHours,'{loss:1}','Tapaðar mannstundir, án hafnaðra']
 ].map(([label,glyph,c,f,target,hint])=>`<button class="card kpi" title="${hint}" onclick="drill(${target})"><span class="row"><span class="tile" style="color:${c};background:${c}14">${icon(glyph,19)}</span>${label}</span><div class="line"><strong>${num(sum(data,f))}</strong>${spark(bins.map(b=>sum(b.rows,f)),c)}</div></button>`).join('')+'</div>';
}
function trend(data){
 const bins=buckets(data),max=Math.max(4,...bins.map(b=>b.rows.length));
 const top=Math.ceil(max/4)*4;
 return `<section class="card chart"><div class="line"><h2>Atvik eftir dögum</h2><small>${bins[0].first!==bins[0].last?'Flokkuð eftir tímabili':'Fjöldi atvika'}</small></div>
 <div class="plot">${Array.from({length:5},(_,i)=>`<div class="gridline" style="bottom:${25*i}%"><span>${i*top/4}</span></div>`).join('')}
 ${bins.map(({first,last,rows},idx)=>`<button class="column" title="${date(first)} · ${rows.length} atvik" aria-label="${date(first)}, ${rows.length} atvik" onclick="range='custom';from='${first}';until='${last}';drill()">
 <div class="stack">${visibleKinds.map(i=>`<i style="height:${rows.filter(r=>r.kind===i).length*100/top}%;background:${colors[i]}"></i>`).join('')}</div>
 <span>${short(first)}</span></button>`).join('')}</div>
 <div class="legend">${visibleKinds.map(i=>`<button onclick="drill({kind:${i}})"><i style="background:${colors[i]}"></i>${kinds[i]}</button>`).join('')}</div></section>`;
}
function grouped(data,key){
 const groups=new Map();
 for(const r of data){
 const keys=key==='ref'?r.refs:[key==='area'?areaLabel(r):r[key]||'Óflokkað'];
 for(const val of new Set(keys)){if(!groups.has(val))groups.set(val,[]);groups.get(val).push(r)}
 }
 return [...groups].sort((a,b)=>b[1].length-a[1].length);
}
const palette=['#295cb6','#f27b42','#139a91','#805abc','#e7b344','#578eae','#acb6c5'];
function pie(data){
 const groups=grouped(data,'cause');
 let pos=0;
 const parts=groups.map(([,rows],i)=>{
  const start=pos;pos+=360*rows.length/data.length;
  return palette[i]+' '+start+'deg '+(pos-1)+'deg,white '+(pos-1)+'deg '+pos+'deg';
 });
 return `<section class="card chart"><h2>Líklegar orsakir</h2><div class="piebox">
 <div class="pie" onclick="ringClick(event)" style="background:conic-gradient(${parts.join(',')||'#e2e7ef 0deg 360deg'})"><button onclick="event.stopPropagation();drill()"><strong>${data.length}</strong><small>atvik</small></button></div>
 <div class="key">${groups.map(([key,rows],i)=>`<button onclick="drill({cause:'${key}'})"><i style="background:${palette[i]}"></i>${key}<b>${rows.length}</b></button>`).join('')||'Engin atvik'}</div></div></section>`;
}
function dashboard(data){
 return kpis(data)+`<div class="charts">${trend(data)}${pie(data)}</div><section class="card"><div class="line pad compact"><h2>Nýjustu atvik</h2>${btn('Sjá öll atvik','drill()','','link')}</div>${table(data.slice(0,6))}</section>`;
}
const badge=r=>`<span class="badge st${r.status}">${esc(statusNames[r.status])}</span>`;
function table(data){
 if(!data.length)return '<p class="pad muted">Engin atvik fundust fyrir þetta tímabil og þessar síur.</p>';
 return `<div class="scroll"><table><thead><tr><th>Auðkenni</th><th>Dagur og tími</th><th>Atvik</th><th>Svæði</th><th>Fjöldi</th><th>Staða</th><th></th></tr></thead><tbody>${data.map(r=>`<tr tabindex="0" onclick="review(${r.id})" onkeydown="if(event.key==='Enter')review(${r.id})">
 <td class="id">${uid(r)}</td><td>${short(r.created)} <span class="muted">${r.created.slice(11,16)}</span></td><td><div class="row"><span class="kind" style="color:${colors[r.kind]}">${icon(glyphs[r.kind],18)}</span>${kinds[r.kind]}${r.photos.length?icon('Camera',15):''}</div></td>
 <td>${esc(areaLabel(r))}</td><td>${r.count}</td><td>${badge(r)}</td><td>${icon('ChevronRight',16)}</td></tr>`).join('')}</tbody></table></div>`;
}
function filterSelect(k,label,arr,idx=false){
 return `<label>${label}<select onchange="filters['${k}']=this.value;updateList()">${option('','Allt',filters[k])}${opts(arr,filters[k],idx)}</select></label>`;
}
function filterPanel(){
 return `<div class="filters">
 <div class="search">${icon('Search')}<input id="search" aria-label="Leita" placeholder="Leita að atviki, lýsingu eða málsnúmeri" value="${esc(query)}" oninput="query=this.value;updateList()"></div>
 ${btn('Síur','expanded=!expanded;render()','SlidersHorizontal',expanded?'active':'')}
 ${btn('Hreinsa','clearFilters();render()','RotateCcw','plain')}</div>
 ${expanded?`<div class="filtergrid">${filterSelect('status','Staða',statusNames,true)}<label>Tegund<select onchange="filters.kind=this.value;updateList()">${option('','Allt',filters.kind)}${visibleKinds.map(i=>option(i,kinds[i],filters.kind)).join('')}</select></label>
 ${filterSelect('cause','Orsök',[...causes,'Óflokkað'])}${filterSelect('team','Vinnuhópur',[...teams,'Óflokkað'])}
 ${filterSelect('sub','Undirverktaki',[...subs,'Óflokkað'])}${filterSelect('phase','Verkþáttur',[...phases,'Óflokkað'])}
 ${filterSelect('moved','Færsla',['Nei','Já'],true)}
 <label>Málsnúmer<input value="${esc(filters.ref)}" placeholder="RFI-042" oninput="filters.ref=this.value;updateList()"></label>
 ${['count','duration','efficiency','lifts'].map((k,i)=>`<label>${['Fjöldi','Tímalengd (klst.)','Afköst (%)','Skæralyftur'][i]}<div class="row">${['min','max'].map((m,j)=>`<input type="number" aria-label="${m+k}" min="0" step="any" value="${esc(filters[m+k])}" placeholder="${j?'Hámark':'Lágmark'}" oninput="filters['${m+k}']=this.value;updateList()">`).join('')}</div></label>`).join('')}
 <div class="span">LBS-svæði<div class="checks">${allAreas().map(a=>`<label><input type="checkbox" ${filters.area?.includes(a)?'checked':''} onchange="filters.area=Array.from(this.closest('.checks').querySelectorAll(':checked'),n=>n.value);updateList()" value="${esc(a)}">${esc(a)}</label>`).join('')}</div></div></div>`:''}
 <div id="chips">${chips()}</div>`;
}
function chips(){
 const names={stops:'Vinnustopp með og án færslu',open:'Bíða afgreiðslu',loss:'Heildartímatap (klst.)',ref:'Mál',refExact:'Mál',...fields};
 return Object.entries(filters).filter(([,v])=>v!==''&&v!=null&&String(v).length).map(([k,v])=>{
 let label=names[k]||((k.startsWith('min')?'Lágmark · ':'Hámark · ')+fields[k.slice(3)]);
 if(!['open','loss','stops'].includes(k))label+=' · '+(k==='moved'?+v?'Já':'Nei':display(k,v));
 return `<button class="chip" onclick="delete filters['${k}'];render()">${esc(label)} ${icon('X',14)}</button>`}).join('');
}
function registry(data){
 return `<section class="card">${filterPanel()}<div id="results">${results(data)}</div></section>`;
}
function results(data){
 return `<div class="line pad compact"><h2>${data.length} atvik</h2><span class="muted">${data.filter(waiting).length} bíða afgreiðslu · ${num(sum(data,liftHours))} skæralyftustundir · ${num(sum(data,lostHours))} tapaðar mannstundir</span></div>${table(data)}`;
}
function updateList(){$('results').innerHTML=results(filtered());$('chips').innerHTML=chips()}
function analysis(data){
 const groups=grouped(data,group);
 const val=rows=>metric==='count'?rows.length:metric==='hours'?sum(rows,lostHours):rows.filter(isStop).length;
 groups.sort((a,b)=>val(b[1])-val(a[1]));
 const cases=grouped(data,'ref');
 const top=cases[0];
 const areaRows=grouped(data,'area');
 const peak=Math.max(1,...areaRows.flatMap(([,rows])=>visibleKinds.map(i=>rows.filter(r=>r.kind===i).length)));
 return `<section class="callout line"><div><small>ENDURTEKIN MÁL</small><h2>${top?esc(top[0])+' · '+top[1].length+' atvik á '+new Set(top[1].filter(r=>r.area).map(r=>r.area)).size+' svæðum':'Engin tengd mál á tímabilinu'}</h2>
 ${top?num(sum(top[1],lostHours))+' tapaðar mannstundir':''}</div>${top?btn('Skoða atburðarás','caseView(0)','History'):''}</section>
 <div class="analysis"><section class="card pad"><h2>Hvar verða truflanirnar?</h2>
 <div class="row controls"><select aria-label="Flokkun" onchange="group=this.value;render()">${['cause','sub','team','phase','area','ref'].map(k=>option(k,k==='ref'?'Málsnúmer':fields[k],group)).join('')}</select>
 <select aria-label="Mælikvarði" onchange="metric=this.value;render()">${option('count','Öll atvik',metric)}${option('hours','Heildartímatap (klst.)',metric)}${option('stop','Vinnustopp',metric)}</select></div>
 ${groups.map(([name,rows],i)=>`<button class="rank" onclick="rankDrill(${i})"><span class="line">${esc(name)}<b>${num(val(rows))}</b></span><span class="track"><i style="width:${val(rows)*100/Math.max(.001,val(groups[0][1]))}%"></i></span></button>`).join('')}
 </section><section class="card pad"><h2>Atvik eftir svæðum</h2><small>Fjöldi atvika eftir tegund og LBS-svæði</small>
 <div class="heat" style="--kind-count:${visibleKinds.length}"><span></span>${visibleKinds.map(i=>`<span title="${kinds[i]}" style="color:${colors[i]}">${icon(glyphs[i],20)}</span>`).join('')}
 ${areaRows.map(([name,rows])=>`<b>${esc(name)}</b>`+visibleKinds.map(i=>{
 const n=rows.filter(r=>r.kind===i).length;
 return `<button title="${kinds[i]} · ${esc(name)}" style="background:rgba(39,94,173,${.05+.9*n/peak});color:${n/peak>.55?'white':'#153455'}" data-area="${esc(name)}" onclick="drill({area:[this.dataset.area],kind:${i}})">${n}</button>`}).join('')).join('')}</div>
 <div class="legend">${visibleKinds.map(i=>`<span style="color:${colors[i]}">${icon(glyphs[i],16)} ${kinds[i]}</span>`).join('')}</div></section></div>
 <section class="card pad lift-card"><h2>Skæralyftur</h2>
 <p>${num(sum(data,liftHours))} skæralyftustundir · Fjöldi lyfta × tímalengd atviks</p>
 ${btn('Sjá atvik með skæralyftum','drill({minlifts:1})','ListFilter')}</section>
 <section class="card pad"><h2>Tengd mál</h2>${cases.map(([name,rows],i)=>`<button class="case line" onclick="caseView(${i})"><b>${esc(name)}</b><span>${rows.length} atvik · ${num(sum(rows,lostHours))} tapaðar mannst.</span>${icon('ChevronRight')}</button>`).join('')}</section>
 <p class="muted">Heildartímatap = fjöldi starfsmanna × tímalengd × (1 − afköst / 100). Hafnaðar skráningar eru undanskildar tímamati. Atvik getur tengst fleiri en einu máli.</p>`;
}
function rankDrill(i){
 const groups=grouped(filtered(),group);
 const val=rows=>metric==='count'?rows.length:metric==='hours'?sum(rows,lostHours):rows.filter(isStop).length;
 groups.sort((a,b)=>val(b[1])-val(a[1]));
 const key=groups[i][0];drill({[group==='ref'?'refExact':group]:group==='area'?[key]:key,...(metric==='stop'?{stops:1}:metric==='hours'?{loss:1}:{})});
}
function timeSummary(r){
 const total=timeLoss(r);
 if(r.duration==='')return 'Tími ómetinn';
 return hoursText(r.duration)+' klst.'+(total===''?' · Afköst óskráð':' · Afköst '+hoursText(r.efficiency)+'% · Heildartímatap '+hoursText(total)+' klst.');
}
function caseView(i){
 const [name,rows]=grouped(filtered(),'ref')[i];
 popup(name+' · Atburðarás',`<div class="pad"><h2>${rows.length} atvik · ${num(sum(rows,lostHours))} tapaðar mannstundir</h2>
 <p>${num(sum(rows,stopTime))} klst. í stoppi · ${num(sum(rows,slowTime))} klst. í hægari vinnu · ${num(sum(rows,liftHours))} skæralyftustundir</p>
 ${btn('Sía atvik eftir máli','dismiss(true);drill({refExact:grouped(filtered(),\'ref\')['+i+'][0]})','ListFilter')}
 ${[...rows].reverse().map(r=>`<button class="timeline" onclick="dismiss(true);review(${r.id})"><small>${stamp(r.created)} · ${uid(r)} · ${esc(areaLabel(r))}</small><b>${kinds[r.kind]} · ${r.count} starfsm.</b>${esc(r.desc)}<small>${timeSummary(r)} · ${statusNames[r.status]}</small></button>`).join('')}</div>`);
}
