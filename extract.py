import osmium as o,json,pickle
from shapely.geometry import LineString,Polygon
from shapely.ops import polygonize,unary_union
src='bg.osm.pbf'
regs={};bounds={};ways=[];parks=[];places=[];addresses=[]
for r in o.FileProcessor(src,o.osm.RELATION).with_filter(o.filter.IdFilter(list(range(3759425,3759449)))):
 regs[r.tags['name'][6:]]=[m.ref for m in r.members if m.type=='w' and m.role!='inner']
ids=set(sum(regs.values(),[]))
for w in o.FileProcessor(src).with_locations().with_filter(o.filter.EntityFilter(o.osm.WAY)).with_filter(o.filter.KeyFilter('highway','name','leisure','natural','landuse','waterway','addr:housenumber','boundary','place')):
 if not w.nodes:continue
 p=w.nodes[0].location
 if not (22.93<p.lon<23.87 and 42.33<p.lat<42.95) and w.id not in ids:continue
 t=w.tags
 if w.id in ids:bounds[w.id]=[(n.lon,n.lat)for n in w.nodes]
 h=t.get('highway','')
 name=t.get('name:bg') or t.get('name','')
 num=t.get('addr:housenumber','')
 if num:addresses.append([num,t.get('addr:street',''),t.get('addr:suburb',''),p.lon,p.lat])
 if h or t.get('place')=='square':
  if len(w.nodes)>1 and (name or h not in ('path','steps','footway','track','service','cycleway')):
   ways.append([w.id,h,name,[t.get(k) for k in ('name','alt_name','old_name','short_name','official_name') if t.get(k) and t.get(k)!=name],[(n.lon,n.lat)for n in w.nodes]])
 elif (t.get('leisure') in ['park','garden','golf_course'] or t.get('natural') in ['water','wood'] or t.get('landuse') in ['forest','residential','industrial','cemetery','recreation_ground'] or t.get('waterway') in ['river','canal']) and len(w.nodes)>2:
  parks.append([t.get('natural') or t.get('landuse') or t.get('waterway') or 'park',[(n.lon,n.lat) for n in w.nodes]])
for w in o.FileProcessor(src).with_locations().with_filter(o.filter.EntityFilter(o.osm.WAY)).with_filter(o.filter.IdFilter(list(ids))):bounds[w.id]=[(n.lon,n.lat)for n in w.nodes]
print(len(bounds),len(ids),len(ways),len(parks),flush=True)
reg={d:unary_union(list(polygonize([bounds[i]for i in l]))) for d,l in regs.items()}
print([(k,round(v.area,4)) for k,v in reg.items()],flush=True)
for p in o.FileProcessor(src,o.osm.NODE).with_filter(o.filter.KeyFilter('place','addr:housenumber')):
 if not(22.93<p.lon<23.87 and 42.33<p.lat<42.95):continue
 t=p.tags
 if t.get('place') and t.get('name'):places.append([t['place'],t['name'],p.lon,p.lat])
 if t.get('addr:housenumber'):addresses.append([t.get('addr:housenumber'),t.get('addr:street',''),t.get('addr:suburb',''),p.lon,p.lat])
pickle.dump((reg,ways,parks,places,addresses),open('geo.pkl','wb'))
