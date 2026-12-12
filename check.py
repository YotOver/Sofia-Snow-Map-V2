import xlrd,glob,json,collections,re
a=json.load(open('sources/data.json'))
ids={(x['source_file'][:-1],x['sheet'],x['row']):x for x in a}
missing=[];diff=[];mism=[];check=0
for f in sorted(glob.glob('old/*.xls')):
 w=xlrd.open_workbook(f)
 for j,s in enumerate(w.sheets()):
  if j==1 and ('Lyu'in f or 'Sred'in f):print(s.row_values(5),s.row_values(7))
  for i in range(9,s.nrows):
   v=s.row_values(i)
   key=(f.split('/')[1],s.name,i+1)
   if key not in ids:
    if (str(v[0]).strip() and re.search(r'\d',str(v[0]))) or (not v[0] and v[1] and 'всичко' not in str(v[1]).lower() and 'общо' not in str(v[1]).lower()):missing.append((key,v[:3]))
    continue
   check+=1
   r=ids[key]
   if str(v[0]).strip()!=r['plan_number']:mism.append((key,v[0],r['plan_number']))
   for y,z in zip(v,r['raw_values']):
    if isinstance(y,float) and isinstance(z,(int,float)) and abs(y-z)>0.00001:diff.append((key,y,z))
print(check,len(missing),missing[:8],len(mism),mism[:3],len(diff),diff[:3])
print(collections.Counter((r['kind'],r['category'])for r in a))
