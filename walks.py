import osmium as o,json,pickle,math,shapely as s,collections
from shapely.geometry import LineString,Point
from shapely.ops import substring
b=json.load(open("build/map.json"))
def xy(p):return [(p[h]*.82,p[h+1]*1.111)for h in range(0,len(p),2)]
def flat(l):return sum([[round(x/.82),round(y/1.111)]for x,y in l.coords],[])
want=set(j for r in b['records']if r[1]==2 and r[10]in(1,2,6) for j in r[8])
geoms=[LineString(xy(p[0]))for p in b['lines']]
tree=s.STRtree(geoms)
cand=collections.defaultdict(list);count=0
for w in o.FileProcessor("bg.osm.pbf").with_locations().with_filter(o.filter.EntityFilter(o.osm.WAY)).with_filter(o.filter.TagFilter(('footway','sidewalk'))):
 p=w.nodes[0].location
 if not(22.94<p.lon<23.85 and 42.38<p.lat<42.95):continue
 g=LineString([((n.lon-23)*82000,(n.lat-42)*111100)for n in w.nodes])
 if g.length<5:continue
 count+=1
 for j in tree.query(g,predicate='dwithin',distance=19):
  if j not in want:continue
  r=geoms[j]
  if g.length>r.length*1.35:continue
  a=Point(g.coords[0]);z=Point(g.coords[-1])
  if max(a.distance(r),z.distance(r))>22 or abs(r.project(a)-r.project(z))<.76*g.length:continue
  if g.interpolate(.5,normalized=True).distance(r)>18:continue
  cand[int(j)].append(flat(g.simplify(1)))
walks={j:ll for j,ll in cand.items()if sum(LineString(xy(p)).length for p in ll)>min(30,geoms[j].length*.2)}
print(count,len(walks),sum(len(h)for h in walks.values()),sum(1 for r in b['records']if r[1]==2 and r[10]in (1,2,6) and any(j in walks for j in r[8])))
json.dump(walks,open('build/walks.json','w'),separators=(',',':'))
