# wypłynięcie na wyprawę tak, jak robi to gracz: dotknięcia, prawdziwa pętla gry, pieszo, konno, z liną, po odświeżeniu
from playwright.sync_api import sync_playwright
import os,sys
os.makedirs('obrazy',exist_ok=True)
with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist'])
    g=b.new_page(viewport={'width':393,'height':760},has_touch=True,is_mobile=True); g.route('**/fonts.g*/**',lambda r:r.abort()); g.on('pageerror',lambda e:print('ERR',str(e)[:900])); g.on('console',lambda m:m.type=='error' and 'ERR_' not in m.text and print('CON',m.text[:500]))
    g.add_init_script("window.__manual=1;window.__stara=1")
    TICK="(()=>{let l=performance.now();setInterval(()=>{const t=performance.now();let d=Math.min(.4,(t-l)/1000);l=t;while(d>0){__k.step(Math.min(.04,d));d-=.04}},30)})()"
    def start(): g.goto('http://localhost:8099/index.html',wait_until='load'); g.wait_for_function('window.__k'); g.evaluate(TICK)
    start()
    g.evaluate(open('pomoc/g0.js').read()+';0'); I="()=>{const W=__k.W,m=W.me.G.position;return JSON.stringify([m.x.toFixed(1),m.z.toFixed(1),'ex',W.s.ex&&[W.s.ex.t|0,W.s.ex.over],'tpq',W.tpq||null,'akt',W.act&&W.act.label,W.act2&&W.act2.label,'okno',[...document.querySelectorAll('.sheet')].filter(s=>!s.hidden).map(s=>s.id).join(),document.querySelector('#toast').textContent])}"
    def jade(n):
        print('--',n,g.evaluate(I)); g.tap('#main'); g.wait_for_timeout(900); print('po dotknięciu',g.evaluate(I))
        if 'exp' in g.evaluate(I): g.tap('#exL button.one1'); g.wait_for_timeout(2500); print('po Płyń',g.evaluate(I)); 
        g.screenshot(path=f'obrazy/wyp_{n}.png'); g.evaluate("__k.W.send('exback')"); g.wait_for_timeout(9500); print('powrót',g.evaluate(I))
    g.evaluate("()=>{__k.load('gra',{reset:1});const W=__k.W;W.s.coins=900;W.me.G.position.set(18,0,4.1)}"); g.wait_for_timeout(1200); jade('pieszo')
    g.evaluate("()=>{const W=__k.W;G.rich();const i=G.ani('horse',17,2);W.ani(i).tr=.6;W.s.pal=[];W.s.order=null;W.ani(i).ride=W.myId;W.me.G.position.set(18,0,4.1)}"); g.wait_for_timeout(1200); g.evaluate("__k.W.me.G.position.set(18,0,4.1)"); g.wait_for_timeout(300); jade('konno')
    g.evaluate("()=>{__k.W.save()}"); start(); g.evaluate("()=>{const W=__k.W;W.me.G.position.set(18,0,4.1)}"); g.wait_for_timeout(800); jade('po_odswiezeniu')
    # dotknięcie łodzi z konia, brak monet
    P="()=>{const o=[...document.querySelectorAll('.sheet')].find(s=>!s.hidden);return (o?o.id:'-')+' | '+document.querySelector('#toast').textContent}"
    g.evaluate(open('pomoc/g0.js').read()+';0'); print(g.evaluate("()=>{const W=__k.W,i=G.ani('horse',17,2);W.ani(i).ride=W.myId;W.s.coins=20;W.me.G.position.set(16.5,0,3.4);for(let k=0;k<10;k++)__k.step(.05);__k.draw();const f={};for(let X=30;X<370;X+=12)for(let Y=180;Y<560;Y+=12){__k.tap(X,Y);const o=[...document.querySelectorAll('.sheet')].find(s=>!s.hidden);if(o){f[o.id]=(f[o.id]||0)+1;o.querySelector('.x').click()}}return JSON.stringify([!!W.mount(),f,W.sel1])}"))
    g.evaluate("__k.openSheet('exp')"); g.wait_for_timeout(600); print('przyciski',g.evaluate("[...document.querySelectorAll('#exL button.one1')].map(b=>b.textContent)")); g.tap('#exL button.one1'); g.wait_for_timeout(300); print(g.evaluate(P)); g.screenshot(path='obrazy/wyp_brak.png')
    b.close()
