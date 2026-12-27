# wszystko, co gracz ma, przeżywa przeładowanie strony; druga karta z tą samą wyspą nie nadpisuje nowszego zapisu
from playwright.sync_api import sync_playwright
import json,os
os.makedirs('obrazy',exist_ok=True)
SNAP="""()=>{const W=__k.W;const s=JSON.parse(JSON.stringify(W.dump(false)));const vis=[...W.BV.entries()].map(([i,v])=>{let n=0;v.G.traverseVisible(o=>{if(o.isMesh)n++});return [(W.blds.find(b=>b.i===i)||{}).t,n]});return {bld:s.bld.map(b=>b.t+b.s).join(),vis:JSON.stringify(vis),cells:s.cells.length,ani:s.ani.map(a=>a.k).join(),veh:s.veh.map(v=>v.t).join(),items:s.items.length,bags:s.bags.length,goods:JSON.stringify(s.goods),mat:JSON.stringify(s.mat),tools:JSON.stringify(s.tools),inv:JSON.stringify(s.inv),coins:s.coins,own:s.own.join(),plans:JSON.stringify(s.plans),seeds:JSON.stringify(s.seeds),pal:s.pal.length,st:Object.keys(s.st).length,nid:s.nid,ex:Object.keys(s).sort().join()}}"""
with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist'])
    c=b.new_context(viewport={'width':393,'height':760},has_touch=True,is_mobile=True)
    def page():
        g=c.new_page(); g.route('**/fonts.g*/**',lambda r:r.abort()); g.on('pageerror',lambda e:print('ERR',str(e)[:900])); g.add_init_script('window.__manual=1;window.__stara=1'); g.goto('http://localhost:8099/index.html',wait_until='load'); g.wait_for_function('window.__k',timeout=60000); g.evaluate(open('pomoc/g0.js').read()+';0'); return g
    def rel(g): g.reload(wait_until='load'); g.wait_for_function('window.__k',timeout=60000); g.evaluate(open('pomoc/g0.js').read()+';0'); g.evaluate("()=>{for(let i=0;i<20;i++)__k.step(.03);__k.draw()}")
    def cmp(a,b): return {k:(a[k],b[k]) for k in a if a[k]!=b[k] and k not in('nid','ex')} or 'bez różnic'
    g=page()
    # kurnik zbudowany tak jak robi to gracz: plan, plac, materiały, praca
    print('budowa:',g.evaluate("""()=>{const W=__k.W;G.rich();W.s.plans.coop=1;W.s.mat.wood=300;W.s.mat.stone=200;let P=null;for(let x=-6;x<12&&!P;x++)for(let z=-12;z<12&&!P;z++)if(W.okSite('coop',x,z,0))P=[x,z];W.send('site','coop',...P,0);const b=W.s.bld.at(-1);for(let i=0;i<400&&b.s<4;i++){W.me.G.position.set(P[0]-1,0,P[1]);W.send('deliver',b.i);W.send('work',b.i)}for(let i=0;i<30;i++)__k.step(.03);return [P,b.t,b.s]}"""))
    g.evaluate("()=>{const W=__k.W;G.bld('barn',8,8);G.bld('lab',-14,-2,1);W.s.goods.beet=7;W.s.inv.fence=3;G.ani('cow',2,2,{});W.s.items.push({i:W.s.nid++,k:'egg',x:1,z:5});G.veh('tractor',-3,9);W.C.set('3,9',{t:'chest',r:0,st:{goods:{egg:4}}});W.C.set('4,9',{t:'fence',r:0});W.dirty=true;for(let i=0;i<30;i++)__k.step(.03)}")
    A=g.evaluate(SNAP); 
    for i in range(3): rel(g); B=g.evaluate(SNAP); print('po przeładowaniu',i+1,cmp(A,B))
    print(B['bld'],B['vis']); g.evaluate("()=>{const W=__k.W,b=W.s.bld[0];W.me.G.position.set(b.x+2,0,b.z+6);for(let i=0;i<60;i++)__k.step(.03);__k.draw()}"); g.screenshot(path='obrazy/zap.png')
    L="__k.W.s.bld.map(b=>b.t).join()"; ready=lambda g:(g.wait_for_function('window.__k',timeout=60000),g.evaluate(open('pomoc/g0.js').read()+';0'))
    # stara karta z tą samą wyspą: w nowej buduję stajnię, zamykam ją, a potem przeładowuję starą
    h=g; g=page(); h.wait_for_timeout(300); print('stara karta widzi, że nie zapisuje:',h.evaluate("!document.getElementById('dwa').hidden")); h.screenshot(path='obrazy/dwa.png')
    g.evaluate("()=>{G.bld('stable',0,-10);__k.W.save()}"); h.evaluate("()=>{__k.W.s.coins=1;__k.W.save()}"); print('nowa karta:',g.evaluate(L)); g.close(); rel(h); print('stara po przeładowaniu:',h.evaluate(L),h.evaluate("__k.W.s.coins"))
    # karta z wersją sprzed poprawki nadpisuje główny zapis swoim starym stanem
    h.evaluate("()=>{const s=JSON.parse(localStorage.getItem('kepa-3'));s.bld=[];delete s.rev;s.coins=77;__k.W.nosave=1;localStorage.setItem('kepa-3',JSON.stringify(s))}"); rel(h); print('po karcie ze starą wersją:',h.evaluate(L))
    h.wait_for_timeout(2500); h.evaluate("__k.openSheet('save')"); h.wait_for_timeout(2500); print('kopie:',h.evaluate("[...document.querySelectorAll('#svK .isle')].map(e=>e.innerText.replace(/\\n+/g,' | '))")); h.screenshot(path='obrazy/kopie.png')
    h.evaluate("()=>{const b=[...document.querySelectorAll('#svK .isle')].find(e=>e.innerText.includes('77 monet')).querySelector('button');b.click();b.click()}"); print('wczytana kopia:',h.evaluate("[__k.W.s.coins,__k.W.s.bld.length]")); rel(h); print('po przeładowaniu:',h.evaluate("[__k.W.s.coins,__k.W.s.bld.length]")); h.evaluate("__k.openSheet('save')"); h.wait_for_timeout(500); print('kopia sprzed przywrócenia:',h.evaluate("document.querySelector('#svK .isle').innerText.replace(/\\n+/g,' | ')"))
    # nowa wyspa, powrót, reset
    h.evaluate("()=>{__k.openSheet('isl');document.getElementById('isN').click()}"); print('druga wyspa:',h.evaluate("[__k.W.s.coins,__k.W.s.bld.length]")); rel(h); print('druga po przeładowaniu:',h.evaluate("[__k.W.s.coins,__k.W.s.bld.length]")); h.evaluate("()=>{__k.openSheet('isl');[...document.querySelectorAll('#isL button')].find(b=>b.textContent==='Graj').click()}"); print('powrót na pierwszą:',h.evaluate("[__k.W.s.coins,__k.W.s.bld.length]"))
    b.close()
