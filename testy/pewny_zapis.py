# telefon ubija przeglądarkę: budynek postawiony chwilę wcześniej musi przetrwać; budowa gościa na jego zacumowanej wyspie też
import time,shutil,subprocess
from playwright.sync_api import sync_playwright
A=['--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']; D='/tmp/farmalot-profil'
def otworz(p):
    c=p.chromium.launch_persistent_context(D,executable_path='/usr/bin/google-chrome',args=A,viewport={'width':300,'height':500}); g=c.new_page()
    g.on('pageerror',lambda e:print('ERR',str(e)[:500])); g.route('**/fonts.g*/**',lambda r:r.abort()); g.add_init_script('window.__manual=1;window.__stara=1'); g.goto('http://localhost:8099/index.html'); g.wait_for_function('window.__k'); g.evaluate(open('pomoc/g0.js').read()+';0'); return c,g
for grane,po in ((3,1),(70,10)):
    shutil.rmtree(D,ignore_errors=True)
    with sync_playwright() as p:
        c,g=otworz(p); t=time.time()
        while time.time()-t<grane: g.evaluate("__k.W.save()"); time.sleep(3)
        g.evaluate("()=>{G.bld('coop',-6,-5);__k.W.save()}"); r=g.evaluate("__k.W.s.rev"); time.sleep(po)
        subprocess.run(['pkill','-9','-f','user-data-dir='+D])
        try: c.close()
        except Exception: pass
    time.sleep(1)
    with sync_playwright() as p:
        c,g=otworz(p); print(f'grane {grane} s, ubite {po} s po budowie: zapis {r}, po starcie',g.evaluate("[__k.W.s.rev,__k.W.s.bld.map(b=>b.t).join()]"))
        # usunięta wyspa nie może wrócić z pewnego zapisu
        g.evaluate("()=>{document.querySelector('#toast').textContent}")
        if grane==3:
            g.evaluate("async()=>{const S=await import('./js/gra/schowek.js');__k.W.nosave=1;S.drop('kepa-3')}"); time.sleep(1); g.reload(); g.wait_for_function('window.__k'); print('po usunięciu:',g.evaluate("[__k.W.s.rev||0,__k.W.s.bld.length]"))
        c.close()
shutil.rmtree(D,ignore_errors=True)
