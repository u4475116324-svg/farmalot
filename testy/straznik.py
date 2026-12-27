# strażnik budynków: budynek, który zniknął z zapisu albo ze stanu gry, wraca; stare kopie odzyskują zgubiony; reset niczego nie oddaje
import time,shutil
from playwright.sync_api import sync_playwright
A=['--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']; D='/tmp/farmalot-profil2'; shutil.rmtree(D,ignore_errors=True)
with sync_playwright() as p:
    c=p.chromium.launch_persistent_context(D,executable_path='/usr/bin/google-chrome',args=A,viewport={'width':393,'height':760}); g=c.new_page()
    g.on('pageerror',lambda e:print('ERR',str(e)[:500])); g.route('**/fonts.g*/**',lambda r:r.abort()); g.add_init_script('window.__manual=1;window.__stara=1')
    def go(slow=0):
        g.goto('http://localhost:8099/index.html'); g.wait_for_function('window.__k',timeout=30000); g.evaluate(open('pomoc/g0.js').read()+';0'); g.wait_for_timeout(700)
    B="JSON.stringify(__k.W.s.bld.map(b=>b.t+(b.lv||1)+'@'+b.x+','+b.z+':'+b.i))"; T="document.getElementById('toast').textContent"
    go(); g.evaluate("()=>{G.bld('coop',-17,14);G.bld('store',2,-14);__k.W.s.bld[1].lv=2;__k.W.save()}"); time.sleep(1); print('start',g.evaluate(B))
    g.evaluate("()=>{const W=__k.W;W.s.bld=W.s.bld.filter(b=>b.t!=='coop');W.save()}"); print('znika w trakcie gry:',g.evaluate(B),'|',g.evaluate(T))
    # zepsuty zapis na dysku
    g.evaluate("()=>{const W=__k.W;W.nosave=1;for(const k of ['kepa-3','kepa-3-kopia']){const s=JSON.parse(localStorage.getItem(k));s.bld=[];s.rev+=5;localStorage.setItem(k,JSON.stringify(s))}}"); go(); print('brak w zapisie:',g.evaluate(B),'|',g.evaluate(T))
    # stan sprzed strażnika: lista skasowana, budynek tylko w kopii
    g.evaluate("""async()=>{const S=await import('./js/gra/schowek.js');const W=__k.W;await S.backup('kepa-3',JSON.stringify(W.dump(false)),'w trakcie gry');W.nosave=1;const d=await new Promise(r=>{const q=indexedDB.open('farmalot');q.onsuccess=()=>r(q.result)});const o=d.transaction('teraz','readwrite').objectStore('teraz');o.delete('kepa-3#domy');o.delete('kepa-3');await new Promise(r=>setTimeout(r,300));d.close();for(const k of ['kepa-3','kepa-3-kopia']){const s=JSON.parse(localStorage.getItem(k));s.bld=s.bld.filter(b=>b.t!=='coop');s.rev+=5;localStorage.setItem(k,JSON.stringify(s))}}"""); go(); print('odzyskany z kopii:',g.evaluate(B),'|',g.evaluate(T))
    # cofnięta pamięć przeglądarki
    g.evaluate("()=>{const W=__k.W;G.bld('lab',-3,4);W.save()}"); time.sleep(1); g.evaluate("()=>{__k.W.nosave=1;for(const k of ['kepa-3','kepa-3-kopia']){const s=JSON.parse(localStorage.getItem(k));s.bld=[];s.coins=7;s.rev-=6;localStorage.setItem(k,JSON.stringify(s))}}"); go(); print('cofnięta pamięć:',g.evaluate(B),g.evaluate("__k.W.s.coins"),'|',g.evaluate(T))
    # od nowa: nic nie wraca
    g.evaluate("()=>{document.getElementById('again').click();document.getElementById('again').click();__k.W.save()}"); time.sleep(1); print('od nowa:',g.evaluate(B)); go(); print('po starcie:',g.evaluate(B)); 
    g.evaluate("()=>__k.openSheet('save')"); g.wait_for_timeout(800); print(g.evaluate("document.getElementById('svD').textContent")); g.evaluate("__k.draw()"); g.screenshot(path='obrazy/st.png'); c.close()
shutil.rmtree(D,ignore_errors=True)
