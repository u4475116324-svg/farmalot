# zapis na życzenie: z menu i Ctrl+S, od razu na dysku, jako kopia do przywrócenia; ręcznych kopii nie wypierają automatyczne
import os
from playwright.sync_api import sync_playwright
os.makedirs('obrazy',exist_ok=True)
with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--use-angle=swiftshader','--enable-unsafe-swiftshader'])
    c=b.new_context(viewport={'width':393,'height':760}); g=c.new_page(); g.route('**/fonts.g*/**',lambda r:r.abort()); g.on('pageerror',lambda e:print('ERR',str(e)[:900])); g.add_init_script('window.__manual=1;window.__stara=1'); q=g.evaluate
    def start(): g.goto('http://localhost:8099/index.html'); g.wait_for_function('window.__k'); q("window.W=__k.W;for(let i=0;i<5;i++)__k.step(.05)")
    L="(async()=>JSON.stringify((await __k.SCH.copies('kepa-3')).map(c=>[c.why,c.coins,c.hand||0])))()"; T="document.getElementById('toast').textContent"
    start(); q("W.s.coins=777"); g.click('#menuB'); g.wait_for_timeout(300); g.screenshot(path='obrazy/zapis0.png'); g.click('#saN'); g.wait_for_timeout(500); print('menu:',q(T),'|',q("document.getElementById('saT').textContent")); print('  na dysku',q("JSON.parse(localStorage.getItem('kepa-3')).coins"),'kopie',q(L))
    q("__k.openSheet(null);W.s.coins=888"); g.keyboard.press('Control+s'); g.wait_for_timeout(500); print('Ctrl+S:',q("JSON.parse(localStorage.getItem('kepa-3')).coins"),q(L))
    q("(async()=>{for(let i=0;i<26;i++){W.s.coins=1000+i;await __k.SCH.backup('kepa-3',JSON.stringify(W.dump(false)),'w trakcie gry')}})()"); g.wait_for_timeout(500); print('po 26 automatycznych:',q(L))
    q("(()=>{W.s.coins=5;W.save();__k.openSheet('save')})()"); g.wait_for_timeout(500); g.screenshot(path='obrazy/zapis1.png')
    n=q("[...document.querySelectorAll('#svK button')].findIndex(b=>/888 /.test(b.closest('#svK > *').textContent))"); print('kopia 888 na pozycji',n); 
    for _ in range(2): q("n=>document.querySelectorAll('#svK button')[n].click()",n); g.wait_for_timeout(500)
    print('po wczytaniu monety:',q("__k.W.s.coins")); start(); print('po odświeżeniu:',q("W.s.coins")); b.close()
