"""Run with Python 3.9+ and curl. Completed batches are cached."""
import json,gzip,subprocess,time,concurrent.futures,os
from pathlib import Path
os.chdir(Path(__file__).resolve().parent)
sites=['USGS-'+x for x in Path('basin_list.txt').read_text().split()]
assert len(set(sites))==len(sites)
Path('raw').mkdir(exist_ok=True)
def fetch(job):
    kind,i=job
    dest=Path(f'raw/{kind}_{i:03}.json.gz')
    if dest.exists():return
    group=sites[i:i+12]
    url='https://api.waterdata.usgs.gov/ogcapi/v0/collections/'+kind+'/items?monitoring_location_id='+','.join(group)+'&limit=50000&f=json'
    if kind=='field-measurements':url+='&parameter_code=00060,00065'
    pages=[];seen=set()
    while url:
        assert url not in seen and url.startswith('https://api.waterdata.usgs.gov/')
        seen.add(url)
        for attempt in range(5):
            try:
                body=subprocess.check_output(['curl','--compressed','-sS','--max-time','150',url])
                data=json.loads(body)
                assert 'features' in data, str(data)[:250]
                assert all(f['properties']['monitoring_location_id'] in group for f in data['features'])
                break
            except Exception as exc:
                print(kind,i,exc,body[:130] if 'body' in locals() else '',flush=True)
                if attempt==4:raise
                time.sleep(5*2**attempt)
        pages.append(dict(url=url,data=data))
        url=next((x['href'] for x in data['links'] if x['rel']=='next'),None)
    temp=dest.with_suffix('.tmp')
    with gzip.open(temp,'wt',compresslevel=3) as out:json.dump(pages,out,separators=(',',':'))
    temp.replace(dest)
    print(kind,i,sum(len(p['data']['features']) for p in pages),flush=True)
if __name__=='__main__':
    with concurrent.futures.ThreadPoolExecutor(5) as pool:
        list(pool.map(fetch,[(k,i) for i in range(0,len(sites),12) for k in ('field-measurements','channel-measurements')]))
