let currentRows=[],sheetRows=[],pageIndex=0,fromDay,toDay,activeSite;
const isoDay=d=>new Date(d).toISOString().slice(0,10);
function selectDates(s){
  const all=points[s],mode=$('mode').value;
  const eligible=all.filter(p=>(!$('strict').checked||p[2])&&(!$('cut').checked||p[3]<'2026'));
  fromDay=all[0][3];toDay=all[all.length-1][3];
  if(mode==='all'){
    if($('cut').checked&&toDay>'2025-12-31')toDay='2025-12-31';
    if($('period').value!=='0'&&eligible.length){
      const date=new Date(eligible[eligible.length-1][3]);
      date.setUTCFullYear(date.getUTCFullYear()-Number($('period').value));
      fromDay=isoDay(date);
    }
  }else{
    fromDay=$('startDate').value;
    toDay=mode==='day'?fromDay:$('endDate').value;
  }
  let err='';
  if(!fromDay||!toDay||fromDay<'1700-01-01'||toDay>'2026-12-31'||fromDay.length!==10||toDay.length!==10)err='Choose valid dates between 1700 and 2026.';
  else if(fromDay>toDay)err='The start date must be on or before the end date.';
  else if($('cut').checked&&toDay>'2025-12-31')err='Clear “Through 2025” to select dates in 2026.';
  $('dateError').textContent=err;
  if(err)return [];
  return eligible.filter(p=>p[3]>=fromDay&&p[3]<=toDay);
}
function populate(s,rows){
  const saved=$('saveExcel');
  if(saved.firstChild){URL.revokeObjectURL(saved.firstChild.href);saved.replaceChildren()}
  currentRows=rows;activeSite=s;pageIndex=0;
  $('tableTitle').textContent=s+' · Field readings';
  sheetRows=rows.slice();
  const dates=new Set(rows.map(r=>r[3]));
  const err=$('dateError').textContent;
  if($('calendar').checked&&!err){
    const known=new Set(points[s].map(r=>r[3]));
    for(let t=Date.parse(fromDay);t<=Date.parse(toDay);t+=86400000){
      const day=isoDay(t);
      if(!dates.has(day))sheetRows.push([null,null,null,day,'',known.has(day)?'Filtered out':'No paired reading']);
    }
    sheetRows.sort((a,b)=>a[3]<b[3]?-1:a[3]>b[3]?1:0);
  }
  if($('order').value==='desc')sheetRows.reverse();
  $('filtered').disabled=!sheetRows.length;
  $('tableNote').textContent=err||rows.length.toLocaleString()+(rows.length===1?' reading on ':' readings on ')+dates.size.toLocaleString()+(dates.size===1?' day · ':' days · ')+fromDay+' to '+toDay+' UTC';
  renderPage();
}
function renderPage(){
  const count=sheetRows.length;
  const limit=$('limit').value==='all'?Math.min(2000,Math.max(1,count)):+$('limit').value;
  const begin=pageIndex*limit,finish=Math.min(begin+limit,count);
  const frag=document.createDocumentFragment();
  for(let i=begin;i<finish;i++){
    const r=sheetRows[i],tr=document.createElement('tr');
    const add=v=>{const td=tr.insertCell();td.textContent=v??'';return td};
    if(r[0]===null){
      add('—');add(r[3]);add(r[5]).colSpan=10;tr.style.color='#667d89';
    }else{
      const btn=document.createElement('button');btn.textContent='XLSX ↓';
      btn.title='Download this reading';btn.onclick=()=>exportExcel([r],'reading-'+r[3]+'-'+r[4].replaceAll(':','')+'-'+(i+1),btn);
      add('').append(btn);
      [r[3],r[4],r[0],r[1],...r.slice(5,10),r[2]?'Yes':'No',r[10]].forEach(add);
    }
    frag.append(tr);
  }
  if(!count){const tr=document.createElement('tr'),td=tr.insertCell();td.colSpan=12;td.textContent='No matching readings. Change the dates or clear the filters.';frag.append(tr)}
  $('bodyRows').replaceChildren(frag);
  $('sheet').scrollTop=0;
  $('pageInfo').textContent=count?(begin+1)+'–'+finish+' of '+count.toLocaleString()+' rows':'0 rows';
  $('backPage').disabled=!begin;$('nextPage').disabled=finish>=count;
}
async function exportExcel(rows,suffix,btn){
  const station=activeSite,original=btn.textContent;
  btn.disabled=true;btn.textContent='Preparing…';
  try{
    const wb=new ExcelJS.Workbook(),ws=wb.addWorksheet('Field readings',{views:[{state:'frozen',xSplit:2,ySplit:1}]});
    const headers=['Station','Date UTC','Time UTC','Gauge height (m)','Discharge (m³/s)','Method','Quality','H approval','Q approval','Measurement #','Screened','Field visit ID','Availability'];
    ws.columns=headers.map((header,i)=>({header,width:[20,16,14,21,23,40,16,17,17,21,13,43,23][i]}));
    for(const p of rows){
      const date=p[3]<'1900-03-01'?p[3]:new Date(p[3]);
      ws.addRow(p[0]===null?[station,date,null,null,null,null,null,null,null,null,null,null,p[5]]:
        [station,date,p[4],p[0],p[1],...p.slice(5,10),p[2]?'Yes':'No',p[10],'Matched']);
    }
    ws.getColumn(2).numFmt='yyyy-mm-dd';
    ws.getRow(1).height=24;
    ws.getRow(1).eachCell(c=>{c.font={bold:true,color:{argb:'FFFFFFFF'}};c.fill={type:'pattern',pattern:'solid',fgColor:{argb:'FF143C4D'}}});
    ws.autoFilter='A1:M'+ws.rowCount;
    const link=document.createElement('a');
    link.download=station+'-'+suffix+'.xlsx';
    link.href=URL.createObjectURL(new Blob([await wb.xlsx.writeBuffer()],{type:'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'}));
    link.textContent='Save '+link.download;
    const result=$('saveExcel');
    if(result.firstChild)URL.revokeObjectURL(result.firstChild.href);
    result.replaceChildren(link);
    link.click();
  }catch(e){$('tableNote').textContent='Excel export failed. Try a shorter date range or the station CSV.';console.error(e)}
  finally{btn.disabled=false;btn.textContent=original}
}
function initReadings(){
  function modeUI(){
    const mode=$('mode').value;
    $('startWrap').style.display=mode==='all'?'none':'grid';
    $('endWrap').style.display=mode==='range'?'grid':'none';
    $('startText').textContent=mode==='day'?'Date (UTC)':'From';
    $('period').options[0].textContent=mode==='all'?'Full record':'Custom dates';
  }
  modeUI();
  $('mode').onchange=()=>{
    $('period').value='0';
    if($('mode').value!=='all'){
      const rows=(points[site.value]||[]).filter(p=>(!$('strict').checked||p[2])&&(!$('cut').checked||p[3]<'2026'));
      if(rows.length){
        $('startDate').value=rows[$('mode').value==='day'?rows.length-1:0][3];
        $('endDate').value=rows[rows.length-1][3];
      }
    }
    modeUI();draw();
  };
  $('period').onchange=()=>{$('mode').value='all';modeUI();draw()};
  $('resetDates').onclick=()=>{$('strict').checked=$('cut').checked=false;$('mode').value='all';$('period').value='0';modeUI();draw()};
  $('startDate').onchange=$('endDate').onchange=draw;
  $('backPage').onclick=()=>{pageIndex--;renderPage()};
  $('nextPage').onclick=()=>{pageIndex++;renderPage()};
  $('limit').onchange=()=>{pageIndex=0;renderPage()};
  $('calendar').onchange=$('order').onchange=()=>populate(site.value,currentRows);
  $('editDates').onclick=()=>{$('dates').scrollIntoView({block:'center'});$('mode').focus()};
  $('filtered').onclick=()=>exportExcel(sheetRows,fromDay+'-to-'+toDay,$('filtered'));
  $('entire').onclick=()=>exportExcel(points[activeSite],'all-readings',$('entire'));
}
