import osmium as o,json,math,collections
from shapely.geometry import Polygon,Point,LineString
from shapely.ops import unary_union
import shapely,pickle
reg=pickle.load(open("geo.pkl","rb"))[0];area=unary_union(list(reg.values())).buffer(.002);shapely.prepare(area)
rows=collections.defaultdict(list)
for w in o.FileProcessor("bg.osm.pbf").with_locations().with_filter(o.filter.EntityFilter(o.osm.WAY)).with_filter(o.filter.KeyFilter("building","highway")):
 if len(w.nodes)<2:continue
 p=w.nodes[0].location
 if not(22.94<p.lon<23.85 and 42.38<p.lat<42.95):continue
 t=w.tags;h=t.get("highway","")
 k=0 if "building" in t else 1 if h=='service' else 2 if h in ['footway','path','steps','cycleway'] else -1
 if k<0 or not area.contains(Point(p.lon,p.lat)):continue
 l=LineString([(n.lon,n.lat)for n in w.nodes])
 if k==0 and (not l.is_closed or l.length<.00028):continue
 arr=[];x0=y0=0
 for x,y in l.simplify(.000015).coords:
  a=round((x-23)*100000);b=round((y-42)*100000)
  if (a,b)!=(x0,y0):arr.extend([a-x0,b-y0]);x0,y0=a,b
 if len(arr)<4:continue
 rows[(arr[0]//1000,arr[1]//1000)].append([k,t.get("addr:housenumber","").replace('бл. ',''),arr])
json.dump([[x,y,items]for (x,y),items in rows.items()],open("fine.json","w"),separators=(',',':'),ensure_ascii=False)
print(sum(len(x)for x in rows.values()))
