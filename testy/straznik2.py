# strażnik w trakcie gry: plac budowy albo obcy podpis w miejscu gotowego budynku nie powtarza komunikatu, a dziennik podaje chwilę i powód
from playwright.sync_api import sync_playwright
with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist'])
    g=b.new_page(viewport={'width':393,'height':760}); g.route('**/fonts.g*/**',lambda r:r.abort()); g.on('pageerror',lambda e:print('ERR',str(e)[:600])); g.add_init_script('window.__manual=1'); g.goto('http://localhost:8099/index.html',wait_until='load'); g.wait_for_function('window.__k'); g.evaluate(open('pomoc/g0.js').read()+';0'); q=g.evaluate
    q("window.st=n=>{for(let i=0;i<n;i++)__k.step(.05)};window.T=()=>{const e=document.getElementById('toast'),t=e.textContent;e.textContent='';return t.slice(0,50)};window.L=()=>__k.W.s.bld.map(b=>b.t+' '+b.x+','+b.z+' s'+b.s+(b.f?' f':'')).join('; ');0")
    for n,s in (('plac budowy',"__k.W.s.bld[0].s=2"),('obcy podpis',"__k.W.s.bld[0].f='kto'"),('usunięty',"__k.W.s.bld.length=0")):
        print(n,q("(()=>{const W=__k.W;if(!W.s.bld.length)G.bld('coop',-18,2);st(20);W.save();T();%s;const o=[];for(let i=0;i<3;i++){st(20);W.save();o.push(T()||'cisza',L())}return o.join(' | ')})()"%s))
    print('\n'.join(q("__k.SCH.journal().slice(-9)"))); b.close()
