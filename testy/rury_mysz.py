# rury na komputerze: kursor pokazuje odcinek na żółto, lewy albo prawy przycisk myszy go wykopuje, także pod polem
import os
from playwright.sync_api import sync_playwright
os.makedirs('obrazy',exist_ok=True)
with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--use-angle=swiftshader','--enable-unsafe-swiftshader'])
    g=b.new_page(viewport={'width':1100,'height':720}); g.route('**/fonts.g*/**',lambda r:r.abort()); g.on('pageerror',lambda e:print('ERR',str(e)[:900])); g.add_init_script('window.__manual=1;window.__stara=1'); g.goto('http://localhost:8099/index.html',wait_until='load'); g.wait_for_function('window.__k'); g.evaluate(open('pomoc/g0.js').read()+';0')
    H=open('ladunki.py').read(); H=H[H.index('g.evaluate("""')+14:]; H=H[:H.index('""")')]; g.evaluate(H); q=g.evaluate
    S="JSON.stringify([W.build,W.sel,W.tc0,W.pA,W.digAt&&W.digAt(),W.NT.size,W.s.inv,document.getElementById('mt').textContent,document.getElementById('kitN').textContent])"
    def go(): g.wait_for_timeout(120); q("st(3);__k.draw()")
    def field(sel): q("(()=>{N0();W.s.inv={rura:30,kabel:30,fence:4};for(let i=-4;i<2;i++)for(let j=-4;j<4;j++)if(i||j)W.C.set(i+','+j,{t:'plot',c:'corn',g:.5,w:9,q:.5});W.dirty=1;at(0,1.4,0);__k.goal().zoom=1.6;W.send('net','rura',-3,-2,3,-2);st(30);W.setBuild(1);W.sel='%s';st(3)})()"%sel); go()
    def over():
        for y in range(150,420,8):
            for x in (500,540):
                g.mouse.move(x,y); g.wait_for_timeout(15); q("st(1)")
                if q("!!W.digAt()"): go(); return x,y
    for sel,btn in (('Q:rura','left'),('Q:rura','right'),('C:fence','right'),('Q:kabel','right')):
        field(sel); print(sel,btn,'| najechanie',over(),q(S))
        if sel=='Q:rura' and btn=='left': g.screenshot(path='obrazy/mysz.png')
        n=q("[...W.C.values()].filter(p=>p.t==='plot').length")
        x=over()
        if x: g.mouse.move(*x); go(); g.mouse.click(*x,button=btn); go()
        print('   po kliknięciu',q(S),'grządek',n,'->',q("[...W.C.values()].filter(p=>p.t==='plot').length"))
    # układanie od rury: zaczyna się obok i łączy
    field('Q:rura'); x=over(); g.mouse.move(x[0],x[1]+70); go(); print('obok:',q(S)); g.mouse.click(x[0],x[1]+70); go(); print('początek:',q(S)); g.mouse.click(x[0],x[1]+70,button='right'); go(); print('prawy kasuje początek:',q(S))
    g.mouse.click(x[0],x[1]+70); go(); g.mouse.move(x[0]-150,x[1]+100); go(); g.mouse.dblclick(x[0]-150,x[1]+100); go(); print('podwójne kliknięcie na końcu:',q(S))
    print('tu leży:',q("W.NT.size")); g.mouse.click(x[0]+200,x[1]+320,button='right'); go(); print('prawy na pustym kończy:',q("W.build"))
    b.close()
