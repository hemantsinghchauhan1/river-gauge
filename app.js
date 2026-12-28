const $=id=>document.getElementById(id),site=$('site'),chart=$('chart'),ctx=chart.getContext('2d');
let visible=[];
function search(){
  const q=$('search').value.trim().toUpperCase().replace(/^USGS-/,'');
  site.options.length=0;
  for(const s of Object.keys(points))if(s.includes(q))site.add(new Option(s,s));
  draw();
}
function draw(){
  const w=chart.clientWidth,h=chart.clientHeight,dpr=window.devicePixelRatio||1,s=site.value;
  chart.width=w*dpr;chart.height=h*dpr;ctx.scale(dpr,dpr);
  visible=[];
  $('csv').hidden=$('source').hidden=!s;
  $('title').textContent=s||'No matching gauge';
  $('info').textContent=$('readout').textContent='';
  $('history').hidden=!s;
  $('records').hidden=!s;
  if(!s)return;
  $('csv').href='stations/'+s+'.csv';
  $('source').href='https://waterdata.usgs.gov/monitoring-location/'+s.slice(5)+'/';
  const rows=selectDates(s);
  populate(s,rows);
  $('info').textContent=rows.length+(rows.length===1?' pair shown':' pairs shown')+(rows.length?'  ·  '+rows[0][3]+' to '+rows[rows.length-1][3]:' — try clearing a filter');
  renderHistory(s,rows);
  if(!rows.length)return;
  const xs=rows.map(p=>p[0]),ys=rows.map(p=>p[1]),x0=Math.min(...xs),y0=Math.min(0,...ys),dx=Math.max(...xs)-x0||1,dy=Math.max(0,...ys)-y0||1;
  const left=62,bottom=h-54,X=t=>left+t*(w-left-25),Y=t=>bottom-t*(bottom-38);
  ctx.font='12px system-ui';ctx.fillStyle='#496372';ctx.strokeStyle='#e1ebef';
  ctx.fillText('Discharge (m³/s)',left,20);ctx.textAlign='center';ctx.fillText('Gauge height (m)',X(.5),h-6);
  const n=w<520?3:6;
  for(let i=0;i<=n;i++){
    const t=i/n,x=X(t),y=Y(t);
    ctx.beginPath();ctx.moveTo(x,bottom);ctx.lineTo(x,Y(1));ctx.moveTo(left,y);ctx.lineTo(X(1),y);ctx.stroke();
    ctx.textAlign='right';ctx.fillText(String(+(y0+t*dy).toPrecision(4)),left-8,y+4);
    ctx.textAlign='center';ctx.fillText(String(+(x0+t*dx).toFixed(3)),x,bottom+20);
  }
  for(const p of rows.slice().sort((a,b)=>a[2]-b[2])){
    const x=X((p[0]-x0)/dx),y=Y((p[1]-y0)/dy);
    visible.push({x,y,p});ctx.fillStyle=p[2]?'#008476bb':'#899eb188';
    ctx.beginPath();ctx.arc(x,y,3.4,0,2*Math.PI);ctx.fill();
  }
  $('readout').textContent='Hover or tap a point for details';
}
function inspect(e){
  let nearest=null,best=225;
  for(const v of visible){
    const dist=(v.x-e.offsetX)**2+(v.y-e.offsetY)**2;
    if(dist<best){best=dist;nearest=v.p}
  }
  if(nearest)$('readout').textContent=nearest[3]+' · '+nearest[0].toFixed(3)+' m · '+Number(nearest[1].toPrecision(5))+' m³/s';
}
chart.onpointermove=chart.onclick=inspect;
$('search').oninput=search;
for(const id of ['strict','cut','site'])$(id).onchange=draw;
for(const [id,k] of [['prev',-1],['next',1]])$(id).onclick=()=>{
  if(site.length)site.selectedIndex=(site.selectedIndex+k+site.length)%site.length;
  draw();
};
initReadings();
window.onresize=draw;
search();
