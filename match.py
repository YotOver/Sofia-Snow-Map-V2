import re,json,collections as c,pickle,math,shapely as s,functools
from shapely.geometry import Point,LineString
from shapely.ops import substring,nearest_points
from rapidfuzz import process,fuzz
reg,roads,geo,pl,ad,stops=pickle.load(open('net.pkl','rb'))
stops=[list(t) for t in dict.fromkeys(map(tuple,stops))]
D=list(reg);db=json.load(open('base.json'));a=json.load(open('sources/data.json'));pilot=json.load(open('pilot.json'));contract=json.load(open('sources/contractors.json'))
def pt(x,y):return [round((x-23)*100000),round((y-42)*100000)]
def xy(x,y):return Point(23+x/1e5,42+y/1e5)
def add(g):
 i=len(db['lines']);db['lines'].append([sum([pt(*p) for p in g.coords],[])]);return i
def norm(x):
 x=x.lower().replace('бот. шосе','ботевградско шосе').replace('ицках','ицхак').replace('фесчиев','фесчиев').replace('денчо фесчиев','денчо фесчиев').replace("йоана","йоанна").replace('царица','цар').replace("трети март","3 март").replace("софийски околовръстен път","околовръстен път").replace('околовръстния','околовръстен').replace('св. св.','св.').replace("свети","св").replace('света ','св ').replace('святите ','св ')
 x=re.sub(r'(\d+)\s*\-?\s*(ва|ра|та|ма|ми|ви|ри|ти|ли|ши|и|я|а)\b',r'\1',x)
 x=re.sub(r'\b(ул|улица|бул|булевард|площад|пл|генерал|ген|проф|професор|полк|подп|полковник|кап|капитан|арх|архитект|инж|инженер|акад|академик|д-р|доктор|княз|кн|цар|патр|патриарх|митр|митрополит|доц|лейт|братя|бр|магистрала|автомагистрала|ам|христофф)\b',' ',x)
 return ' '.join(re.findall('[а-я0-9a-z]+',x))
names=[c.defaultdict(list)for d in D];alias=[{}for d in D]
for j,(i,n,alts) in enumerate(roads):
 k=norm(n)
 if k:names[i][k].append(j)
 for alt in alts:
  if k and norm(alt):alias[i][norm(alt)]=k
villages=[(n.lower(),Point(x,y))for k,n,x,y in pl if k in ['village','town','suburb','quarter']]
def village(i,x):
 return next(((n,p)for n,p in villages if re.search(r'\b'+re.escape(n)+r'\b',x) and reg[D[i]].distance(p)<.008),None)
def heads(x):
 x=x.lower().replace('бот. шосе','ботевградско шосе').replace('ицках','ицхак').replace('фесчиев','фесчиев').replace('денчо фесчиев','денчо фесчиев').replace('–','-').replace('—','-').strip()
 x=re.sub(r'^(?:с|кв|жк|гр)\.\s*[а-я]+\s*[,;-]\s*','',x)
 x=re.sub(r'\bс\.\s*(?!(?:раковски|стамболов|славейков)\b)[а-я]{3,}\s*$','',x)
 x=re.split(r'(?:\s+м/у|\s+и\s+(?:ул|бул)\b|\s+в ж|\bот\b|\bдо\b|\bмежду\b|\bпосока\b|\bпред\b|\bслед\b|\bпрез\b|\bпри\b|\bпо марш|\bбл\.|\bлокално\b|\bж\.?\s*к\.|\bкв\.|[(/;,]|\s+-|- |\s+№|\bсрещу\b|\bпо ул\.|\bкръстовище\b)',x)[0]
 y=re.split(r'\b(?:ул(?:ица)?|бул(?:евард)?|пл(?:ощад)?)\s*\.',x)
 return [norm(t)for t in ([y[1]] if len(y)>1 else [x])]
@functools.lru_cache(None)
def find(i,k):
 if not k:return '',0
 n=names[i]
 if k in n:return k,1
 if k in alias[i]:return alias[i][k],2
 w=k.split()
 if len(w)>=2 and len(w[-1])>=3:
  poss=[z for z in n if z.split()[-1]==w[-1] and len(z.split())==len(w) and all(t.startswith(v) or v.startswith(t) for v,t in zip(w,z.split()))]
  if len(poss)==1:return poss[0],2
  poss=[z for z in n if len(z.split())>=2 and k.startswith(z+' ') and len(z)>=7]
  if poss:return max(poss,key=len),2
 if len(k)>=6 and not re.search(r'\d',k):
  top=process.extract(k,n.keys(),scorer=fuzz.ratio,limit=2,score_cutoff=85)
  if top and top[0][1]>=89 and (len(top)==1 or top[0][1]-top[1][1]>3):return top[0][0],2
 return '',0
def choose(i,k,v):
 ids=names[i][k]
 if not ids:return []
 if v:
  p=v[1];m=min(geo[j].distance(p) for j in ids)
  if m>.05:return []
  ids=[j for j in ids if geo[j].distance(p)<m+.022]
 if len(ids)>1:
  u=s.union_all([geo[j].buffer(.0013) for j in ids])
  if u.geom_type=='MultiPolygon' and max(t.distance(z) for t in u.geoms for z in u.geoms)>.015 and not v and (len(k)<4 or D[i] in ('Панчарево','Витоша','Нови Искър','Кремиковци','Банкя')):return []
 return ids
sp=[xy(x,y) for _,_,x,y in stops];stree=s.STRtree(sp)
codes=c.defaultdict(list)
for j,r in enumerate(stops):codes[r[0]].append(j)
def nearby(ids):
 return sorted(set(int(j) for h in ids for j in stree.query(geo[h],predicate='dwithin',distance=.00057)))
def clip(i,text,ids):
 pair=re.search(r'\bот\s+(.+?)\s+до\s+(.+)',text)
 if not pair:return []
 targets=[]
 for part in pair.groups():
  key,_=find(i,heads(part)[0]);lst=names[i].get(key,[])
  if not lst or set(lst)&set(ids):return []
  targets.append(s.union_all([geo[j]for j in lst]))
 result=[]
 for j in ids:
  g=geo[j]
  if all(g.distance(t)<.0006 for t in targets):
   lo,hi=sorted(g.project(nearest_points(g,t)[0])for t in targets)
   if hi-lo>.00015:result.append(add(substring(g,lo,hi)))
 return result
blocks=c.defaultdict(list);btree=s.STRtree([g.buffer(.0001)for g in reg.values()])
for num,street,sub,x,y in ad:
 if street or not re.match(r'^бл',num.lower()):continue
 for i in btree.query(Point(x,y),predicate='intersects'):blocks[i,norm(num).split()[-1]].append([x,y])
# Extra anchors from address, settlement, square and stop names.
addrIndex=c.defaultdict(list)
for num,street,sub,x,y in ad:
 if street:addrIndex[norm(street),norm(num)].append(Point(x,y))
pois=[(norm(n),n,Point(x,y))for k,n,x,y in pl if k=='square']
ds=[sorted(map(int,stree.query(g.buffer(.0008),predicate='intersects')))for g in reg.values()]
sn=[norm(r[1]) for r in stops]
def addPoint(p):
 return add(LineString([p,p]))
def improve(i,text,name,addr,ids,key,v,mode,desc,stop):
 if stop and ids:
  ns=nearby(ids)
  number=re.search(r'№\s*(\d+[а-я]?)',addr.lower())
  if number and not re.search(r'(?:авт|тм|тр|сп|автобус)\.?\s*№',addr.lower()):
   pp=[p for p in addrIndex[key,number[1]] if any(geo[j].distance(p)<.001 for j in ids)]
   if len(pp)==1:
    close=[j for j in ns if sp[j].distance(pp[0])<.001]
    if len(close)==1:
     j=close[0];return [],[j],5,stops[j][0]+' '+stops[j][1],[]
    if close:return [addPoint(pp[0])],[],7,name+' № '+number[1],close
 if not mode and (stop or re.search(r'метростанция|\bмс\b',text)):
  t=norm(text)
  v1=[j for j in ds[i] if len(sn[j])>5 and re.search(r'\b'+re.escape(sn[j])+r'\b',t)]
  if re.search(r'метростанция|\bмс\b',text):
   v1=[j for j in ds[i] if len(sn[j])>3 and re.search(r'(?:метростанция|мс)\s+'+re.escape(sn[j])+r'\b',t) and len(stops[j][0])<4]
  if v1 and len(v1)<5 and all(sp[j].distance(sp[v1[0]])<.004 for j in v1):
   return [],v1,9,stops[v1[0]][1],[]
 if not mode and re.search(r'\bпл\.|площад',text):
  for m,n,p in pois:
   if len(m)>4 and m in norm(text) and reg[D[i]].distance(p)<.0015:return [addPoint(p)],[],7,n,[]
 if not mode:
  k=heads(name)[0];ns=names[i]
  if len(k)>=5 and not re.search(r'\d',k):
   suffix=[w for w in ns if w.endswith(' '+k) or (len(k.split())>1 and w.split()[-1]==k.split()[-1] and w.split()[0].startswith(k.split()[0]) and len(k.split()[-1])>=5)]
   if len(suffix)==1:
    found=choose(i,suffix[0],v)
    if found:return found,[],2,roads[found[0]][1],nearby(found) if stop else []
  if k and k in ns and not v and len(ns[k])>1:
   found=ns[k]
   return found,[],10,roads[found[0]][1],nearby(found) if stop else []
 if not mode and v and re.search(r'\b(?:с|гр|кв)\.\s*'+re.escape(v[0])+r'\b',text) and reg[D[i]].distance(v[1])<.001:
  return [addPoint(v[1])],[],11,v[0].title(),[]
 return None

# Extra landmarks are shown explicitly as references, never as surveyed points.
hubs={}
for t,n,x,y in pl:
 if t not in ('quarter','neighbourhood','suburb','town','village'):continue
 k=re.sub(r'^(ж\.к\.|кв\.|в\.з\.)\s*','',n.lower())
 for i in btree.query(Point(x,y),predicate='intersects'):hubs.setdefault(i,[]).append((norm(k),n,Point(x,y)))
def anchor(i,text,name,addr,stop):
 replacements={'ьт':'ът','врьх':'връх','цьрк':'църк','гьл':'гъл','дьб':'дъб','брьш':'бръш','льв':'лъв','сьр':'сър','йосиф в. гурко':'гурко','едуард и. тотлебен':'тотлебен','алабин и. вл.':'алабин','пешеходна част':' ',' войняговци':' войнеговци','световрачане':'световрачене','богоров':'богров','беловодски пьт':'беловодски път'}
 t=text
 for u,w in replacements.items():t=t.replace(u,w)
 ns=names[i]
 if t!=text:
  k,_=find(i,heads(t)[0]);lst=ns.get(k,[])
  if lst:return lst,[],2,roads[lst[0]][1],[]
 for val in sorted(ns,key=len,reverse=True):
  if len(val)<5 or len(val.split())==1 and len(val)<7:continue
  if re.search(r'\b'+re.escape(val)+r'\b',norm(t)) and re.search(r'\b(?:ул|бул|пл)\.?\s',t):
   lst=ns[val]
   if lst:return lst,[],8,roads[lst[0]][1],[]
 h=sorted(hubs.get(i,[]),key=lambda p:-len(p[0]))
 for k,n,p in h:
  if len(k)<4 or not re.search(r'\b'+re.escape(k)+r'\b',norm(t)):continue
  if not re.search(r'ж\.?\s*к|кв\.|с\.|в\.з\.',t):continue
  blocksHere=[]
  for m in re.findall(r'\bбл(?:ок)?\.?\s*(\d+[а-я]?)',t):
   opts=sorted([Point(a) for a in blocks[i,m]],key=p.distance)
   if opts and opts[0].distance(p)<.016 and (len(opts)==1 or p.distance(opts[0])+.003<p.distance(opts[1])):blocksHere.append((opts[0],m))
  if blocksHere:return [addPoint(blocksHere[0][0])],[],7,n+' · бл. '+blocksHere[0][1],[]
  return [addPoint(p)],[],11,n,[]
 if 'брюксел' in t and D[i]=='Средец':
  return [j for j,(_,n,_) in enumerate(roads) if n=='бул. Брюксел'],[],8,'бул. Брюксел · извън района на плана',[]
 return None

out=[];issues=open('miss','w');rough=open('rough','w')
for ix,r in enumerate(a):
 i=D.index(r['district']);k=r['kind'];cat=r['category'];name=r['name'];addr=r['address'];text=(name+' '+addr).lower().strip();stop=cat=='Спирки МГТ'
 typ=0 if k=='streets' else 1 if stop else 2 if cat=='Тротоари' else 3 if k=='dangerous' else 4
 key,how=find(i,heads(name)[0]);v=None
 if D[i] in ('Панчарево','Нови Искър','Банкя','Витоша','Кремиковци','Връбница') and re.search(r'\b(?:с|кв|гр)\.',text):v=village(i,text)
 ids=choose(i,key,v) if key else []
 desc=roads[ids[0]][1] if ids else ''
 points=[];near=[];mode=how if ids else 0
 if r['id'] in pilot['osm']:
  old=pilot['osm'][r['id']];ids=[add(LineString([(x,y) for y,x in old['line']]))];mode=3;desc=old['label']
 elif stop:
  code=re.findall(r'(?<!\d)\d{4}(?!\d)',text)
  if r['id'] in pilot['stops']:code=[pilot['stops'][r['id']]['code']]
  points=[j for c1 in code for j in codes[c1] if reg[D[i]].distance(sp[j])<.003 and (not ids or min(geo[h].distance(sp[j])for h in ids)<.004)]
  if r['id'] in pilot['stops'] and not points:
   points=[j for j in codes[code[0]] if sp[j].distance(Point(*reversed(pilot['stops'][r['id']]['point'])))<.001]
  if points:mode=4;ids=[];desc=' / '.join(stops[j][0]+' '+stops[j][1] for j in points)
  elif ids:
   near=nearby(ids)
   similar=[j for j in near if len(m:=norm(stops[j][1]))>4 and m in norm(addr)]
   if len(similar)==1 and (len(norm(stops[similar[0]][1]))>5):points=similar;mode=5;desc=stops[points[0]][0]+' '+stops[points[0]][1];ids=[];near=[]
 elif ids:
  clipped=clip(i,text,ids)
  if clipped:ids=clipped;mode=6
 if not(mode):
  matches=re.findall(r'\bбл(?:ок)?\.?\s*(\d+[а-я]?)',text)
  for m in matches:
   p=blocks[i,m]
   if p and max([math.dist(q,p[0]) for q in p])<.001:
    ids=[add(LineString([p[0],p[0]]))];mode=7;desc='бл. '+m;break
 if not mode:
  refs=re.split(r'\b(?:ул(?:ица)?|бул(?:евард)?|пл(?:ощад)?)\s*\.',text)[1:]
  for part in refs:
   k2,h2=find(i,heads(part)[0])
   if not k2 or (k2.isdigit() and len(k2)<2):continue
   ids=choose(i,k2,v)
   if ids:mode=8;desc=roads[ids[0]][1];break
 if mode==0 or (stop and mode in [1,2,8]):
  extra=improve(i,text,name,addr,ids,key,v,mode,desc,stop)
  if extra:ids,points,mode,desc,near=extra
 if not mode:
  extra=anchor(i,text,name,addr,stop)
  if extra:ids,points,mode,desc,near=extra
 if not mode:print(ix,D[i],text,file=issues)
 if mode in [2,8]:print(ix,D[i],text,' => ',desc,file=rough)
 out.append([i,typ,r['plan_number'],r['row'],cat,name,addr,r['measures'],ids,points,mode,desc,near])
print(c.Counter(r[10]for r in out))
print(c.Counter((r[1],r[10])for r in out))
print('GTFS',len(set(j for r in out for j in r[9]+r[12])))
db.update(stops=stops,records=out,companies=contract,meta=[[next(r['source_file'][:-1] for r in a if r['district']==d),*[next(r['sheet']for r in a if r['district']==d and r['kind']==k)for k in ('streets','objects','dangerous')]]for d in D])
json.dump(db,open('build/map.json','w'),ensure_ascii=False,separators=(',',':'))
