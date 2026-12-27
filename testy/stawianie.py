# stawianie: palec przesuwa budynek, przycisk stawia; na komputerze kursor i lewy przycisk myszy
import os
from playwright.sync_api import sync_playwright
os.makedirs('obrazy',exist_ok=True)
with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist'])
    for name,touch,vw,vh in (('tel',True,393,760),('pc',False,1100,720)):
        c=b.new_context(viewport={'width':vw,'height':vh},has_touch=touch,is_mobile=touch); g=c.new_page(); g.route('**/fonts.g*/**',lambda r:r.abort()); g.on('pageerror',lambda e:print('ERR',str(e)[:900])); g.add_init_script('window.__manual=1;window.__stara=1'); g.goto('http://localhost:8099/index.html',wait_until='load'); g.wait_for_function('window.__k'); g.evaluate(open('pomoc/g0.js').read()+';0')
        H=open('ladunki.py').read(); H=H[H.index('g.evaluate("""')+14:]; H=H[:H.index('""")')]; g.evaluate(H); q=g.evaluate
        cdp=c.new_cdp_session(g)
        def drag(x0,y0,x1,y1,n=8,up=True):
            if touch:
                cdp.send('Input.dispatchTouchEvent',{'type':'touchStart','touchPoints':[{'x':x0,'y':y0}]})
                for i in range(1,n+1): cdp.send('Input.dispatchTouchEvent',{'type':'touchMove','touchPoints':[{'x':x0+(x1-x0)*i/n,'y':y0+(y1-y0)*i/n}]})
                cdp.send('Input.dispatchTouchEvent',{'type':'touchEnd','touchPoints':[]})
        S="JSON.stringify([W.tc0,W.okPut,W.bpt&&W.bpt.map(v=>+v.toFixed(1)),W.s.bld.map(b=>b.t+b.x+','+b.z),[...W.C.keys()].join(' '),document.getElementById('mt').textContent])"
        q("(()=>{N0();W.s.plans={coop:1};W.s.inv={fence:9,sc_zwir:9};at(0,4,3.14);__k.goal().zoom=1.2;st(30);W.setBuild(1);W.sel='P:coop';st(6);__k.draw()})()"); print(name,'start',q(S)); g.screenshot(path=f'obrazy/sw{name}0.png')
        if touch:
            yaw=q("__k.goal().yaw"); drag(300,250,200,330); q("st(3);__k.draw()"); print(' po przesunięciu',q(S),'kamera bez zmian',yaw==q("__k.goal().yaw")); g.screenshot(path=f'obrazy/sw{name}1.png')
            drag(90,560,90,480); q("st(3)"); print(' przeciąganie nad gałką',q(S),q("W.vx.toFixed(1)"))
            g.locator('#main').dispatch_event('pointerdown',{'pointerId':1}); g.locator('#main').dispatch_event('pointerup',{'pointerId':1}); q("st(3)"); print(' przycisk',q(S))
            q("(()=>{W.setBuild(1);W.sel='C:fence';st(3)})()"); g.touchscreen.tap(250,300); q("st(3)"); print(' stuknięcie tylko wskazuje',q(S)); g.locator('#main').dispatch_event('pointerdown',{'pointerId':1}); g.locator('#main').dispatch_event('pointerup',{'pointerId':1}); q("st(3)"); print(' płot',q(S))
            q("(()=>{W.sel='Q:sc_zwir';st(3)})()"); [ (g.touchscreen.tap(x,y),q("st(3)"),g.locator('#main').dispatch_event('pointerdown',{'pointerId':1}),g.locator('#main').dispatch_event('pointerup',{'pointerId':1}),q("st(3)")) for x,y in ((150,250),(260,210)) ]; print(' ścieżka',q("[...W.C.values()].filter(p=>p.t.startsWith('sc_')).length"))
        else:
            g.mouse.move(620,300); q("st(3);__k.draw()"); print(' kursor',q(S)); g.mouse.move(420,420); q("st(3);__k.draw()"); print(' kursor',q(S)); g.screenshot(path=f'obrazy/sw{name}1.png')
            g.keyboard.press('r'); q("st(3)"); g.mouse.down(); g.mouse.up(); q("st(3)"); print(' klik',q(S),'budowanie',q("!!W.build"))
            q("(()=>{W.setBuild(1);W.sel='C:fence';st(3)})()")
            for x in (600,640,680): g.mouse.move(x,300); q("st(3)"); g.mouse.down(); g.mouse.up(); q("st(3)")
            print(' trzy płoty',q(S)); g.mouse.down(button='right'); g.mouse.up(button='right'); print(' prawy kończy',q("!!W.build"))
        # worek w rękach: palec przesuwa kratkę, kamera stoi; mysz wskazuje i odkłada
        q("(()=>{N0();const b=W.addLoad({ty:'sack',l:[['goods','wheat',20,.6]]},5,5);b.on='p'+W.myId;at(.5,.4,0);__k.goal().zoom=1.4;st(30);__k.draw()})()"); A="W.act.label+' '+W.act.x+','+W.act.z"; print(' worek start',q(A))
        if touch:
            yaw=q("__k.goal().yaw"); drag(300,250,250,330); q("st(3)"); print('  palec',q(A),'kamera bez zmian',yaw==q("__k.goal().yaw")); g.screenshot(path='obrazy/swW.png'); g.touchscreen.tap(140,330); q("st(3)"); print('  stuknięcie',q(A)); g.locator('#main').dispatch_event('pointerdown',{'pointerId':1}); g.locator('#main').dispatch_event('pointerup',{'pointerId':1}); q("st(14)")
        else:
            g.mouse.move(640,420); q("st(3)"); print('  kursor',q(A)); g.mouse.move(560,470); q("st(3)"); print('  kursor',q(A)); g.mouse.down(); g.mouse.up(); q("st(14)")
        print('  leży',q("JSON.stringify(W.s.bags.map(b=>[b.x,b.z,b.on]))"))
        c.close()
    b.close()
