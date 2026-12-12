import pickle,shapely as s,collections as c,math,re,json,zipfile,io,csv
from shapely.geometry import LineString,Polygon,Point,box
from shapely.ops import linemerge,unary_union
reg,w,pa,pl,ad=pickle.load(open("geo.pkl","rb"))
reg['Триадица-център']=reg.pop('Триадица')
reg=dict(sorted(reg.items()))
D=list(reg)
def pt(x,y):return [round((x-23)*100000),round((y-42)*100000)]
def line(g):
 ps=[]
 for x,y in g.coords:
  a=pt(x,y)
  if not ps or ps[-2:]!=a:ps+=a
 return ps
def parts(g):
 if g.is_empty:return []
 if g.geom_type in ['LineString','LinearRing']:return [g]
 if g.geom_type=='Polygon':return [g.exterior]
 return sum([parts(v)for v in getattr(g,'geoms',[])],[])
def paths(g,e=.000013):return [a for p in parts(g) if len(a:=line(p.simplify(e)))>=4]
district=[paths(g,.000025) for g in reg.values()]
buf=[g.buffer(.00033) for g in reg.values()]
tree=s.STRtree(buf)
land=[];labels=[];bg=c.defaultdict(list);rd=c.defaultdict(list);alias=c.defaultdict(set)
area=unary_union(list(reg.values())).buffer(.018)
s.prepare(area)
for typ,p in pa:
 g=LineString(p)
 if not area.intersects(g) or (g.length<.004 and typ!='water'):continue
 k=2 if typ in ['river','canal'] else 1 if typ=='water' else 3 if typ in ['residential','industrial'] else 0
 if k!=2 and not g.is_closed:continue
 land.append([k,line(g.simplify(.00006))])
for k,n,x,y in pl:
 if k in ['quarter','town','suburb','neighbourhood','village','city'] and area.contains(Point(x,y)):
  labels.append([k,n,*pt(x,y)])
for wid,h,name,alts,p in w:
 if h in ['planned','construction','proposed','corridor']:continue
 g=LineString(p)
 if not area.intersects(g):continue
 rank=3 if h in ['trunk','motorway','primary'] else 2 if h in ['secondary','tertiary'] else 1 if h in ['unclassified','residential','living_street','pedestrian'] or h.endswith('link') else 0
 bg[rank,name].append(g)
 if name:
  for i in tree.query(g,predicate='intersects'):
   if D[i]=='Триадица-център' and g.bounds[3]<42.680:continue
   for v in parts(g.intersection(buf[i])):
    if v.length>.000025:rd[int(i),name].append(v)
   for a in alts:alias[int(i),name].update(a.split(';'))
base=[]
for (rank,n),lines in bg.items():
 if not rank and not n:continue
 paths1=paths(linemerge(lines),.000025)
 for l in paths1:base.append([rank,n,l])
base.sort(key=lambda g:g[0])
roads=[];geo=[];names=[]
for (i,n),ls in rd.items():
 if not ls:continue
 for g in parts(linemerge(ls)):
  if g.length<.00005:continue
  roads.append([i,n,list(alias[i,n])]);geo.append(g);names.append(paths(g))
stops=[]
for r in csv.DictReader(io.TextIOWrapper(zipfile.ZipFile('gtfs.zip').open('stops.txt'),encoding='utf-8-sig')):
 if r['location_type'] not in ['0','']:continue
 x,y=float(r['stop_lon']),float(r['stop_lat'])
 stops.append([r['stop_code'],r['stop_name'],*pt(x,y)])
print(len(roads),len(base),len(land),len(labels),len(stops))
pickle.dump((reg,roads,geo,pl,ad,stops),open('net.pkl','wb'))
json.dump(dict(D=D,poly=district,land=land,labels=labels,base=base,lines=names,stops=stops),open('base.json','w'),ensure_ascii=False,separators=(',',':'))
