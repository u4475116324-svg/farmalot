# stawianie na zaoranej ziemi i na uprawie (z ostrzeżeniem)
import os
from playwright.sync_api import sync_playwright
os.makedirs('obrazy',exist_ok=True)
with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist'])
    g=b.new_page(viewport={'width':393,'height':760}); g.route('**/fonts.g*/**',lambda r:r.abort()); g.on('pageerror',lambda e:print('ERR',str(e)[:900])); g.add_init_script('window.__manual=1;window.__stara=1'); g.goto('http://localhost:8099/index.html',wait_until='load'); g.wait_for_function('window.__k'); g.evaluate(open('pomoc/g0.js').read()+';0')
    H=open('ladunki.py').read(); H=H[H.index('g.evaluate("""')+14:]; H=H[:H.index('""")')]; g.evaluate(H); q=g.evaluate
    q("window.PO=(c)=>{for(let x=-3;x<4;x++)for(let z=1;z<6;z++)W.C.set(x+','+z,{t:'plot',c:c&&x>0?c:null,g:.5,w:0,q:.5,r:0});W.dirty=1};window.TO=()=>{const e=document.getElementById('toast');const t=e.textContent;return t};window.MS=()=>{__k.draw();return document.getElementById('mt').textContent+' '+document.getElementById('ms').textContent};window.CNT=()=>JSON.stringify([...W.C.values()].reduce((o,p)=>{const k=p.t==='plot'?(p.c||'pusta'):p.t;o[k]=(o[k]||0)+1;return o},{}));0")
    M="(()=>{const e=document.getElementById('main');for(const t of ['pointerdown','pointerup'])e.dispatchEvent(new PointerEvent(t,{pointerId:1,bubbles:true}));st(3)})()"
    print('puste grządki, kurnik:',q("(()=>{N0();PO();W.s.plans={coop:1};at(0,.2,0);W.setBuild(1);W.sel='P:coop';W.point(0,3);st(4);const o=[MS(),W.okPut];%s;o.push(JSON.stringify(W.s.bld.map(b=>[b.t,b.x,b.z])),CNT());return o.join(' ; ')})()"%M))
    print('na uprawie, kurnik:',q("(()=>{N0();PO('carrot');W.s.plans={coop:1};at(0,.2,0);W.setBuild(1);W.sel='P:coop';W.point(1,3);st(4);const o=[MS()];%s;o.push(W.s.bld.length,TO());return o.join(' ; ')})()"%M)); q("__k.goal().zoom=1.6;st(20);__k.draw();__k.draw();__k.draw()"); g.screenshot(path='obrazy/np.png')
    print('  drugie naciśnięcie:',q("(()=>{%s;return JSON.stringify(W.s.bld.map(b=>[b.t,b.x,b.z]))+' '+CNT()})()"%M))
    print('płot i skrzynia:',q("(()=>{N0();PO('corn');W.s.inv={fence:5,chest:2,brama:1};at(0,.2,0);W.setBuild(1);W.sel='C:fence';W.point(-1.5,2.5);st(3);const o=[];%s;o.push(CNT());W.point(1.5,2.5);st(3);%s;o.push('raz '+CNT());%s;o.push('dwa '+CNT());W.sel='C:chest';W.point(2.5,3.5);st(3);%s;W.point(3.5,3.5);st(3);%s;o.push('inne miejsce pyta od nowa '+CNT());return o.join(' ; ')})()"%(M,M,M,M,M)))
    q("(()=>{W.point(2.5,4.5);W.sel='C:fence';st(3)})()"); g.locator('#main').dispatch_event('pointerdown',{'pointerId':1}); g.wait_for_timeout(1200); q("st(3)"); print('przytrzymany przycisk nie niszczy:',q("CNT()")); g.locator('#main').dispatch_event('pointerup',{'pointerId':1})
    print('ścieżka omija uprawy:',q("(()=>{N0();PO('corn');W.send('path','sc_zwir',-3,3,3,3,1);st(2);return CNT()})()"),'oranie zajętej:',q("(()=>{N0();PO();W.send('till',0,3);return CNT()})()"))
    b.close()
