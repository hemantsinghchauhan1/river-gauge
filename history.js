// Render matched readings on a shared UTC date axis. No interpolation between visits.
function renderHistory(station,rows){
  const box=$('timeline'),output=$('observation'),years=Number($('period').value);
  const last=rows.length?new Date(rows[rows.length-1][3]):null;
  if(last)last.setUTCFullYear(last.getUTCFullYear()-years);
  const data=rows.filter(r=>!years||Date.parse(r[3])>=last.getTime());
  const n=data.length;
  $('exportPlot').disabled=!n;
  box.replaceChildren();
  output.textContent='';
  $('caption').textContent=station+' · '+n.toLocaleString('en-US')+' matched pairs';
  if(!n){output.textContent='No observations for this selection.';return}
  const format=v=>Number(v.toPrecision(5)).toLocaleString('en-US',{maximumSignificantDigits:5});
  const W=Math.max(270,Math.round(box.clientWidth)),H=540,L=61,R=W-20;
  const first=Date.parse(data[0][3]),end=Date.parse(data[n-1][3]);
  const xx=t=>first===end?(L+R)/2:L+(R-L)*(t-first)/(end-first);
  const x=data.map(r=>xx(Date.parse(r[3])));
  const spec=[{key:1,name:'Discharge (m³/s)',color:'#007e72'},{key:0,name:'Gauge height (m)',color:'#3658b1'}];
  const label=(x,y,text,anchor='start',color='#506777',weight=400)=>'<text x="'+x+'" y="'+y+'" text-anchor="'+anchor+'" fill="'+color+'" font-weight="'+weight+'">'+text+'</text>';
  const line=(x,y,a,b,color)=>'<line x1="'+x+'" y1="'+y+'" x2="'+a+'" y2="'+b+'" stroke="'+color+'"/>';
  const status=($('strict').checked?'Screened':'All pairs')+($('cut').checked?' · through 2025':'');
  let svg='<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 '+W+' '+H+'" style="display:block;width:100%" font-family="Arial,sans-serif" font-size="12" role="img" aria-label="Field measurements over time for '+station+'"><rect width="100%" height="100%" fill="white"/>';
  svg+=label(4,16,station+' · '+status,'start','#15364a',600);
  svg+=label(4,35,data[0][3]+' – '+data[n-1][3]+' · '+n+' pairs');
  const ticks=[];
  const startYear=+data[0][3].slice(0,4),endYear=+data[n-1][3].slice(0,4);
  const step=[1,2,5,10,20,25,50,100,200].find(v=>v>=(endYear-startYear)/Math.max(2,Math.floor((R-L)/65)))||500;
  for(let yr=Math.ceil(startYear/step)*step;yr<=endYear;yr+=step){
    const time=Date.UTC(yr,0,1);
    if(time>=first&&time<=end)ticks.push([xx(time),yr]);
  }
  if(ticks.length<2){
    ticks.length=0;
    ticks.push([xx(first),data[0][3]]);
    if(end!==first)ticks.push([xx(end),data[n-1][3]]);
  }
  spec.forEach((panel,j)=>{
    const vals=data.map(r=>r[panel.key]),lo=Math.min(...vals),hi=Math.max(...vals);
    const base=j?lo:Math.min(lo,0),span=hi-base||Math.max(1,Math.abs(hi)*.1);
    const unit=10**Math.floor(Math.log10(span/4));
    const increment=[1,1.5,2,2.5,3,4,5,6,8,10].map(v=>v*unit).find(v=>v>=span/4)||10*unit;
    const min=Math.floor(base/increment)*increment,count=Math.max(1,Math.ceil((hi-min)/increment));
    const top=84+j*235,bottom=top+174;
    panel.y=vals.map(v=>bottom-(v-min)/(count*increment)*174);
    svg+=label(4,top-16,panel.name,'start',panel.color,700);
    if(W>440)svg+=label(R,top-16,'Min '+format(lo)+'    /    Max '+format(hi),'end',panel.color);
    for(let i=0;i<=count;i++){
      const y=bottom-i/count*174,v=min+i*increment;
      svg+=line(L,y,R,y,'#dfe8ed')+label(L-9,y+4,format(Math.abs(v)<increment*1e-8?0:v),'end');
    }
    for(const [a,txt] of ticks)svg+=line(a,top,a,bottom,'#edf1f4')+label(Math.min(a,W-35),bottom+19,txt,'middle');
    svg+='<g fill="'+panel.color+'" stroke="'+panel.color+'">';
    x.forEach((a,i)=>{
      const b=panel.y[i];
      if(!j)svg+='<path d="M'+a+' '+bottom+'V'+b+'" stroke-opacity=".23"/>';
      svg+='<circle cx="'+a+'" cy="'+b+'" r="'+(n>600?2:2.8)+'" stroke="none" fill-opacity=".76"/>';
    });
    svg+='</g>';
  });
  svg+=label((L+R)/2,537,'Field visit date (UTC)','middle')+'</svg>';
  box.innerHTML=svg;
  const plot=box.firstElementChild;
  const cursor=document.createElementNS(plot.namespaceURI,'g');
  plot.append(cursor);
  function select(i){
    const p=data[i];
    cursor.innerHTML=line(x[i],84,x[i],493,'#193e52')+spec.map(v=>'<circle cx="'+x[i]+'" cy="'+v.y[i]+'" r="5" fill="'+v.color+'" stroke="white" stroke-width="2"/>').join('');
    output.textContent=p[3]+'   ·   Discharge '+format(p[1])+' m³/s   ·   Gauge height '+format(p[0])+' m';
  }
  select(n-1);
  box.onpointermove=box.onclick=e=>{
    const rect=plot.getBoundingClientRect(),px=(e.clientX-rect.left)*W/rect.width,py=(e.clientY-rect.top)*H/rect.height;
    const ys=spec[py<290?0:1].y;
    let best=Infinity,index=0;
    x.forEach((v,i)=>{const d=(v-px)**2+(ys[i]-py)**2;if(d<best){best=d;index=i}});
    select(index);
  };
  $('exportPlot').onclick=()=>{
    const a=document.createElement('a');
    a.href=URL.createObjectURL(new Blob([svg],{type:'image/svg+xml'}));
    a.download=station+'-history.svg';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),5000);
  };
}
