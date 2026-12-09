'use strict';
const $=id=>document.getElementById(id);
const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const icon=(name,size=18)=>'<svg aria-hidden="true" width="'+size+'" height="'+size+'" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round">'+icons[name].map(([tag,attrs])=>'<'+tag+' '+Object.entries(attrs).map(([k,v])=>k+'="'+v+'"').join(' ')+'/>').join('')+'</svg>';
const now=()=>new Date().toISOString();
const today=()=>now().slice(0,10);
function offset(n,base=today()){return new Date(Date.parse(base.slice(0,10)) + n*86400000).toISOString().slice(0,10)}
const date=s=>s.slice(0,10).split('-').reverse().join('.');
const stamp=s=>s?date(s)+' kl. '+s.slice(11,19):'Bíður sendingar';
const short=s=>Number(s.slice(8,10))+'.'+Number(s.slice(5,7))+'.';
const num=v=>v.toLocaleString('de-DE',{maximumFractionDigits:2});
const uid=r=>'EVT-'+String(r.id).padStart(6,'0');
// Persisted kind IDs stay stable even when the display order changes.
const kinds=['Vinnustopp','Hægari vinna','Vinnustopp og færsla','Öryggistilvik','Umframvinna','Annað'];
const productionKinds=[1,0,2,4,5];
const showSafety=false;
const visibleKinds=showSafety?[...productionKinds,3]:productionKinds;
const visibleRows=()=>state.rows.filter(r=>visibleKinds.includes(r.kind));
const colors=['#ea642b','#4276d8','#16a398','#9b70c9','#b8790f','#64748b'];
const glyphs=['OctagonPause','Gauge','ArrowLeftRight','ShieldAlert','Clock3','Ellipsis'];
const brand='<span class="mark"><i></i><i></i><i></i></span>ÍSTAK <span class="brand-name">| Truflunarskrá</span>';
const statusNames=['Nýtt','Staðfest af hópstjóra','Þarf upplýsingar','Samþykkt','Hafnað','Lokað'];
const areas=['S2.2H.N.201','S2.2H.S.218','S1.1H.C.109','S1.1H.M.116','S3.1H.N.104','S3.2H.M.223'];
const areaLabel=r=>r.area||'LBS vantar';
const allAreas=()=>[...new Set(visibleRows().map(areaLabel))].sort((a,b)=>a.localeCompare(b,'is',{numeric:true}));
const isStop=r=>r.kind===0||r.kind===2;
function approvalBonus(r){
 return r.status===3||(r.status===5&&!r.reason)||r.history.some(h=>h.diff.some(([key,,v])=>key==='status'&&v===statusNames[3]));
}
const earned=r=>1+Number(approvalBonus(r));
function timeLoss({count,duration,efficiency}){
 if(!count||duration===''||efficiency==='')return '';
 return Number((count*duration*(1-efficiency/100)).toFixed(9));
}
const hoursText=value=>Number(value).toLocaleString('de-DE',{maximumFractionDigits:6});
function legacyFields(r){
 if('duration' in r)return;
 const hasFull=Number(r.full)>0,hasSlow=Number(r.slow)>0;
 r.duration=hasFull||hasSlow?(Number(r.full)+Number(r.slow))/60:'';
 r.efficiency=hasSlow?'':hasFull?0:100;
 r.materials='';
 r.lifts=0;
 r.originalKind=r.original.kind===2?'Færsla milli svæða':kinds[r.original.kind];
}
const originalKind=r=>r.originalKind||kinds[r.original.kind];
const subs=['Eigin vinna','Rafverk','Lagnateymi','Steypuverk','Innréttingar'];
const teams=['Hópur A','Hópur B','Hópur C','Hópur D','Hópur E'];
const phases=['Mótasmíði','Raflagnir','Loftræsing','Steypuvinna','Innveggir','Frágangur'];
const causes=['Hönnun','Efnisbið','Aðgengi','Tækjabilun','Veður','Samræming'];
const refTypes=['RFI','NOC','Fyrirmæli','Breyting','Annað'];
const people=['Bjarni Ólafsson','Eva Jónsdóttir','Jón Þórsson','Rósa Eiríksdóttir'];
const manager='Anna Björk',lead='Haukur Már';
const initialTypes=['Vinnuslys','Næstum slys','Tjón á búnaði','Hættulegar aðstæður'].map(name=>({name,text:true,required:true,active:true}));
const fields={kind:'Tegund',area:'LBS-svæði',count:'Starfsmenn',desc:'Lýsing',materials:'Efni og tæki',lifts:'Fjöldi skæralyfta',duration:'Tímalengd (klst.)',efficiency:'Afköst (%)',full:'Fullt stopp (mín.)',slow:'Hægari vinna (mín.)',moved:'Færsla milli svæða',to:'Áfangasvæði',sub:'Undirverktaki',team:'Vinnuhópur',phase:'Verkþáttur',cause:'Líkleg orsök',refs:'Tengd mál',notes:'Athugasemdir verkstjóra',safety:'Öryggisflokkur',status:'Staða',answer:'Svar við fyrirspurn',question:'Beiðni um upplýsingar',reason:'Ástæða höfnunar'};
function display(k,v){
 if(v==null||v==='')return '—';
 if(k==='kind')return kinds[v];
 if(k==='status')return statusNames[v];
 if(k==='moved')return v?'Já':'Nei';
 if(k==='refs')return v.join(', ')||'—';
 return String(v);
}
function empty(){return {kind:0,area:'',count:1,desc:'',materials:'',lifts:0,duration:'',efficiency:100,full:'',slow:'',moved:false,to:'',sub:'',team:'',phase:'',cause:'',refs:[],notes:'',safety:'',status:0,answer:'',question:'',reason:''}}
function changes(r,values,by,action,when=now()){
 const diff=[];
 for(const k of Object.keys(fields))if(k in values && JSON.stringify(r[k])!==JSON.stringify(values[k])){
  diff.push([k,display(k,r[k]),display(k,values[k])]);r[k]=values[k];
 }
 r.history.push({when,by,action,diff});
}
function create(id,data,created,author,received,photos=[]){
 const original={...empty(),...data};
 if(isStop(original))original.efficiency=0;
 return {...original,original,id,author,created,received,photos,history:[]};
}
function samples(){
 const rows=[];
 const descriptions=['Loftræsilögn skarast við fyrirhugaðan vegg.','Festingar vantar fyrir næsta verkhluta.','Aðkomuleið lokuð vegna hífinga.','Lyfta stöðvuð vegna bilunar.','Vindur takmarkar vinnu við útvegg.','Bíða þarf eftir að annar hópur ljúki frágangi.'];
 let seed=297;
 function rand(n){seed=(seed*16807)%2147483647;return seed%n}
 const volumes=[4,6,3,7,5,2,4,5,8,4,6,3,5,6];
 for(let d=0;d<14;d++)for(let j=0;j<volumes[d];j++){
  const i=rows.length, latest=d===13&&j===5;
  const kind=latest?0:i%13===2?3:i%11===0?4:i%17===3?5:[0,0,0,1,1,2][rand(6)];
  const cause=latest?0:[0,0,0,1,1,2,3,4,5][rand(9)];
  const recurring=cause===0&&kind!==3&&kind!==4&&kind!==5;
  const a=latest?0:recurring?j%2:rand(6);
  const t=rand(5);
  const base=Date.parse(offset(d-13));
  const morning=Math.max(0,Math.min(7*3600000,Date.now()-base-90*60000));
  const elapsed=d===13?morning+Math.floor((Date.now()-base-morning)*(j+1)/7):(425+j*68+rand(24))*60000;
  const created=new Date(base+elapsed).toISOString();
  const val={kind,area:areas[a],count:latest?7:2+rand(7),desc:kind===3?'Hlíf losnaði við flutning á búnaði. Svæðið var afmarkað.':kind===4?'Aukavinna við frágang á nýju lagnagati.':kind===5?'Breytt vinnuröð við afhendingu.':descriptions[cause],safety:kind===3?'Næstum slys':'',moved:kind===2};
  const row=create(115+i,val,created,people[i%4],new Date(Math.min(Date.now(),base+elapsed+3000)).toISOString());
  const status=d===13?[3,1,2,0,1,0][j]:d===12&&j<2?1:d===11&&j===0?2:i%17===0?4:i%3===0?5:3;
  const then=m=>new Date(Math.min(Date.now(),base+elapsed+m*60000)).toISOString();
  if(status===1)changes(row,{status:1},lead,'Hópstjóri staðfesti',then(3));
  if(status===2)changes(row,{status:2,question:'Hvaða hópur var á svæðinu og hversu lengi? '},manager,'Óskað eftir upplýsingum',then(5));
  if(status>=3){
   const refs=recurring?['RFI-042']:kind===3?[]:[['NOC-012','Fyrirmæli-17','RFI-028','Breyting-08','RFI-053'][rand(5)]];
   changes(row,{status:status===5?3:status,sub:subs[t],team:teams[t],phase:recurring?'Innveggir':phases[t],cause:kind===3?'Aðgengi':causes[cause],duration:kind===3?'':(1+rand(6))/4,efficiency:isStop(row)?0:kind===1?75:100,lifts:i%4===0?2:0,materials:i%4===0?'Tvær skæralyftur':'',to:kind===2?areas[(a+1)%6]:'',refs,reason:status===4?'Tvöföld skráning.':'',notes:recurring?'Bíðum eftir uppfærðri teikningu frá hönnuði.':''},manager,status===4?'Skráningu hafnað':'Skráning samþykkt',then(15));
   if(status===5)changes(row,{status:5},manager,'Atviki lokað',then(36));
  }
  rows.push(row);
 }
 return rows;
}
let state,db,busy=false,disconnected=sessionStorage.getItem('istakOffline')==='yes';
const online=()=>navigator.onLine&&!disconnected;
const sorted=()=>visibleRows().sort((a,b)=>b.created.localeCompare(a.created)||b.id-a.id);
const received=()=>sorted().filter(r=>r.received);
function openDb(){
 return new Promise((ok,fail)=>{
  const req=indexedDB.open('istak-verkstjori-2026',1);
  req.onupgradeneeded=()=>req.result.createObjectStore('demo');
  req.onerror=()=>fail(req.error);
  req.onsuccess=()=>{db=req.result;ok()};
 });
}
async function transact(edit){
 return new Promise((ok,fail)=>{
  const tx=db.transaction('demo','readwrite'),store=tx.objectStore('demo');
  let updated;
  const get=store.get('project');get.onsuccess=()=>{
   updated=get.result||{rows:samples(),sampleDay:today(),types:initialTypes,requireLead:false,mode:'Valmynd',revision:0};
   for(const row of updated.rows){
    legacyFields(row);
    // Older drafts used 100% as the default even when work was stopped.
    if(isStop(row)&&row.full===''&&row.slow==='')row.efficiency=0;
   }
   if(edit&&state&&updated.revision!==state.revision){tx.abort();return}
   if(edit)edit(updated);
   if(edit||!get.result){updated.revision++;store.put(updated,'project')}
  };
  tx.oncomplete=()=>{state=updated;ok()};
  tx.onabort=()=>fail(new Error('Vistun tókst ekki. Athugaðu laust pláss eða endurhladdu ef annar gluggi breytti gögnunum.'));
 });
}
async function commit(edit,message,after){
 if(busy)return;
 busy=true;
 try{await transact(edit);if(after)after();dismiss(true);render();notify(message)}
 catch(e){notify(e.message)}finally{busy=false}
}
async function sync(){
 if(!state||busy)return;
 if(online()&&state.rows.some(r=>!r.received)){
  busy=true;try{await transact(data=>{for(const r of data.rows)if(!r.received)r.received=now()});notify('Biðröð send á sýndarþjón')}catch(e){notify(e.message)}finally{busy=false}
 }
 render();
}
