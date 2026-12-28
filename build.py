from pathlib import Path
import csv,json
root=Path(__file__).resolve().parent
data={}
for r in csv.DictReader((root/'summary.csv').open()):
    s=r['station']
    data[s]=[[float(x['H_m']),float(x['Q_m3_s']),int(x['strict_subset']),x['time_utc'][:10],x['time_utc'][11:19],x['method'],x['quality'],x['H_status'],x['Q_status'],x['measurement_numbers'],x['field_visit_id']] for x in csv.DictReader((root/'stations'/(s+'.csv')).open())]
    assert len(data[s])==int(r['pairs'])
    assert sum(x[2] for x in data[s])==int(r['strict_pairs'])
(root/'points.js').write_text('const points='+json.dumps(data,separators=(',',':'))+';')
