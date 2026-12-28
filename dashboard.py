from collect import Path,sites,json
import csv,collections
summary=list(csv.DictReader(open('summary.csv')))
assert [x['station'] for x in summary]==sites
points={s:[] for s in sites}
for r in csv.DictReader(open('pairs.csv')):
    points[r['station']].append([float(r['H_ft']),float(r['Q_ft3_s']),int(r['strict_subset']),int(r['time_utc'][:4])])
for x in summary:assert len(points[x['station']])==int(x['pairs'])
html="""<!doctype html><html lang=en><meta charset=utf-8><meta name=viewport content="width=device-width,initial-scale=1"><title>USGS field visits</title>
<style>body{background:#f0f5f5;color:#123544;font:16px/1.5 system-ui;margin:4% auto;padding:0 4%;max-width:1020px}h1{font-size:clamp(27px,4vw,46px);letter-spacing:-1px;margin:8px 0}b,a{color:#006e69}section{background:white;border:1px solid #cfdfdf;padding:3%;border-radius:14px;margin:20px 0}select,input{padding:9px;font:inherit;color:inherit;border:1px solid #aac3c4;border-radius:6px;max-width:100%}canvas{width:100%;display:block}small{color:#465f6c}label{display:inline-block;margin:6px}button{font-size:18px;background:white;border:1px solid #abc;padding:8px 14px;border-radius:6px;cursor:pointer}</style>
<b>HYDROLOGY &nbsp; / &nbsp; USGS FIELD MEASUREMENTS</b><h1>Gauge height and discharge</h1>
<div id="overall"></div><section>
<button id="prev" aria-label="Previous station">‹</button> <select id="site" aria-label="Station"></select> <button id="next" aria-label="Next station">›</button>
<label><input id="strict" type=checkbox> Screened only</label><label><input type=checkbox id="cut"> Through 2025</label>
<p id="details"></p><canvas id="plot" width=1800 height=910></canvas>
<small><b>● Screened pairs</b> &nbsp; ● Other pairs &nbsp; · &nbsp; Each dot shows one matched observation. Axes rescale to the selection.</small></section>
<h3>How to read this plot</h3>Measurements are matched by station, visit ID and exact recorded UTC time. The screened view requires a year of 1850 or later, both records approved, nonnegative flow, a rating of Fair, Good or Excellent, and a mid-section or acoustic Doppler current profiler measurement. This optional filter can exclude older observations disproportionately.
<p>Check changes in gauge datum, river conditions and historical methods before fitting one curve across decades. A field visit can include multiple readings. Keep visits together when splitting data.</p>
<a id="source">Open station at USGS ↗</a> · <a href="https://api.waterdata.usgs.gov/ogcapi/v0/collections/field-measurements">API source</a>
<script>
const data=DATA,ids=Object.keys(data),el=id=>document.getElementById(id),sel=el('site'),fmt=n=>n.toLocaleString('en-US');
for(const s of ids)sel.add(new Option(s+' · '+data[s].length,s));
el('overall').textContent=fmt(ids.reduce((n,s)=>n+data[s].length,0))+' pairs across '+ids.length+' requested stations · Snapshot 29 Dec 2026 IST';
function draw(){
let s=sel.value,pts=data[s].filter(p=>(!el('strict').checked||p[2])&&(!el('cut').checked||p[3]<=2025)),ctx=el('plot').getContext('2d');
ctx.clearRect(0,0,1800,910);el('source').href='https://waterdata.usgs.gov/monitoring-location/'+s.slice(5)+'/';
el('details').textContent=fmt(pts.length)+' pairs shown';if(!pts.length)return;
let years=pts.map(p=>p[3]);el('details').textContent+=' · '+Math.min(...years)+'–'+Math.max(...years)+' · '+fmt(pts.filter(p=>p[2]).length)+' screened';
let xs=pts.map(p=>p[0]*.3048),ys=pts.map(p=>p[1]*.3048**3),a=Math.min(...xs),b=Math.max(...xs),c=Math.min(0,...ys),d=Math.max(0,...ys);if(a===b)b++;if(c===d)d++;
ctx.font='28px system-ui';ctx.fillStyle='#264657';ctx.textAlign='left';ctx.fillText('Discharge (m³/s)',190,42);
ctx.textAlign='center';ctx.fillText('Gauge height (m)',960,880);
for(let i=0;i<=5;i++){
let x=190+306*i,y=760-135*i;ctx.strokeStyle='#d4e1e4';ctx.beginPath();ctx.moveTo(190,y);ctx.lineTo(1720,y);ctx.moveTo(x,85);ctx.lineTo(x,760);ctx.stroke();
ctx.textAlign='right';ctx.fillText(String(+((d-c)*i/5+c).toPrecision(4)),170,y+8);
ctx.textAlign='center';ctx.fillText(String(+((b-a)*i/5+a).toFixed(3)),x,810)}
for(let k of [0,1])pts.forEach((p,i)=>{if(p[2]!==k)return;ctx.fillStyle=k?'#00877abf':'#60798985';ctx.beginPath();ctx.arc(190+1530*(xs[i]-a)/(b-a),760-675*(ys[i]-c)/(d-c),6,0,7);ctx.fill()})}
for(let id of ['site','strict','cut'])el(id).onchange=draw;
function move(k){sel.selectedIndex=(sel.selectedIndex+k+ids.length)%ids.length;draw()}
el('next').onclick=()=>move(1);el('prev').onclick=()=>move(-1);draw()
</script></html>"""
Path('USGS_dashboard.html').write_text(html.replace('=DATA,','='+json.dumps(points,separators=(',',':'))+','))
