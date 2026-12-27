# przyciski i paski: mało zmian na stronie i małe warstwy, zmiana jakości z menu
from playwright.sync_api import sync_playwright
import os
os.makedirs('obrazy',exist_ok=True)
with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist'])
    g=b.new_page(viewport={'width':384,'height':700},has_touch=True,is_mobile=True); g.route('**/fonts.g*/**',lambda r:r.abort()); g.on('pageerror',lambda e:print('ERR',str(e)[:900])); g.add_init_script('window.__manual=1;window.__stara=1'); g.goto('http://localhost:8099/index.html',wait_until='load'); g.wait_for_function('window.__k',timeout=60000); g.evaluate(open('pomoc/g0.js').read()+';0')
    print('zmian na stronie w 300 klatkach (poza etykietami):',g.evaluate("""async()=>{const W=__k.W;let n=0;const o=new MutationObserver(l=>{for(const m of l)if(!(m.target.closest&&m.target.closest('#labels')))n++});o.observe(document.body,{subtree:true,childList:true,attributes:true,characterData:true});for(let i=0;i<300;i++){__k.step(1/60);__k.hud()}await new Promise(r=>setTimeout(r,50));o.disconnect();return n}"""))
    g.evaluate("__k.draw()"); g.screenshot(path='obrazy/prz.png'); q=[]
    for i in range(6): g.evaluate("document.getElementById('menuB').click()"); q.append(g.evaluate("document.getElementById('lvB').textContent+' '+document.getElementById('c').width")); g.evaluate("document.getElementById('lvB').click()"); g.evaluate("()=>{__k.step(.016);__k.draw()}")
    print(q); g.screenshot(path='obrazy/prz2.png')
    b.close()
