const $=id=>document.getElementById(id),{D,poly,labels,base,land,lines,stops,companies,meta}=db,R=db.records;
const ico={snow:'M12 1v22M2.5 6.5l19 11M2.5 17.5l19-11M9 3l3 3 3-3M9 21l3-3 3 3M3 10l4-1-1-4M18 19l-1-4 4-1M3 14l4 1-1 4M18 5l-1 4 4 1',info:'M12 8h.01M12 11v5M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0',search:'M20 20l-5-5M17 10a7 7 0 1 1-14 0 7 7 0 0 1 14 0',tune:'M3 7h3m5 0h10M3 17h10m5 0h3M6 4h5v6H6zM13 14h5v6h-5z',x:'M6 6l12 12M6 18 18 6',map:'M3 5l6-3 6 3 6-3v17l-6 3-6-3-6 3zM9 2v17M15 5v17',globe:'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0M2 12h20M12 2q-9 10 0 20 9-10 0-20',layers:'M2 7l10-5 10 5-10 5zM2 12l10 5 10-5M2 17l10 5 10-5',home:'M3 10l9-8 9 8v11h-7v-7h-4v7H3z',loc:'M12 1v4m0 14v4M1 12h4m14 0h4M20 12a8 8 0 1 1-16 0 8 8 0 1 1 16 0M14 12a2 2 0 1 1-4 0 2 2 0 1 1 4 0',plus:'M4 12h16M12 4v16',minus:'M4 12h16',next:'M9 6l6 6-6 6',back:'M16 5l-7 7 7 7',list:'M8 6h13M8 12h13M8 18h13M3 6h.1M3 12h.1M3 18h.1',road:'M7 3 3 21M17 3l4 18M12 4v3m0 4v3m0 4v3',bus:'M5 18V6q0-3 7-3t7 3v12H5zM5 13h14M5 7h14M8 15.5h.1m7.9 0h.1M7 18v3m10-3v3',walk:'M3 20 8 4h8l5 16zM6 11h12M5 16h14M12 4v7m-2 5v4m4-4v4',alert:'M12 3 1.5 21h21zM12 10v4m0 3h.1',pin:'M12 22S4 14 4 10a8 8 0 1 1 16 0c0 4-8 12-8 12zM15 10a3 3 0 1 1-6 0 3 3 0 1 1 6 0',expand:'M6 15l6-6 6 6',down:'M6 9l6 6 6-6'};
const icon=k=>'<svg width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round" viewBox="0 0 24 24" aria-hidden="true"><path d="'+ico[k]+'"/></svg>';
document.querySelectorAll('[data-icon]').forEach(x=>{x.innerHTML=icon(x.dataset.icon);x.title=x.ariaLabel||''});
const mobile=matchMedia('(max-width:760px),(pointer:coarse) and (max-height:520px)'),side=$('side'),q=$('q'),district=$('district'),type=$('type'),scroll=$('scroll'),detail=$('detail');
const fmt=x=>Number(x).toLocaleString('bg-BG',{maximumFractionDigits:5}).replace(/^(\d)(\d{3})$/,'$1 $2'),esc=x=>String(x??'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;'),norm=x=>String(x).toLowerCase().replace(/йоанна/g,'йоана').replace(/[^а-яa-z0-9]+/g,' ').trim();
const kinds=['Улици и булеварди','Спирки','Тротоари','Опасни участъци','Други обекти'],short=['Улици','Спирки','Тротоари','Опасни участъци','Други'],icons=['road','bus','walk','alert','pin'],colors=['#2367d8','#813bc4','#008471','#d9541f','#44617a'];
const modes=['Само район','По име на улица','Вероятно име','Пилотен участък','По код на ЦГМ','Възможна спирка','Между пресечки','По ориентир','Съседна улица','По име на спирка','Едноименни улици','Населено място'];
const notes=['В плана липсват координати и няма надеждно съвпадение. Показан е районът.','Линията показва улицата в района. Точните граници и страната на тротоара се определят от описанието.','Името е съпоставено по съкращение, сходство или старо име. Провери описанието.','Геометрия от пилотната версия. Може да обхваща част от обекта.','Позиция от GTFS на ЦГМ по кода в плана.','Вероятно съвпадение по име или адрес и близост до улицата. Провери посоката.','Приблизителен участък между две пресечки. Линията следва улицата, без да определя страна или платно.','Точката показва адрес, блок или площад от описанието. Местоположението на обекта е приблизително.','Показана е улица от описанието като ориентир. Самият обект не е локализиран.','Ориентир от ЦГМ по име. Възможни са няколко посоки.','Има няколко възможни отсечки в района. Всички са показани за ориентация.','Точката обозначава населеното място или квартала. Обектът няма установени координати.'];
D.forEach((d,i)=>district.add(new Option(d,i)));kinds.forEach((k,i)=>type.add(new Option(k,i)));type.add(new Option('Само район','missing'));
let interactive=initial===2,selection=null,list=[],group=null,shown=60,plan=true,muted=false,photo=false,showBound=true,showNames=true,toastID,searchID,personal=null;
const counts=D.map(()=>0),all=R.map((r,i)=>i),keywords=R.map((r,i)=>norm([D[r[0]],r[2],r[4],r[5],r[6],r[11],kinds[r[1]],companies[D[r[0]]].company,'зона '+companies[D[r[0]]].zone].join(' ')));
function toast(msg){$('toast').hidden=false;$('toast').textContent=msg;clearTimeout(toastID);toastID=setTimeout(()=>$('toast').hidden=true,3600)}
const map=L.map('map',{minZoom:10,maxZoom:19,zoomControl:false,attributionControl:false,zoomAnimation:false,fadeAnimation:false,maxBounds:[[42.26,22.79],[43.06,23.98]],maxBoundsViscosity:.85,preferCanvas:true});
const home=()=>map.setView([42.696,23.319],mobile.matches?11:12,{animate:false});
home();
const P=p=>[42+p[1]/1e5,23+p[0]/1e5],stopLL=j=>P(stops[j].slice(2)),z=()=>map.getZoom(),focus=(p,k)=>map.setView(p,k,{animate:false});
const centers=[[23.145,42.71],[23.269,42.634],[23.268,42.752],[23.304,42.698],[23.353,42.664],[23.284,42.713],[23.407,42.666],[23.279,42.691],[23.286,42.674],[23.482,42.768],[23.323,42.663],[23.249,42.719],[23.379,42.647],[23.299,42.739],[23.357,42.814],[23.342,42.698],[23.254,42.68],[23.414,42.592],[23.36,42.715],[23.324,42.721],[23.383,42.69],[23.331,42.688],[23.351,42.65],[23.316,42.691]].map(([x,y])=>[y,x]);
const bbs=p=>{let a=1e9,b=1e9,c=-1e9,d=-1e9;for(let j=0;j<p.length;j+=2){a=Math.min(a,p[j]);b=Math.min(b,p[j+1]);c=Math.max(c,p[j]);d=Math.max(d,p[j+1])}return [a,b,c,d]};
const bbox=new WeakMap();for(const p of [...lines.flat(),...poly.flat(),...base.map(g=>g[2]),...land.map(g=>g[1])])bbox.set(p,bbs(p));
let raster=null,lastKey='',failed=false;
function tiles(){
 const key=!photo?'map':z()<=13?'s2':'ortho';
 if(key===lastKey)return;
 lastKey=key;if(raster)map.removeLayer(raster);raster=null;
 const credits='<a target="_blank" rel="noopener" href="https://www.openstreetmap.org/copyright/bg">© OpenStreetMap</a> · <a target="_blank" href="https://www.sofiatraffic.bg/bg/info-center/danni">ЦГМ</a>';
 $('credit').innerHTML=credits;
 if(!photo)return;
 const s=key==='s2';let bad=0,ok=0;
 $('credit').innerHTML=(s?'<a target="_blank" href="https://maps.eox.at/">EOX Maps</a> · <a target="_blank" href="https://cloudless.eox.at/">EOxCloudless</a> by EOX IT Services GmbH (Contains modified Copernicus Sentinel data 2025)':'<a target="_blank" href="https://bg-imagery.openstreetmap.org/">Ортофото © МЗХ / OSMF</a> · различни години')+' · '+credits;
 const url=s?'https://tiles.maps.eox.at/wmts/1.0.0/s2cloudless-2025_3857/default/g/{z}/{y}/{x}.jpg':'https://bg-imagery.openstreetmap.org/layer/maf-orthophoto-latest/{z}/{x}/{y}.png';
 const layer=L.tileLayer(url,{maxZoom:19,maxNativeZoom:s?14:19,keepBuffer:1,updateWhenIdle:true,noWrap:true,className:'photo',bounds:[[42.29,22.87],[43,23.93]]});raster=layer;
 function fallback(){if(raster!==layer||ok>0)return;setPhoto(false);toast('Снимките не се заредиха. Вградената карта остава достъпна.')}
 layer.on('tileload',()=>ok++).on('tileerror',()=>bad++).on('load',()=>{if(bad&&!ok)setTimeout(fallback,0);else if(bad&&raster===layer)toast('Някои снимки липсват. Отдолу остава вградената карта.')}).addTo(map);
 setTimeout(fallback,17000)
}
function setPhoto(on){photo=on;$('sat').classList.toggle('on',on);$('street').classList.toggle('on',!on);tiles();paint()}
$('sat').onclick=()=>setPhoto(true);$('street').onclick=()=>setPhoto(false);
const cv=(n,l)=>{let p=map.createPane(n);p.style.zIndex=l;p.style.pointerEvents='none';return L.DomUtil.create('canvas','',p)};
const bg=cv('local',175),fg=cv('objects',420);
let hits=[],dots=[],bubs=[],redraw,rel=[],transit=[],visibleDistrict=[];
function indexMap(){
 rel=Array(lines.length);transit=Array(stops.length);counts.fill(0);
 for(const i of list){let r=R[i];counts[r[0]]++;for(let j of [...r[8],...r[13]])(rel[j]??=[]).push(i);for(let j of [...r[9],...r[12]])(transit[j]??=[]).push(i)}
}
function paint(){cancelAnimationFrame(redraw);redraw=requestAnimationFrame(draw)}
function draw(){
 const zoom=z(),size=map.getSize(),pad=55,W=size.x+2*pad,H=size.y+2*pad,origin=map.containerPointToLayerPoint([-pad,-pad]),scale=Math.min(devicePixelRatio||1,2);
 function ctx(c){L.DomUtil.setPosition(c,origin);c.width=W*scale;c.height=H*scale;c.style.width=W+'px';c.style.height=H+'px';let g=c.getContext('2d');g.scale(scale,scale);g.lineCap='round';g.lineJoin='round';return g}
 const b=ctx(bg),f=ctx(fg),ref=map.getPixelOrigin().add(origin),sizePx=256*2**zoom,xx=sizePx/360/1e5,ox=sizePx*(.5+23/360)-ref.x,oy=sizePx*.5-ref.y,cache=new Map();
 function Y(y){let v=cache.get(y);if(v==null){v=oy-sizePx*Math.asinh(Math.tan((42+y/1e5)*Math.PI/180))/(2*Math.PI);cache.set(y,v)}return v}
 const loc=(x,y)=>[ox+xx*x,Y(y)];
 function visible(p){let [x,y,a,h]=bbox.get(p);return ox+xx*x<W&&ox+xx*a>0&&Y(y)>0&&Y(h)<H}
 function path(g,p){g.moveTo(ox+xx*p[0],Y(p[1]));for(let j=2;j<p.length;j+=2)g.lineTo(ox+xx*p[j],Y(p[j+1]))}
 function stroke(g,p,col,w,dash=[]){g.strokeStyle=col;g.lineWidth=w;g.setLineDash(dash);g.beginPath();path(g,p);g.stroke();g.setLineDash([])}
 function circle(g,x,y,r,col,edge,w=2){g.beginPath();g.arc(x,y,r,0,Math.PI*2);g.fillStyle=col;g.fill();if(edge){g.lineWidth=w;g.strokeStyle=edge;g.stroke()}}
 hits=[];dots=[];bubs=[];visibleDistrict=[];
 b.fillStyle='#e7edf1';b.fillRect(0,0,W,H);
 for(let [k,p] of land){if(!visible(p))continue;if(k===2){stroke(b,p,'#8dc6e4',zoom>=14?3:1.6);continue}b.fillStyle=['#bddecb','#9bcde8','','#e0e6ea'][k];b.beginPath();path(b,p);b.fill()}
 if(zoom>=15){
  loadFine();
  const numerals=[];
  for(const [u,v,data] of db.fine){
   if(ox+xx*(u-1)*1000>W||ox+xx*(u+2)*1000<0||Y((v+2)*1000)>H||Y((v-1)*1000)<0)continue;
   for(let [k,n,p] of data){
    let x=0,y=0;b.beginPath();let minX=Infinity,minY=Infinity,maxX=-Infinity,maxY=-Infinity;
    for(let i=0;i<p.length;i+=2){x+=p[i];y+=p[i+1];let a=ox+xx*x,h=Y(y);if(!i)b.moveTo(a,h);else b.lineTo(a,h);minX=Math.min(minX,a);maxX=Math.max(maxX,a);minY=Math.min(minY,h);maxY=Math.max(maxY,h)}
    if(k===0){b.fillStyle='#cdd7de';b.fill();if(zoom>=16){b.lineWidth=.85;b.strokeStyle='#b9c7d2';b.stroke()}
      if(n&&zoom>=16&&maxX-minX>n.length*5&&maxY-minY>9)numerals.push([n,(maxX+minX)/2,(maxY+minY)/2])
    }else{b.strokeStyle=k===1?'#fff':'#fff9';b.lineWidth=k===1?Math.min(11,2**(zoom-14)):1.5;b.stroke()}
   }
  }
  if(showNames){b.fillStyle='#506476';b.font='600 10px Arial';b.textAlign='center';for(let [n,x,y]of numerals)if(zoom>=17||n.length>=3)b.fillText(n,x,y+3)}
 }

 const streets=base.filter(([r,n,p])=>(zoom>=13||r>=(zoom<=11?2:1))&&visible(p));
 for(let edge of [true,false])for(let [r,n,p] of streets){
  if(edge&&r<=1&&zoom<14)continue;
  const w=[.65,1.05,2.1,3.8][r]*Math.min(5.5,2**((zoom-12)*.38));
  stroke(b,p,edge?'#c5d0dc':r===3?'#fff9e9':'#fff',w+(edge?1.6:0))
 }
 bg.style.filter=muted?'grayscale(.85)':'';
 if(raster)raster.setOpacity(muted?.7:1);
 let di=district.value,close=zoom>=14,showPlan=interactive&&plan;
 poly.forEach((set,i)=>{for(let p of set){if(!visible(p))continue;visibleDistrict.push([i,p]);
  if(di===String(i)||selection!=null&&!R[selection][10]&&i===R[selection][0]){f.beginPath();path(f,p);f.fillStyle='#276ce619';f.fill();stroke(f,p,'#125fc6',2.4,[7,4])}
  else if(showBound&&zoom<16)stroke(f,p,photo?'#ffffffb0':'#53749988',1.25,[5,5])
 }});
 const boxes=[],free=(x,y,w,h)=>{if(x<pad+4||x>W-pad-4||y<pad+4||y>H-pad-4||boxes.some(([a,b,c,d])=>Math.abs(x-a)<(w+c)/2+4&&Math.abs(y-b)<(h+d)/2+4))return false;boxes.push([x,y,w,h]);return true};
 function text(t,x,y,size,color,weight=600,tilt=0){f.save();f.translate(x,y);f.rotate(tilt);f.textAlign='center';f.textBaseline='middle';f.font=weight+' '+size+'px Arial';f.lineWidth=3.5;f.strokeStyle=photo?'#152b44c9':'#ffffffdf';f.strokeText(t,0,0);f.fillStyle=photo?'white':color;f.fillText(t,0,0);f.restore()}
 function hub(i){
  if(!counts[i])return;
  let p=map.project(centers[i],zoom).subtract(ref),x=p.x,y=p.y,t=D[i].replace('-център','*'),n=fmt(counts[i]);
  f.font='bold 12px Arial';let tw=f.measureText(t).width,nw=f.measureText(n).width+14,w=tw+nw+27;
  if(x<pad+w/2+4||x>W-pad-w/2-4||y<pad+(mobile.matches?132:22)||y>H-pad-40||x+w/2>W-pad-65&&y<pad+(mobile.matches?320:260))return;
  if(!free(x,y,w,32))return;
  f.save();f.translate(x,y);f.shadowColor='#173b6640';f.shadowBlur=9;f.shadowOffsetY=3;f.fillStyle='white';f.beginPath();f.roundRect(-w/2,-16,w,32,16);f.fill();f.shadowColor='transparent';
  f.fillStyle='#145ddc';f.beginPath();f.roundRect(w/2-nw-5,-11,nw,22,12);f.fill();f.textBaseline='middle';f.fillStyle='#173653';f.fillText(t,-w/2+12,1);f.fillStyle='white';f.fillText(n,w/2-nw+2,1);f.restore();bubs.push([x-pad,y-pad,w,i])
 }
 if(!close&&selection==null&&showPlan){[11,21,12,16,13,18,8,20,10,6,2,5,19,7,9,17,14,0,1,22,15,4,3,23].forEach(hub)}
 const marks=[];
 if(showPlan&&(close||list.length<100||di!=='')){
  f.save();if(selection!=null)f.globalAlpha=.35;
  const segments=[];
  rel.forEach((rows,j)=>{if(!rows)return;let types=new Set(rows.map(i=>R[i][1]));for(const p of lines[j]){
   if(!visible(p))continue;
   if(p.length===4&&p[0]===p[2]&&p[1]===p[3]){if(zoom>=14||list.length<80)marks.push([loc(p[0],p[1]),rows]);continue}
   let arr=[];for(let i=0;i<p.length;i+=2)arr.push(ox+p[i]*xx-pad,Y(p[i+1])-pad);
   hits.push([arr,rows]);segments.push([p,types,rows.every(i=>[8,10].includes(R[i][10]))])
  }});
  const w=zoom>=16?5:zoom>=14?3.5:2;
  for(let [p,types] of segments)stroke(f,p,'#ffffffaa',w+2.4);
  for(let k of [4,1,0,2,3])for(let [p,types,rough] of segments)if(types.has(k)){
   let c=colors[k];if(photo)c=['#4aa3ff','#ce8cff','#11e9b5','#ff8a37','#bcd1ec'][k];
   if(k===1&&types.size>1)continue;
   f.globalAlpha=selection!=null?.25:rough?.5:.84;
   stroke(f,p,c,k===2?w*.85:w,rough?[3,5]:k===2?[6,8]:k===3?[2,9]:k===1?[2,6]:[]);f.globalAlpha=selection!=null?.45:1
  }
  for(const [pos,ids] of marks){let [x,y]=pos;circle(f,x,y,5,'#fff',colors[R[ids[0]][1]]);dots.push([x-pad,y-pad,ids,-1])}
  if(zoom>=15||list.length<100||type.value==='1'||di!==''&&zoom>=14){
   transit.forEach((rows,j)=>{if(!rows)return;let [,n,a,b]=stops[j],[x,y]=loc(a,b);if(x<0||x>W||y<0||y>H)return;
    const precise=rows.some(i=>R[i][10]===4&&R[i][9].includes(j)),r=zoom>=16?7:5;
    circle(f,x,y,r+1,'white','#3f116477',1);circle(f,x,y,r-1,precise?colors[1]:'white',colors[1],1.7);
    if(precise)circle(f,x,y,2,'white');dots.push([x-pad,y-pad,rows,j]);
    if(zoom>=17&&showNames&&free(x,y-17,37,14))text(stops[j][0],x,y-17,11,'#6732a7',700)
   })
  }
 }
 if(showPlan&&(close||list.length<100||di!==''))f.restore();
 if(selection!=null){let r=R[selection],c=colors[r[1]];
  for(let j of [...r[8],...r[13]])for(let p of lines[j]){if(!visible(p))continue;stroke(f,p,'#fff',10);stroke(f,p,c,6,r[1]===2?[12,6]:[]);if(p.length===4&&p[0]===p[2]&&p[1]===p[3])circle(f,...loc(...p),9,c,'white',3)}
  for(let j of r[9]){let [x,y]=loc(...stops[j].slice(2));circle(f,x,y,20,'#802ded44');circle(f,x,y,11,c,'white',3);circle(f,x,y,3,'white')}
 }
 if(showNames){
  for(const [k,n,a,b] of labels){if(zoom<13&&k!=='city'&&k!=='town'&&k!=='village'&&!(k==='suburb'&&!showPlan))continue;
   if(zoom>=14&&k==='city')continue;
   let [x,y]=loc(a,b),t=n.replace(/^(ж.к.|кв.)\s*/,'').toUpperCase(),sz=k==='city'?20:zoom<14?11:13;
   if(free(x,y,t.length*sz*.72,sz+4))text(t,x,y,sz,'#49647a',700)
  }
  if(zoom>=13)for(let j=streets.length-1;j>=0;j--){
   let [r,n,p]=streets[j];if(!n||zoom<15&&r<2)continue;
   let t=n.length*6.4+16,u=0;
   for(let h=2;h<p.length;h+=2){let [a,b]=loc(p[u],p[u+1]),[c,d]=loc(p[h],p[h+1]),dx=c-a,dy=d-b;if(Math.hypot(dx,dy)<t)continue;
    let x=(a+c)/2,y=(b+d)/2-5,angle=Math.atan2(dy,dx);if(Math.abs(angle)>Math.PI/2)angle+=Math.PI;
    if(free(x,y,Math.abs(Math.cos(angle))*t+12,Math.abs(Math.sin(angle))*t+13)){text(n,x,y,r>=2?12:11,'#374f69',600,angle);break}u=h
   }
  }
 }
 updateDock()
}
function pick(p){
 const x=p.x,y=p.y;
 for(let [a,b,w,i] of bubs)if(Math.abs(x-a)<w/2&&Math.abs(y-b)<19)return {d:i,t:D[i]+' · '+counts[i]+' записа'};
 let found=[],tol=mobile.matches?15:9;
 for(const [a,b,rows,j] of dots){let dist=Math.hypot(x-a,y-b);if(dist<tol+3)found.push({rows,j,dist,t:j>=0?stops[j][0]+' · '+stops[j][1]:R[rows[0]][11]})}
 let dot=null;if(found.length){found.sort((a,b)=>a.dist-b.dist);let h=found[0];dot={...h,rows:Array.from(new Set(found.filter(a=>a.dist<=h.dist+3).flatMap(a=>a.rows))).sort((a,b)=>Number(R[b][9].includes(h.j))-Number(R[a][9].includes(h.j)))}}
 found=[];
 for(let [path,rows] of hits){
  let dist=tol;
  for(let n=2;n<path.length;n+=2){
   let a=path[n-2],b=path[n-1],dx=path[n]-a,dy=path[n+1]-b,t=Math.max(0,Math.min(1,((x-a)*dx+(y-b)*dy)/(dx*dx+dy*dy||1)));
   dist=Math.min(dist,Math.hypot(x-a-dx*t,y-b-dy*t))
  }
  if(dist<tol)found.push({rows,dist})
 }
 if(found.length){found.sort((a,b)=>a.dist-b.dist);let rows=[...new Set(found.filter(a=>a.dist<found[0].dist+(mobile.matches?11:7)).flatMap(h=>h.rows))];if(dot)return {...dot,rows:[...new Set([...dot.rows,...rows])]};return {rows,t:R[rows[0]][5]||R[rows[0]][11]}}
 return dot
}
function districtAt(ll){
 const x=(ll.lng-23)*1e5,y=(ll.lat-42)*1e5;
 for(let [d,p]of visibleDistrict){let c=false;for(let i=0,j=p.length-2;i<p.length;j=i,i+=2){
  if((p[i+1]>y)!==(p[j+1]>y)&&x<(p[j]-p[i])*(y-p[i+1])/(p[j+1]-p[i+1])+p[i])c=!c
 }if(c)return d}
}
map.on('click',e=>{
 if(side.classList.contains('filtering')){side.classList.remove('filtering');return}
 if(!interactive||!plan){if(side.classList.contains('open'))closeDetails();return}
 let hit=pick(e.containerPoint);
 if(hit?.d!=null){openDistrict(hit.d);return}
 if(hit?.rows){
  let {rows,t,j}=hit;$('tooltip').hidden=true;
  if(j==null&&rows.length>1){
   rows.sort((a,b)=>{let r=R[a],s=R[b];return ([3,6].includes(s[10])?1:0)-([3,6].includes(r[10])?1:0)});
   let names=[...new Set(rows.map(i=>R[i][11]).filter(n=>n&&n.length<46))];if(names.length===1)t=names[0];else t='Обекти на това място';
  }
  if(rows.length===1&&(j==null||j<0||R[rows[0]][9].includes(j))){group=null;select(rows[0],true);if(mobile.matches)map.panTo(e.latlng,{animate:false});return}
  group={rows,t,j,at:e.latlng};showGroup();return
 }
 if(side.classList.contains('open')){closeDetails();return}
 let d=districtAt(e.latlng);if(d!=null){if(z()>=14&&district.value===String(d))showList(true);else openDistrict(d,z()<14);}else toast('Избери точка в границите на общината.')
});
map.on('mousemove',e=>{if(mobile.matches)return;let h=pick(e.containerPoint),tip=$('tooltip');tip.hidden=!h;map.getContainer().style.cursor=h?'pointer':'';if(h){tip.textContent=h.t+(h.rows?.length>1?' · '+h.rows.length+' записа':'');tip.style.left=Math.min(innerWidth-tip.offsetWidth-5,map.getContainer().offsetLeft+e.containerPoint.x+13)+'px';tip.style.top=Math.max(5,e.containerPoint.y-53)+'px'}});
map.on('mouseout movestart',()=>$('tooltip').hidden=true);
map.on('moveend resize',()=>{tiles();paint()});
let lastPaint=0;map.on('move',()=>{if(performance.now()-lastPaint>115&&map.getZoom()%1===0){lastPaint=performance.now();paint()}});
const heading=(t,btn='')=>'<div class="section heading"><h2>'+t+'</h2>'+btn+'</div>';
const textbtn=(t,op)=>'<button class="text" data-op="'+op+'">'+t+'</button>';
const badge=(k)=>'<span class="badge" style="--c:'+colors[k]+'">'+icon(icons[k])+'</span>';
function title(r){return (r[5]||r[6]||r[4]||kinds[r[1]]).replace(/;$/,'')}
function item(i){
 const r=R[i],k=r[1],addr=r[5]&&r[6]&&r[6]!==r[5]?'<small>'+esc(r[6])+'</small>':'';
 return '<button class="item" data-i="'+i+'">'+badge(k)+'<span>'+esc(title(r))+addr+'<small>'+D[r[0]]+' · '+esc(r[2])+' · '+modes[r[10]]+'</small></span>'+icon('next')+'</button>'
}
function company(d){let c=companies[D[d]];return '<div class="notice"><b>Зона '+esc(c.zone)+' · '+esc(c.company)+'</b>'+esc(c.note)+'<small>'+esc(c.as_of)+' · <a href="'+c.source_url+'" rel="noopener" target="_blank">Източник</a></small>'+(D[d]==='Триадица-център'?'<p>Планът обхваща само центъра. На картата са административните граници на целия район Триадица.</p>':'')+'</div>'}
function render(){
 let di=district.value,t=type.value,term=norm(q.value),html='',allDistricts=di===''&&!term&&t==='';
 if(allDistricts){
  html=heading('Зимен план','<span class="pill">'+fmt(R.length)+' записа</span>')+'<div class="catgroup">'+[0,1,2,3,4].map(k=>'<button class="stat" data-k="'+k+'" style="--c:'+colors[k]+'">'+icon(icons[k])+'<b>'+fmt(R.filter(r=>r[1]===k).length)+'</b>'+kinds[k]+'</button>').join('')+'</div>'+heading('Райони','<span class="quiet">24 района</span>')+
  '<div class="chips"><button class="chip" data-jump="0">'+icon('pin')+'Люлин 5</button><button class="chip" data-jump="1">'+icon('pin')+'Център</button></div>'+
  D.map((d,i)=>'<button class="item" data-d="'+i+'"><span class="badge" style="--c:#326ac7">'+icon('map')+'</span><span>'+d+'<small>Зона '+companies[d].zone+' · '+esc(companies[d].company)+'</small></span><span class="num">'+fmt(counts[i])+'</span>'+icon('next')+'</button>').join('')
 }else{
  html=heading(fmt(list.length)+' '+(list.length===1?'запис':'записа'),textbtn('Изчисти','reset'));
  if(di!==''){
   html+='<div style="padding:0 19px 12px">'+(t===''&&!term?company(+di):'')+'</div>';
   const missing=list.filter(i=>!R[i][10]).length;
   if(missing&&t==='')html+='<div class="chips"><button class="chip" data-k="missing">Само район · '+missing+'</button></div>'
  }
  if(list.length)html+=list.slice(0,shown).map(item).join('')+(shown<list.length?'<button class="wide text" data-op="more">Още записи ('+fmt(list.length-shown)+')</button>':'');
  else html+='<div class="section quiet">Няма съвпадения. Провери името или изчисти филтрите.</div>'
 }
 scroll.innerHTML=html;scroll.scrollTop=0;updateDock()
}
function filters(){
 clearTimeout(searchID);closeDetails();shown=60;let d=district.value,k=type.value,terms=norm(q.value).split(' ').filter(Boolean);
 list=all.filter(i=>(d===''||R[i][0]===+d)&&(k===''||(k==='missing'?!R[i][10]:R[i][1]===+k))&&terms.every(w=>keywords[i].includes(w)));
 if(terms.length===1&&/^\d{4}$/.test(terms[0]))list.sort((a,b)=>+R[b][9].some(j=>stops[j][0]===terms[0])-+R[a][9].some(j=>stops[j][0]===terms[0]));
 $('clear').hidden=!q.value;$('tune').classList.toggle('on',d!==''||k!=='');for(let s of [type,district])s.classList.toggle('active',s.value!=='');
 indexMap();render();paint()
}
function showList(on){side.classList.remove('filtering');side.classList.toggle('list',on);updateDock()}
function reset(){district.value=type.value=q.value='';filters();home()}
function openDistrict(d,move=true){
 q.value='';district.value=d;if(type.value==='missing')type.value='';filters();showList(false);
 if(move)focus(centers[d],14);
 if(mobile.matches&&interactive){toast(D[d]+' · '+fmt(list.length)+' записа. Избери линия или отвори списъка.')}
}
function updateDock(){
 let di=district.value,miss=list.filter(i=>!R[i][10]);
 $('areaRows').hidden=!(interactive&&plan&&di!==''&&miss.length&&selection==null);
 $('areaRows').innerHTML=icon('list')+'Само район · '+miss.length;
 $('areaRows').onclick=()=>{group={rows:miss,t:D[di]+' · само район',unplaced:true,at:map.getCenter()};showGroup()};
 let name=district.value!==''?D[district.value]:'София',n=fmt(list.length),lst=side.classList.contains('list'),k=type.value;
 $('summary').innerHTML='<b>'+name+' · '+n+'</b><small>'+(lst?'Обратно към картата':k?type.selectedOptions[0].text:!interactive?'Избери обект от списъка':!plan?'Слоят с обекти е скрит':z()<14?'Докосни район':'Докосни линия или спирка')+'</small>';
 $('list').innerHTML=icon(lst?'map':'list')+(lst?'Карта':'Списък');
 $('infoBar').innerHTML=icon('pin')+'<div><b>'+(!interactive?'Избери запис от справочника':!plan?'Слоят с обекти е скрит':selection!=null?modes[R[selection][10]]:z()<14?'Избери район на картата':'Избери линия или спирка')+'</b><small>'+(z()<14?'Приближи за улици и спирки':'Линиите са ориентировъчни')+' · '+n+' записа</small></div>';
}
const units={road_length_m:['Дължина на платното','м'],carriageway_area_m2:['Площ на платното','м²'],sidewalk_area_m2:['Площ на тротоарите','м²'],snow_clear_area_dka:['Машинно почистване','дка'],salt_treatment_area_dka:['Обработка със сол','дка'],mixed_reagent_area_dka:['Смесени реагенти','дка'],count:['Брой','бр.'],length_m:['Дължина','м'],width_m:['Ширина','м'],manual_salt_treatment_area_dka:['Ръчно разпръскване на сол','дка'],manual_snow_clear_area_dka:['Ръчно почистване','дка'],mechanized_sidewalk_snow_clear_area_dka:['Машинно почистване на тротоари','дка'],underpass_snow_clear:['Почистване на подлез','м²'],underpass_salt_treatment:['Обработка на подлез','м²'],treatment_area_dka:['Зимна обработка','дка']};
function back(t){return '<div class="back">'+textbtn(icon('back')+t,'back')+'<div class="space"></div><button class="square phone" data-op="expand" aria-label="Промени размера">'+icon('expand')+'</button><button class="square" data-op="close" aria-label="Затвори">'+icon('x')+'</button></div>'}
let wasList=false;
function openDetails(html){
 $('tooltip').hidden=true;
 $('toast').hidden=true;
 if(!side.classList.contains('open'))wasList=side.classList.contains('list');
 showList(false);side.classList.add('open');side.classList.remove('full');detail.innerHTML=html;detail.scrollTop=0;q.blur();paint()
}
function closeDetails(restore=false){
 selection=null;group=null;side.classList.remove('open','full');detail.innerHTML='';if(restore&&wasList)showList(true);paint()
}
function showGroup(cat=-1){
 selection=null;let {t,rows,j}=group;
 let buttons=rows.length>4?'<div class="chips" style="padding:6px 0"><button class="chip" data-g="-1">Всички</button>'+[...new Set(rows.map(i=>R[i][1]))].map(k=>'<button class="chip" style="color:'+colors[k]+'" data-g="'+k+'">'+short[k]+'</button>').join('')+'</div>':'';
 if(cat>=0)rows=rows.filter(i=>R[i][1]===cat);
 if(mobile.matches&&group.at)map.panTo(group.at,{animate:false});
 openDetails(back('Карта')+'<div class="content" style="padding-bottom:10px"><h2>'+esc(t)+'</h2><p class="quiet">'+(group.unplaced?'Тези записи имат район, но нямат надеждни координати. Избери ред за параметрите и източника.':j>=0?'Спирка на ЦГМ. Списъкът включва възможни спирки и близки участъци. За съвпадение по код виж етикета на реда.':'Близки или застъпващи се обекти. Избери ред за подробности.')+'</p><b>'+rows.length+' записа</b>'+buttons+'</div>'+rows.map(item).join(''))
}
function moveRecord(i){
 const r=R[i],pts=r[9].map(stopLL);
 for(const j of r[8])for(let p of lines[j]){let [a,b,c,d]=bbox.get(p);pts.push(P([a,b]),P([c,d]))}
 const phone=mobile.matches,landscape=phone&&innerHeight<=515&&innerWidth>innerHeight;
 let bounds=pts.length?L.latLngBounds(pts):L.latLngBounds(poly[r[0]][0].reduce((a,v,i,p)=>{if(i%2===0)a.push(P([v,p[i+1]]));return a},[]));
 const size=map.getSize();
 map.fitBounds(bounds,{animate:false,maxZoom:r[10]===11?14:17,paddingTopLeft:[25,30],paddingBottomRight:[landscape?size.x*.5:25,phone&&!landscape?size.y*.45:65]})
}
function select(i,fromMap=false){
 $('toast').hidden=true;selection=i;let r=R[i], [d,k,no,row,category,n,addr,measures,ids,points,mode,desc]=r,src=meta[d],extra=k===1&&[1,2,8,10].includes(mode)?' Няма еднозначен код. Кухите кръгчета са близки спирки на ЦГМ.':'';
 if(r[13].length)extra+=' Зелените пунктирани линии включват възможни тротоари от OpenStreetMap по протежение на улицата. Провери описаната страна.';
 let kv=Object.entries(measures).filter(([a,b])=>b!=null&&b!=='').map(([a,b])=>'<div class="kv"><span>'+units[a][0]+'</span><b>'+(typeof b==='number'?fmt(b):esc(b))+' '+units[a][1]+'</b></div>').join('');
 openDetails(back(group?'Съвпадения':'Назад')+'<div class="content"><div class="tag" style="--c:'+colors[k]+'">'+icon(icons[k])+short[k]+' · '+D[d]+' · '+esc(no)+'</div><h2>'+esc(title(r))+'</h2>'+(n&&addr&&addr!==n?'<p>'+esc(addr)+'</p>':'')+(category&&category!==short[k]?'<p class="quiet">'+esc(category)+'</p>':'')+'<div class="notice"><b>'+modes[mode]+(desc?' · '+esc(desc):'')+'</b>'+notes[mode]+extra+'</div><button class="primary wide" data-op="focus">'+icon('loc')+(mode?'Покажи на картата':'Покажи района')+'</button><h3>Дейности по план</h3>'+kv+'<h3>Изпълнител</h3>'+company(d)+'<h3>Оригинален план</h3><div class="quiet">'+esc(src[0])+'<br>'+esc(src[k===0?1:k===3?3:2])+' · ред '+row+'</div></div>');
 if(!fromMap||!r[10])moveRecord(i);
 else if(mobile.matches&&group?.at)map.panTo(group.at,{animate:false});
}
side.addEventListener('click',e=>{
 let button=e.target.closest('button');if(!button)return;let {d,i,op,k,jump}=button.dataset;
 if(button.dataset.g!=null)showGroup(+button.dataset.g);
 if(d!=null){openDistrict(+d);if(!interactive&&mobile.matches)showList(true)}
 if(i!=null)select(+i,!!group);
 if(jump!=null){reset();showList(false);focus(+jump?[42.68886,23.3204]:[42.715,23.2387],16)}
 if(k!=null){type.value=k;filters()}
 if(op==='reset')reset();
 if(op==='more'){let y=scroll.scrollTop;shown+=80;render();scroll.scrollTop=y}
 if(op==='back'){if(group&&selection!=null)showGroup();else closeDetails(true)}
 if(op==='close')closeDetails();
 if(op==='expand'){side.classList.toggle('full');button.innerHTML=icon(side.classList.contains('full')?'down':'expand')}
 if(op==='focus'){side.classList.remove('full');moveRecord(selection);detail.scrollTop=0}
});
q.onfocus=()=>{if(mobile.matches)showList(true)};
q.oninput=()=>{clearTimeout(searchID);searchID=setTimeout(filters,90)};
q.onkeydown=e=>{if(e.key==='Enter'){filters();q.blur();if(list.length===1)select(list[0]);else if(list.length){let d=D.findIndex(d=>norm(d)===norm(q.value));if(d>=0)openDistrict(d)}}};
$('clear').onclick=()=>{q.value='';filters();q.focus()};
district.onchange=()=>{filters();if(district.value!=='')focus(centers[+district.value],14);else home();side.classList.remove('filtering')};
type.onchange=()=>{filters();side.classList.remove('filtering')};
$('tune').onclick=()=>side.classList.toggle('filtering');
$('list').onclick=()=>{q.blur();showList(!side.classList.contains('list'))};
$('home').onclick=()=>{reset();showList(false)};
$('plus').onclick=()=>map.zoomIn();$('minus').onclick=()=>map.zoomOut();
$('locate').onclick=()=>{if(!navigator.geolocation)return toast('Браузърът не поддържа местоположение.');navigator.geolocation.getCurrentPosition(p=>{let ll=L.latLng(p.coords.latitude,p.coords.longitude);if(districtAtAll(ll)==null)return toast('Местоположението е извън Столична община.');if(personal)personal.remove();personal=L.circleMarker(ll,{radius:8,color:'white',fillColor:'#1669fb',fillOpacity:1}).addTo(map);focus(ll,16)},()=>toast('Няма достъп до местоположението. Провери разрешенията или използвай HTTPS.'),{timeout:8000})};
function districtAtAll(ll){let prev=visibleDistrict;visibleDistrict=poly.flatMap((ps,i)=>ps.map(p=>[i,p]));let d=districtAt(ll);visibleDistrict=prev;return d}
function version(v){interactive=v;$('v1').classList.toggle('on',!v);$('v2').classList.toggle('on',v);$('switch').textContent=v?'V2':'V1';$('switch').ariaLabel='Смени версията';plan=true;paint();updateDock()}
$('v1').onclick=()=>version(false);$('v2').onclick=()=>version(true);$('switch').onclick=()=>{version(!interactive);toast(interactive?'V2 · Интерактивна карта':'V1 · Справочник');showList(!interactive)};
function modal(title,html){$('modalTitle').textContent=title;$('body').innerHTML=html;$('modal').showModal()}
$('close').onclick=()=>$('modal').close();
$('layers').onclick=()=>{
 let flags=[['Обекти по план',interactive&&plan],['Граници на районите',showBound],['Имена върху картата',showNames],['Приглушен фон',muted]];
 modal('Слоеве',flags.map(([n,v],i)=>'<label><input id="f'+i+'" type="checkbox" '+(v?'checked':'')+'>'+n+'</label>').join('')+'<h3>Легенда</h3>'+kinds.map((n,k)=>'<label>'+badge(k)+n+'</label>').join('')+'<p class="quiet">Плътните лилави точки са свързани по код на ЦГМ. Кухите точки показват възможни спирки по близост до улицата. Пунктирът може да показва и ориентир.</p><button class="primary wide" id="apply">Приложи</button>');
 $('apply').onclick=()=>{if($('f0').checked&&!interactive)version(true);plan=$('f0').checked;showBound=$('f1').checked;showNames=$('f2').checked;muted=$('f3').checked;$('modal').close();paint()}
};
$('help').onclick=()=>modal('За картата','<h3>Как да избереш обект</h3><p>V1 е справочник с карта. V2 добавя избор с докосване. На телефон бутонът V1 / V2 сменя режима. Докосни район, после приближи и избери линия или точка. При припокриване избери от списъка.</p><p>Списъкът включва всички редове от плана, включително тези без точни координати. Избери „Само район“ от филтрите за записите без местоположение.</p><h3>Какво показват данните</h3><p>24 районни плана за зима 2026/27. Триадица* обхваща само центъра. Данните за изпълнителите са от проекта към 09.12.2026 г. Картата не отчита реалното почистване. За 293 записа е наличен само район. При 418 записа за спирки позицията е свързана по код на ЦГМ.</p><p>Линиите са ориентири. Автоматичните съвпадения може да са неточни. Виж описанието, листа и реда в подробностите.</p><h3>Източници</h3><p>Улици и административни граници © <a target="_blank" href="https://www.openstreetmap.org/copyright">OpenStreetMap contributors · ODbL</a> чрез Geofabrik. Спирки от <a target="_blank" href="https://gtfs.sofiatraffic.bg/api/v1/static">ЦГМ · GTFS</a>. Карта с Leaflet 1.9.4.</p><p>При общ изглед се зарежда <a target="_blank" href="https://maps.eox.at/">EOxCloudless 2025</a>. От ниво 14 се показват <a target="_blank" href="https://bg-imagery.openstreetmap.org/">въздушни снимки на МЗХ</a>. Годината им варира и може да е по-стара. За снимките е нужен интернет.</p>');
document.onkeydown=e=>{if(e.key==='Escape'&&!$('modal').open){if(side.classList.contains('open'))closeDetails(true);else showList(false)}};
new ResizeObserver(()=>{map.invalidateSize({pan:false});paint()}).observe($('map'));
mobile.onchange=()=>{showList(false);paint()};
filters();version(interactive);showList(!interactive&&mobile.matches);tiles();draw();$('loader').hidden=true;
