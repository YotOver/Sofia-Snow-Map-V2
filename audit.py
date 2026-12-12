from pathlib import Path
import json,csv,collections,base64,gzip,re
db=json.load(open('build/geo.json'));R=db['records'];D=db['D'];src=json.load(open('sources/data.json'))
assert len(D)==24 and len(src)==len(R)==7910
assert len(set(s['id']for s in src))==7910
for v in [1,2]:
 text=Path('build/Sofia-Snow-Map-V%d.html'%v).read_text()
 assert f'const initial={v};'in text
 chunks=re.findall(r"unpack\('([a-zA-Z0-9+/=]{200,})'\)",text)
 assert len(chunks)==2
 for b,f in zip(chunks,['build/geo.json','fine.json']):assert gzip.decompress(base64.b64decode(b))==Path(f).read_bytes()
modes=['Само район','По име на улица','Вероятно име','Пилотен участък','По код на ЦГМ','Възможна спирка','Между пресечки','По ориентир','Съседна улица','По име на спирка','Едноименни улици','Населено място']
types=['Улици и булеварди','Спирки','Тротоари','Опасни участъци','Други обекти']
header=['Район','Вид','№ по план','Име','Адрес','Локализация','Ориентир','Възможен тротоар по OSM','Файл','Лист','Ред']
rows=[]
for i,(r,s) in enumerate(zip(R,src)):
 d,k,no,row,cat,name,addr,measures,ids,points,mode,desc,near,walks=r
 assert (D[d],no,row,cat,name,addr,measures)==tuple(s[x] for x in ('district','plan_number','row','category','name','address','measures'))
 assert db['meta'][d][0]==s['source_file'][:-1] and db['meta'][d][1 if k==0 else 3 if k==3 else 2]==s['sheet']
 assert bool(ids or points)==bool(mode)
 for j in points+near:
  t=db['stops'][j]
  assert -20000<t[2]<90000 and 25000<t[3]<100000
 for j in ids+walks:
  assert db['lines'][j]
  for p in db['lines'][j]:
   assert len(p)%2==0 and len(p)>=4
   assert min(p[::2])>-20000 and max(p[::2])<90000 and 25000<min(p[1::2])<=max(p[1::2])<100000
 rows.append([D[d],types[k],no,name,addr,modes[mode],desc,'Да' if walks else '',db['meta'][d][0],s['sheet'],row])
for name,subset in [('coverage',rows),('district-only',[x for x in rows if x[5]==modes[0]])]:
 with open('build/'+name+'.csv','w',encoding='utf-8-sig',newline='')as f:
  w=csv.writer(f,delimiter=';');w.writerow(header);w.writerows([[("'"+v if isinstance(v,str)and v.startswith(('=','+','-','@'))else v)for v in r]for r in subset])
print('Вградени масиви и геометрии, проверени записи',len(rows))
print('Район, записи, с географска връзка, само район')
for i,d in enumerate(D):
 n=sum(x[0]==i for x in R);m=sum(x[0]==i and not x[10]for x in R)
 print(d,n,n-m,m,sep=' | ')
for i,m in enumerate(modes):print(m,sum(x[10]==i for x in R))
