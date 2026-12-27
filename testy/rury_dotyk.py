# układanie i wykopywanie rur dotykiem na telefonie, także pod uprawami i gdy palec trafi obok
import os
from playwright.sync_api import sync_playwright
os.makedirs('obrazy',exist_ok=True)
with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--use-angle=swiftshader','--enable-unsafe-swiftshader'])
    c=b.new_context(viewport={'width':393,'height':760},has_touch=True,is_mobile=True); g=c.new_page(); g.route('**/fonts.g*/**',lambda r:r.abort()); g.on('pageerror',lambda e:print('ERR',str(e)[:900])); g.add_init_script('window.__manual=1;window.__stara=1'); g.goto('http://localhost:8099/index.html',wait_until='load'); g.wait_for_function('window.__k'); g.evaluate(open('pomoc/g0.js').read()+';0')
    H=open('ladunki.py').read(); H=H[H.index('g.evaluate("""')+14:]; H=H[:H.index('""")')]; g.evaluate(H); q=g.evaluate; shot=lambda n:(q("__k.draw();__k.draw();__k.draw()"),g.screenshot(path=f'obrazy/zz{n}.png'))
    S="JSON.stringify([W.sel,W.tc0,W.bpt&&W.bpt.map(v=>+v.toFixed(1)),W.pA,W.okPut,W.NT.size,W.s.inv,document.getElementById('a2t').textContent,document.getElementById('mt').textContent,W.mark.visible])"
    def go(): g.wait_for_timeout(120); q("st(3);__k.draw()")
    q("(()=>{N0();W.s.inv={rura:30,kabel:30,fence:4};at(0,1,0);__k.goal().zoom=1.6;st(30)})()"); go()
    g.touchscreen.tap(730-393,600); go(); print('budowanie',q(S))
    t=q("[...document.querySelectorAll('#kitL button')].map(b=>{const r=b.getBoundingClientRect();return [b.title||b.ariaLabel||b.textContent,r.x|0,r.y|0,r.width|0]})"); print(t)
    g.touchscreen.tap(336,490); go(); print('wybrana',q(S)); shot(0)
    g.touchscreen.tap(130,300); go(); print('tap A',q(S)); shot(1); g.touchscreen.tap(332,695); go(); print('Odtąd',q(S))
    g.touchscreen.tap(250,250); go(); print('tap B',q(S)); shot(2); g.touchscreen.tap(332,695); go(); print('Dotąd',q(S)); shot(3)
    g.touchscreen.tap(200,275); go(); print('tap rura',q(S)); shot(4); g.touchscreen.tap(258,634); go(); print('Wykop',q(S)); shot(5)
    # rura pod polem i ścieżką, wybrany płot, palec obok rury
    q("(()=>{for(let i=-4;i<4;i++)for(let j=-4;j<4;j++)if(i||j)W.C.set(i+','+j,i<2?{t:'plot',c:'corn',g:.5,w:9,q:.5}:{t:'sc_zwir',r:0});W.dirty=1;W.send('net','rura',-3,-2,3,-2);W.sel='C:fence';W.bpt=null;at(0,1,0);st(6)})()"); go(); print('pod polem, przed',q(S))
    for x,y in ((250,215),(170,250),(120,300)):
        g.touchscreen.tap(x,y); go(); print('  tap',x,y,q(S),q("JSON.stringify(W.digAt())"))
        if q("!!W.digAt()"): break
    shot(6); n=q("[...W.C.values()].filter(p=>p.t==='plot').length"); g.touchscreen.tap(258,634); go(); print('Wykop',q(S),'grządek',n,'->',q("[...W.C.values()].filter(p=>p.t==='plot').length")); shot(7)
    b.close()
