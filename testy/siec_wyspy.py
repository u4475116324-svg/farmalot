from playwright.sync_api import sync_playwright
import json
play=open('pomoc/play.js').read()
CFG="window.FARMALOT={pokoje:true,idGry:'test',maksGraczy:8,turn:[],relays:['ws://localhost:7777']};"
with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--disable-component-update','--disable-background-networking','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist','--disable-renderer-backgrounding','--disable-background-timer-throttling','--disable-features=WebRtcHideLocalIpsWithMdns'])
    err=[]
    def page(tag,name,col,hash=''):
        c=b.new_context(viewport={'width':412,'height':820},has_touch=True); g=c.new_page(); g.on('console',lambda m:err.append(tag+' '+m.text[:200]) if m.type=='error' and 'ERR_' not in m.text else None); g.on('pageerror',lambda e:err.append(tag+' '+str(e)[:500]))
        g.route('**/config.js*',lambda r:r.fulfill(body=CFG,content_type='text/javascript')); g.route('**/fonts.g*/**',lambda r:r.abort())
        g.add_init_script('window.__manual=1;window.__stara=1;try{localStorage.setItem("kepa-ja",JSON.stringify({n:"%s",c:%d}))}catch(e){}'%(name,col)); g.goto('http://localhost:8099/index.html'+hash); g.wait_for_function('window.__k',timeout=20000); g.evaluate(play+';0')
        g.evaluate("(()=>{let l=performance.now();setInterval(()=>{const t=performance.now();let d=Math.min(.4,(t-l)/1000);l=t;while(d>0){__k.step(Math.min(.04,d));d-=.04}},25)})()"); return g
    st=lambda g:g.evaluate("JSON.stringify([__k.net.mode,__k.W.auth,__k.W.C.size,[...__k.W.O.values()].map(p=>p.n),__k.net.msg||''])")
    def go(g,name,pw,host=False,listed=False,role=None):
        g.evaluate("__k.openSheet('crew')"); g.evaluate("([n,p,h,l,r])=>{const $=i=>document.getElementById(i);if(h){$('pH').click();if(l)$('rL').click()}$('rN').value=n;$('rP').value=p;if(r)$('ro_'+r).click();$('rGo').click()}",[name,pw,host,listed,role])
    TICK="(()=>{let l=performance.now();setInterval(()=>{const t=performance.now();let d=Math.min(.4,(t-l)/1000);l=t;while(d>0){__k.step(Math.min(.04,d));d-=.04}},25)})()"
    def rel(g): g.reload(); g.wait_for_function('window.__k',timeout=20000); g.evaluate(play+';0'); g.evaluate(TICK)
    def until(g,cond,s=60):
        for i in range(s*2):
            if g.evaluate(cond): return round(i/2,1)
            g.wait_for_timeout(500)
        return 'NIE'
    G=open('pomoc/g0.js').read()+';0'; q=lambda g,x:g.evaluate(x); act=lambda g:g.evaluate("(()=>{const W=__k.W;__k.step(.01);return W.act?W.act.label+' '+(W.act.sub||''):'-'})()")
    def put(g,x,z,lx,lz): g.evaluate("([x,z,a,b])=>{const p=__k.W.me.G.position;p.x=x;p.z=z;__k.W.look=Math.atan2(a,b)}",[x,z,lx,lz]); g.wait_for_timeout(500)
    INFO="JSON.stringify({docks:[...__k.W.docks.values()].map(d=>[d.n,d.x,d.z,+d.k.toFixed(2),d.on,d.out,d.s.coins,d.s.goods]),C:__k.W.C.size,ani:__k.W.s.ani.length,moje:__k.W.s.ani.filter(a=>a.f).length,monety:__k.W.s.coins,v:__k.W.v.coins})"
    A=page('A','Marek',0); go(A,'Wiejska Ekipa','kapusta7',True,False); A.wait_for_timeout(4500); q(A,"__k.W.s.coins=500;__k.W.tx('s');0")
    B=page('B','Ola',2); q(B,G); q(B,"(()=>{const W=__k.W;W.s.coins=333;W.s.goods.beet=5;for(let i=0;i<4;i++)W.C.set((3+i)+',3',{t:'plot',c:'cabbage',g:1,w:0,q:.5,r:0});G.bld('coop',2,-14);G.ani('sheep',2,8,{f:undefined});W.save();return W.C.size+' '+W.s.ani.length})()"); n0=json.loads(q(B,"JSON.stringify([[...__k.W.C.keys()].length,__k.W.s.ani.length])"))
    go(B,'Wiejska Ekipa','kapusta7',role='d'); print('Ola w pokoju',until(B,"__k.net.mode==='g'&&!__k.W.auth"),'port',q(B,"__k.W.me.G.position.toArray().map(v=>+v.toFixed(1)).join()"),'miała',n0)
    print('wyspa widoczna u gosp po',until(A,"__k.W.docks.size>0")); A.wait_for_timeout(4000); A.evaluate("(()=>{const D=[...__k.W.docks.values()][0];__k.W.me.G.position.set(D.x/2.3,0,D.z/2.3);__k.goal().zoom=.5;for(let i=0;i<20;i++)__k.step(.016);__k.draw()})()"); A.screenshot(path='obrazy/w1.png')
    print('zacumowana',until(A,"[...__k.W.docks.values()][0].on"),until(B,"[...__k.W.docks.values()][0].on")); B.wait_for_timeout(4500); print('A',q(A,INFO)); print('B',q(B,INFO)); print('strzałka',q(B,"__k.W.goal.t")); A.evaluate("(()=>{for(let i=0;i<30;i++)__k.step(.016);__k.draw()})()"); A.screenshot(path='obrazy/w2.png')
    D=json.loads(q(A,"JSON.stringify([...__k.W.docks.values()].map(d=>[d.x,d.z])[0])")); X,Z=D
    # Ola jako pomocnik u gospodarza
    put(B,13,9.1,0,-1); print('Skup gosp:',act(B)); q(B,"__k.press();__k.release()"); q(B,"__k.W.send('sells',[['carrot',1]])"); print('odmowa:',q(B,"document.getElementById('toast').textContent")); q(B,"__k.openSheet(null)")
    put(B,.5,2.9,0,-1); print('praca u gosp:',act(B)); q(B,"__k.press();__k.release()"); B.wait_for_timeout(4500); print('plon idzie do gosp:',q(A,"JSON.stringify([__k.W.s.goods,[...__k.W.docks.values()][0].s.goods])"))
    # Ola u siebie
    put(B,X+3.5,Z+4.4,0,-1); print('u siebie:',act(B),q(B,"document.getElementById('toast').textContent")); q(B,"__k.press();__k.release()"); B.wait_for_timeout(4500); print('plon idzie do Oli:',q(A,"JSON.stringify([__k.W.s.goods,[...__k.W.docks.values()][0].s.goods])"))
    put(B,X+13,Z+9.1,0,-1); print('własny Skup:',act(B),q(B,"__k.W.send('sells',[['beet',2]])")); B.wait_for_timeout(900); print('monety Oli/gosp:',q(B,"__k.W.v.coins"),q(A,"__k.W.s.coins")); B.evaluate("(()=>{__k.openSheet(null);for(let i=0;i<30;i++)__k.step(.016);__k.draw()})()"); B.screenshot(path='obrazy/w3.png')
    q(B,"__k.W.send('order',[['T:basket',1],['A:goat',1]])"); print('zamówienie Oli u gosp: statek',until(A,"__k.W.s.pal.filter(p=>p.f).length>=2",60),q(A,"JSON.stringify(__k.W.s.pal)")); put(B,18.2,3.3,-.3,-1); print(act(B)); q(B,"(()=>{for(const p of __k.W.s.pal)if(p.f)__k.W.send('unpack',p.i)})()"); B.wait_for_timeout(1200); print('po rozpakowaniu',q(A,"JSON.stringify([[...__k.W.docks.values()][0].s.tools,__k.W.s.tools,__k.W.s.ani.filter(a=>a.f).map(a=>a.k)])"))
    # gospodarz na wyspie Oli
    put(A,X+13,Z+9.1,0,-1); q(A,"__k.W.send('sells',[['beet',1]])"); print('gosp u Oli:',q(A,"document.getElementById('toast').textContent"),q(A,"__k.W.v.coins"))
    # partner
    q(A,"__k.W.grant([...__k.W.docks.keys()][0],'x',1)"); B.wait_for_timeout(700); put(B,13,9.1,0,-1); q(B,"__k.W.send('sells',[['carrot',1]])"); B.wait_for_timeout(700); print('partner sprzedał u gosp:',q(A,"JSON.stringify([__k.W.s.coins,__k.W.s.goods])"))
    # wyjście
    B.wait_for_timeout(1500); before=q(B,INFO); q(B,"__k.openSheet('crew')"); B.wait_for_timeout(300); q(B,"document.getElementById('ceGo').click()"); B.wait_for_timeout(700); print('Ola u siebie po wyjściu:',q(B,"JSON.stringify([__k.W.auth,__k.W.s.coins,__k.W.s.goods,__k.W.C.size,__k.W.s.ani.length,__k.W.s.bld.length,__k.W.s.tools,__k.W.s.ani.map(a=>a.k+':'+a.x.toFixed(0)+','+a.z.toFixed(0)).join(' ')])"))
    A.wait_for_timeout(1500); print('gosp przeniesiony do portu:',q(A,"__k.W.me.G.position.toArray().map(v=>+v.toFixed(1)).join()"),q(A,"document.getElementById('toast').textContent")); print('odpłynęła po',until(A,"__k.W.docks.size===0")); print('A po',q(A,INFO))
    s=q(A,"(()=>{const s=__k.W.dump(false);return JSON.stringify([s.ani.filter(a=>a.f).length,s.cells.length])})()"); print('zapis gosp',s)
    print('błędy',err[:6]); b.close()
