function exportDialog(){
 const rows=filtered();
 popup('Flytja út atvik',`<div class="pad"><h2>${rows.length} atvik í núverandi vali</h2><p>Útflutningur inniheldur tímastimpla, frumskráningu, yfirferð, tengd mál og tímaáhrif.</p><div class="row">
 ${rows.length?btn('Excel (.xlsx)',"downloadRows('xlsx')",'FileSpreadsheet','primary')+btn('CSV',"downloadRows('csv')",'Download')+btn('Prenta yfirlit','dismiss(true);window.print()','Printer'):''}</div></div>`);
}
function dataGrid(rows){
 const keys=Object.keys(fields).filter(k=>!['full','slow'].includes(k)&&(showSafety||k!=='safety'));
 const numeric=['count','duration','efficiency','lifts'];
 const headers=['Auðkenni','Skrásetjari','Skráð í síma (UTC)','Móttekið (UTC)','Upphaflegur fjöldi','Upphafleg lýsing','Upphaflegt svæði','Upphafleg tegund',
  'Stöng','Hæð','Svæði','Herbergi',...keys.map(k=>fields[k]),'Heildartímatap (klst.)','Tímatap á mann (klst.)','Skæralyftustundir','Mannstundir í stoppi','Fjöldi mynda','Eldra stopp (mín.)','Eldri hægari vinna (mín.)'];
 return [headers,...rows.map(r=>{
  const total=timeLoss(r);
  return [uid(r),r.author,stamp(r.created),stamp(r.received),r.original.count,r.original.desc,r.original.area,originalKind(r),
   ...splitArea(r.area),...keys.map(k=>numeric.includes(k)?r[k]:display(k,r[k])),total,total===''?'':Number((total/r.count).toFixed(9)),liftHours(r),stopHours(r),r.photos.length,r.full,r.slow];
 })];
}
function historyGrid(rows){
 const grid=[['Auðkenni','Breytt (UTC)','Notandi','Aðgerð','Reitur','Fyrra gildi','Nýtt gildi']];
 for(const r of rows)for(const event of r.history){
 const edits=event.diff.length?event.diff:[['','','']];
 for(const [k,a,b] of edits)grid.push([uid(r),stamp(event.when),event.by,event.action,fields[k]||'',a,b]);
 }
 return grid;
}
function xml(s){return esc(s).replace(/[\x00-\x08\x0B\x0C\x0E-\x1F]/g,'')}
function sheet(grid){
 return `<worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><sheetViews><sheetView workbookViewId="0"><pane ySplit="1" topLeftCell="A2" activePane="bottomLeft" state="frozen"/></sheetView></sheetViews><cols>${grid[0].map((h,i)=>`<col min="${i+1}" max="${i+1}" width="${Math.min(65,Math.max(16,...grid.map(row=>String(row[i]).length+4)))}" customWidth="1"/>`).join('')}</cols><sheetData>${grid.map((row,n)=>`<row r="${n+1}">${row.map(v=>typeof v==='number'?`<c><v>${v}</v></c>`:`<c t="inlineStr" s="${n?0:1}"><is><t xml:space="preserve">${xml(v)}</t></is></c>`).join('')}</row>`).join('')}</sheetData><autoFilter ref="A1:${grid[0].length>26?'A':''}${String.fromCharCode(65+(grid[0].length-1)%26)}${grid.length}"/></worksheet>`;
}
function workbook(rows){
 const office='http://schemas.openxmlformats.org/officeDocument/2006/relationships';
 const root='http://schemas.openxmlformats.org/package/2006/relationships';
 const types='application/vnd.openxmlformats-officedocument.spreadsheetml.';
 const files={
 '[Content_Types].xml':`<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="${types}sheet.main+xml"/><Override PartName="/xl/styles.xml" ContentType="${types}styles+xml"/>${[1,2].map(i=>`<Override PartName="/xl/worksheets/sheet${i}.xml" ContentType="${types}worksheet+xml"/>`).join('')}</Types>`,
 '_rels/.rels':`<Relationships xmlns="${root}"><Relationship Id="rId1" Type="${office}/officeDocument" Target="xl/workbook.xml"/></Relationships>`,
 'xl/workbook.xml':`<workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="${office}"><sheets><sheet name="Atvik" sheetId="1" r:id="rId1"/><sheet name="Breytingasaga" sheetId="2" r:id="rId2"/></sheets></workbook>`,
 'xl/_rels/workbook.xml.rels':`<Relationships xmlns="${root}">${[1,2].map(i=>`<Relationship Id="rId${i}" Type="${office}/worksheet" Target="worksheets/sheet${i}.xml"/>`).join('')}<Relationship Id="rId3" Type="${office}/styles" Target="styles.xml"/></Relationships>`,
 'xl/styles.xml':'<styleSheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><fonts count="2"><font><sz val="11"/><name val="Calibri"/></font><font><b/><color rgb="FFFFFFFF"/><sz val="11"/><name val="Calibri"/></font></fonts><fills count="3"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill><fill><patternFill patternType="solid"><fgColor rgb="FF162D48"/></patternFill></fill></fills><borders count="1"><border/></borders><cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs><cellXfs count="2"><xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0"/><xf numFmtId="0" fontId="1" fillId="2" borderId="0" xfId="0" applyFont="1" applyFill="1"/></cellXfs><cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles></styleSheet>',
 'xl/worksheets/sheet1.xml':sheet(dataGrid(rows)),'xl/worksheets/sheet2.xml':sheet(historyGrid(rows))
 };
 return zip(files);
}
// Store the XML parts uncompressed so the local demo can export without network access.
function zip(files){
 const encoder=new TextEncoder(),parts=[],directory=[];
 const u16=n=>[n&255,(n>>>8)&255],u32=n=>[...u16(n),...u16(n>>>16)];
 let position=0;
 for(const [file,body] of Object.entries(files)){
 const name=encoder.encode(file),bytes=encoder.encode(body);
 let crc=-1;
 for(const byte of bytes){crc^=byte;for(let j=0;j<8;j++)crc=(crc>>>1)^((crc&1)?0xedb88320:0)}
 const shared=[...u16(20),...u16(0),...u16(0),...u16(0),...u16(33),...u32(~crc),...u32(bytes.length),...u32(bytes.length),...u16(name.length),...u16(0)];
 const local=Uint8Array.from([...u32(0x04034b50),...shared,...name]);
 parts.push(local,bytes);
 directory.push(...u32(0x02014b50),...u16(20),...shared,...Array(10).fill(0),...u32(position),...name);
 position+=local.length+bytes.length;
 }
 const count=Object.keys(files).length;
 const end=[...u32(0x06054b50),...u32(0),...u16(count),...u16(count),...u32(directory.length),...u32(position),...u16(0)];
 return new Blob([...parts,Uint8Array.from(directory),Uint8Array.from(end)],{type:'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'});
}
function downloadRows(ext){
 const rows=filtered();
 const csv=v=>'"'+(/^\s*[=+@-]/.test(String(v))?"'":'')+String(v).replaceAll('"','""')+'"';
 const file=ext==='xlsx'?workbook(rows):new Blob(['\ufeff',dataGrid(rows).map(row=>row.map(csv).join(';')).join('\r\n')],{type:'text/csv;charset=utf-8'});
 const a=document.createElement('a');a.href=URL.createObjectURL(file);a.download='Atvik-'+today()+'.'+ext;a.click();
 setTimeout(()=>URL.revokeObjectURL(a.href),30000);dismiss(true);
}
