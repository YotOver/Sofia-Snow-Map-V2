from pathlib import Path
from playwright.sync_api import sync_playwright
import json,time,traceback,os
folder=Path('build')
def run(p,w,h,engine,v):
 mobile=w<761
 b=p.webkit.launch() if engine=='wk' else p.chromium.launch(executable_path=os.getenv('CHROME'),args=['--no-sandbox'])
 page=b.new_page(viewport=dict(width=w,height=h),is_mobile=mobile,has_touch=mobile,device_scale_factor=2 if w==393 else 1)
 page.set_default_timeout(4500);errors=[]
 page.on('pageerror',lambda e: errors.append(str(e)))
 page.route("https://**/*",lambda route:route.abort())

 url=(folder/f'Sofia-Snow-Map-V{v}.html').resolve().as_uri()
 start=time.monotonic();page.goto(url);page.locator('#loader').wait_for(state='hidden')
 page.wait_for_timeout(120)
 print(engine,w,h,'V'+str(v),'ready',round(time.monotonic()-start,2),flush=True)
 def tap(selector):
  page.locator(selector).first.click();page.wait_for_timeout(140)
 def snap(n):page.screenshot(path=f'check-{n}-{w}.png')
 assert page.evaluate('document.documentElement.scrollWidth<=innerWidth')
 if v==1:
  tap('[data-d="11"]');assert page.locator('#scroll [data-i]').first.is_visible()
  tap('[data-i="2829"]' if page.locator('[data-i="2829"]').count() else '#scroll [data-i]')
  assert 'Оригинален план' in page.inner_text('#detail')
  tap('[data-op="close"]')
  tap('#switch' if mobile else '#v2')
 else:
  if mobile:tap('#list')
  tap('[data-d="11"]')
 if not page.locator('#areaRows').is_visible() and mobile:tap('#list')
 snap('district')
 tap('#areaRows');assert page.locator('#detail [data-i]').count()==11;tap('#detail [data-i]');assert 'Само район' in page.inner_text('#detail');tap('[data-op="back"]');tap('[data-op="close"]')
 tap('#home')
 tap('#sat')
 page.wait_for_timeout(550)
 assert page.locator('#street.on').count()
 if mobile:tap('#list')
 tap('[data-jump="1"]')
 page.wait_for_timeout(300)
 dim=page.locator('#map').bounding_box()
 x=dim['x']+dim['width']/2;y=dim['y']+dim['height']/2
 if mobile:page.touchscreen.tap(x,y)
 else:page.mouse.click(x,y)
 page.wait_for_timeout(250)
 snap('group')
 assert page.locator('#detail [data-i="3106"]').count() or 'Нансен' in page.inner_text('#detail'),page.inner_text('#detail')[:190]
 if page.locator('#detail [data-i="3380"]').count():
  tap('#detail [data-i="3380"]');assert 'Тротоари' in page.inner_text('#detail')
 tap('[data-op="close"]');tap('#home')
 for query,ii in [('1054',2981),('мичман димитър светогорски',2829)]:
  page.fill('#q',query);page.wait_for_timeout(230)
  tap(f'#scroll [data-i="{ii}"]')
  assert 'Оригинален план' in page.inner_text('#detail')
  if mobile:tap('[data-op="expand"]')
  snap('stop' if ii==2981 else 'street')
  tap('[data-op="close"]')
  dim=page.locator('#map').bounding_box()
  if ii==2981:
   yy=(dim['height']+30-(dim['height']*.45 if mobile else 65))/2
   page.mouse.click(dim['x']+dim['width']/2,dim['y']+yy);page.wait_for_timeout(220)
   assert '1054' in page.inner_text('#detail'),page.inner_text('#detail')[:200]
   tap('[data-op="close"]')
  tap('#home')
 tap('#layers');tap('#f2');tap('#apply');tap('#help');tap('#close')
 assert not errors,errors
 print('PASS',w,engine,v,flush=True)
 b.close()
if __name__=='__main__':
 with sync_playwright() as p:
  for w,h,e,v in [(1366,800,'cr',2),(393,852,'wk',2),(360,740,'cr',1),(1240,880,'wk',1),(320,620,'cr',2)]:
   try:run(p,w,h,e,v)
   except Exception as x:traceback.print_exc();raise
