"""Build station CSVs and audit tables from cached USGS responses."""
from collect import sites,Path,json,gzip
from collections import defaultdict,Counter
import csv,math,datetime
Path('stations').mkdir(exist_ok=True)
def writer(file,fields):
    w=csv.writer(file);w.writerow(fields.split());return w
def numeric(x):
    try:return math.isfinite(float(x))
    except (ValueError,TypeError):return False
def read(kind,i):
    pages=json.load(gzip.open(f'raw/{kind}-measurements_{i:03}.json.gz'))
    ids=set()
    for page in pages:
        d=page['data']
        assert len(d['features'])==d['numberReturned']
        for f in d['features']:
            assert f['id'] not in ids
            ids.add(f['id'])
            x=f['properties'];x['record_id']=f['id']
            assert x['monitoring_location_id'] in sites[i:i+12]
            yield x
headers='station time_utc H_m Q_m3_s H_ft Q_ft3_s method quality H_status Q_status control field_visit_id H_record Q_record channel_count channel_types measurement_numbers strict_subset'
with open('pairs.csv','w') as a,open('summary.csv','w') as b,open('review.csv','w') as c,open('channels.csv','w') as e:
    allrows=writer(a,headers)
    summary=writer(b,'station pairs first_date last_date strict_pairs review_groups H_records Q_records reference_readings channel_rows multiple_pair_visits')
    review=writer(c,'station visit time_utc reason H_values Q_values H_ids Q_ids')
    channels=writer(e,'station visit time_utc measurement_number channel_name channel_flow unit type measurement_type record_id')
    for i in range(0,len(sites),12):
        groups=defaultdict(lambda:defaultdict(lambda:[[],[]]))
        ch=defaultdict(list);refs=Counter();nc=Counter()
        for x in read('channel',i):
            s=x['monitoring_location_id'];nc[s]+=1
            ch[s,x['field_visit_id'],x['time']].append(x)
            channels.writerow([s]+[x[k] for k in 'field_visit_id time measurement_number channel_name channel_flow channel_flow_unit channel_measurement_type measurement_type record_id'.split()])
        for x in read('field',i):
            s=x['monitoring_location_id'];r=x['reading_type']
            if r=='ReferencePrimary':refs[s]+=1;continue
            j=['MeanGageHeight','Discharge'].index(r)
            assert x['parameter_code']==['00065','00060'][j]
            groups[s][x['time'],x['field_visit_id']][j].append(x)
        for s in sites[i:i+12]:
            rows=[];nreview=nh=nq=0
            for (t,v),(hs,qs) in sorted(groups[s].items()):
                nh+=len(hs);nq+=len(qs)
                reason=''
                if not t or not v:reason='missing_key'
                elif not hs or not qs:reason='missing_H' if not hs else 'missing_Q'
                elif len(hs)!=1 or len(qs)!=1:reason='ambiguous'
                elif not all(numeric(x['value']) for x in hs+qs):reason='non_numeric'
                elif [x['unit_of_measure'] for x in hs+qs]!=['ft','ft^3/s']:reason='units'
                if reason:
                    nreview+=1
                    review.writerow([s,v,t,reason]+['|'.join(str(x[k]) for x in xs) for k in ['value','record_id'] for xs in (hs,qs)])
                    continue
                h,q=hs[0],qs[0];H,Q=h['value'],q['value']
                method=q['observing_procedure'];quality=q['measurement_rated']
                strict=int(t[:4]>="1850" and h['approval_status']==q['approval_status']=='Approved' and quality in ('Good','Excellent','Fair') and method in ('Mid-section','Acoustic Doppler Current Profiler') and float(Q)>=0)
                linked=ch[s,v,t]
                def distinct(k):return '|'.join(sorted(set(str(x[k]) for x in linked)))
                rows.append([s,t,round(float(H)*.3048,9),round(float(Q)*.3048**3,10),H,Q,method,quality,h['approval_status'],q['approval_status'],q['control_condition'],v,h['record_id'],q['record_id'],len(linked),distinct('channel_measurement_type'),distinct('measurement_number'),strict])
            with open('stations/'+s+'.csv','w') as f:writer(f,headers).writerows(rows)
            allrows.writerows(rows)
            summary.writerow([s,len(rows),rows[0][1][:10] if rows else '',rows[-1][1][:10] if rows else '',sum(r[-1] for r in rows),nreview,nh,nq,refs[s],nc[s],sum(n>1 for n in Counter(r[11] for r in rows).values())])
        print(i,flush=True)
with open('pairs.csv') as source,open('screened.csv','w') as target:
    data=csv.reader(source);out=csv.writer(target)
    out.writerow(next(data))
    out.writerows(r for r in data if r[-1]=='1')
