function present(index=0){
 const rows=filtered(),cases=grouped(rows,'ref');
 if(!cases.length)return notify('Engin tengd mál á tímabilinu. Veldu lengra tímabil.');
 const [name,linked]=cases[index];
 const total=sum(rows,hours),impact=sum(linked,hours);
 const ratio=total?Math.round(1000*impact/total)/10:0;
 const shown=grouped(linked,'area');
 const peak=Math.max(1,...shown.map(([,r])=>r.length));
 const [a,b]=dates();
 popup('Sundahöfn · '+(a?date(a):'Upphaf')+' – '+(b?date(b):'í dag'),`<div class="storyinner">
 <div class="storytop"><div><small>TENGT MÁL</small><h1>${esc(name)}</h1></div>
 <select aria-label="Velja mál" onchange="present(+this.value)">${opts(cases.map(([key])=>key),index,true)}</select></div>
 <div class="storygrid"><div>
 <div class="big">${total?num(ratio)+'%':'—'}</div>
 <h2>af skráðum mannstundum í fullu stoppi tengjast þessu máli</h2>
 <div class="proportion"><i style="width:${ratio}%"></i></div>
 <p>${num(impact)} af ${num(total)} mannstundum á tímabilinu</p>
 </div><div class="storyareas"><h2>${linked.length} af ${rows.length} atvikum</h2>
 ${shown.map(([area,arr])=>`<button onclick="storyDrill(${index},'${area}')"><div class="line"><span>${area}</span><b>${arr.length} atvik</b></div><div class="proportion"><i style="width:${100*arr.length/peak}%"></i></div></button>`).join('')}
 </div></div>
 <div class="storybottom"><div>${icon('Clock3',23)}<b>${sum(linked.filter(active),r=>r.full)} mín.</b> í fullu stoppi</div><div>${icon('Gauge',23)}<b>${sum(linked.filter(active),r=>r.slow)} mín.</b> í hægari vinnu</div></div>
 <div class="line"><p class="muted">Sýnigögn · Tímamat útilokar hafnaðar færslur. Sama atvik getur tengst fleiri málum.</p>
 ${btn('Skoða atburðarás','dismiss(true);caseView('+index+')','History','primary')}</div>
 </div>`);
 modal.className='story';
}
function storyDrill(i,area){
 const key=grouped(filtered(),'ref')[i][0];
 dismiss(true);drill({refExact:key,area:[area]});
}
function liveImpact(){
 const form=$('reviewForm');
 if(!form)return;
 const val=form.elements.full.value;
 const count=form.elements.count.value;
 $('live').textContent=val===''||!count?'Skráðu lengd stopps til að sjá áhrifin.':num(+count*+val/60)+' mannstundir í fullu stoppi · '+count+' × '+val+' mín.';
}
function ringClick(e){
 const box=e.currentTarget.getBoundingClientRect();
 const angle=(Math.atan2(e.clientY-box.top-box.height/2,e.clientX-box.left-box.width/2)*180/Math.PI+450)%360;
 const rows=filtered();let boundary=0;
 for(const [cause,group] of grouped(rows,'cause')){
  boundary+=360*group.length/rows.length;
  if(angle<boundary){drill({cause});return}
 }
}
document.addEventListener('click',e=>{
 const s=$('side');
 if(s?.classList.contains('visible')&&!s.contains(e.target)&&!e.target.closest('.mobile'))s.classList.remove('visible');
});
document.addEventListener('keydown',e=>{if(e.key==='Escape')$('side')?.classList.remove('visible')});
