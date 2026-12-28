from collect import sites,Path
import csv,collections,math
rows=list(csv.DictReader(open('summary.csv')))
assert [r['station'] for r in rows]==sites
reason=collections.Counter();method=collections.Counter();counts=collections.Counter()
with open('pairs.csv') as master:
    it=csv.DictReader(master)
    reviews=collections.defaultdict(list)
    for r in csv.DictReader(open('review.csv')):
        reviews[r['station']].append(r);reason[r['reason']]+=1
    for s,x in zip(sites,rows):
        records=list(csv.DictReader(open('stations/'+s+'.csv')))
        assert len(records)==int(x['pairs'])
        assert len(set((r['time_utc'],r['field_visit_id']) for r in records))==len(records)
        assert len(reviews[s])==int(x['review_groups'])
        for key in ['H','Q']:
            ids=[r[key+'_record'] for r in records]+[i for r in reviews[s] for i in r[key+'_ids'].split('|') if i]
            assert len(set(ids))==len(ids)==int(x[key+'_records'])
        for r in records:
            assert r==next(it) and r['station']==s
            assert abs(float(r['H_m'])-float(r['H_ft'])*.3048)<1e-7
            assert abs(float(r['Q_m3_s'])-float(r['Q_ft3_s'])*.028316846592)<1e-7
            method[r['method']]+=1
            counts['through_2025']+=int(r['time_utc'][:4])<=2025
            counts['linked_channel']+=int(r['channel_count'])>0
            counts['both_approved']+=r['Q_status']==r['H_status']=='Approved'
            counts['negative_Q']+=float(r['Q_ft3_s'])<0
            counts['strict_through_2025']+=int(r['strict_subset']) and int(r['time_utc'][:4])<=2025
    assert next(it,None)==None
for k in ['pairs','strict_pairs','review_groups','H_records','Q_records','reference_readings','channel_rows','multiple_pair_visits']:
    counts[k]=sum(int(r[k]) for r in rows)
assert counts['channel_rows']==sum(1 for r in csv.DictReader(open('channels.csv')))
print('Station files checked',len(rows))
print('No pairs',[r['station'] for r in rows if not int(r['pairs'])])
print('Range',min(x['first_date'] for x in rows if x['pairs']!='0'),max(x['last_date'] for x in rows))
print('Pair counts by station',min(int(x['pairs']) for x in rows),max(int(x['pairs']) for x in rows))
for c in (counts,reason,method):
    for k,n in c.most_common():print(k,n)
print('Top five by screened count')
for r in sorted(rows,key=lambda x:-int(x['strict_pairs']))[:5]:print(r['station'],r['strict_pairs'],r['first_date'],r['last_date'])
with open('screened.csv') as f:
    assert sum(1 for r in csv.DictReader(f) if r['strict_subset']=='1')==counts['strict_pairs']
