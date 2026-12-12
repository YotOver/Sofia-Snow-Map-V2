from playwright.sync_api import sync_playwright
from pathlib import Path
with sync_playwright() as p:
 b=p.webkit.launch()
 page=b.new_page(viewport=dict(width=1250,height=800),ignore_https_errors=True)
 page.on('pageerror',lambda e: print(e))
 page.on('requestfailed',lambda r:print(r.url,r.failure))
 page.on('response', lambda r:print(r.status,r.url[:85],flush=True) if r.url.startswith('https') else None)
 page.goto(Path('build/Sofia-Snow-Map-V2.html').resolve().as_uri())
 page.wait_for_timeout(800);page.screenshot(path='deskwk.png')
 page.set_viewport_size(dict(width=393,height=852));page.wait_for_timeout(300)
 page.click('#sat');page.wait_for_timeout(9500);page.screenshot(path='sat.png')
 page.click('#list');page.click('[data-jump="0"]');page.wait_for_timeout(9500);page.screenshot(path='ortho.png')
 b.close()
