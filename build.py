from pathlib import Path
import base64,gzip,json
def load(f):return Path('dev/'+f).read_text()
def pack(data):return base64.b64encode(gzip.compress(data,compresslevel=6,mtime=0)).decode()
db=json.loads(Path('build/map.json').read_text())
walks=json.loads(Path('build/walks.json').read_text())
walkid={}
for j,ws in walks.items():
 walkid[int(j)]=[]
 for w in ws:
  walkid[int(j)].append(len(db['lines']))
  db['lines'].append([w])
for r in db['records']:
 r.append(sum([walkid.get(j,[])for j in r[8]],[]) if r[1]==2 and r[10]in (1,2,6) else [])
 if r[10]==4:
  r[11]=' / '.join(dict.fromkeys((db['stops'][j][0]+' '+db['stops'][j][1]).upper() for j in r[9]))
raw=json.dumps(db,ensure_ascii=False,separators=(',',':')).encode()
Path('build/geo.json').write_bytes(raw)
a=load('ui.html').replace('@LEAFCSS@',load('leaflet.css')).replace('@LEAFJS@',load('leaflet.js').split('//# sourceMappingURL')[0]).replace('@APP@',load('app.js')).replace('@DATA@',pack(raw)).replace('@FINE@',pack(Path("fine.json").read_bytes()))
for i,title in [(1,'Справочник'),(2,'Интерактивна карта')]:
 Path('build/Sofia-Snow-Map-V%d.html'%i).write_text(a.replace('@VER@',str(i)).replace('@TITLE@',title))
