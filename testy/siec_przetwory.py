# przetwórstwo w dwójkę: gość miele u gospodarza, obaj widzą to samo, gospodarz widzi jego pozę; na swojej wyspie gość bierze ze swoich zapasów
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
    A=page('A','Marek',0); go(A,'Mlynarze','kapusta7',True,False); A.wait_for_timeout(4500)
    C="(()=>{const W=__k.W;return JSON.stringify([['zarna',W.cell(2,3)],W.s.goods,W.v.goods,[...W.O.values()].map(o=>[o.act,o.tool]),W.me.act])})()"
    q(A,"(()=>{const W=__k.W;W.C.set('2,3',{t:'zarna',r:0});W.tc(2,3);W.dirty=1;W.s.goods.wheat=30;W.s.goods.apple=2;W.tx('s');W.me.G.position.set(6,0,8)})()")
    B=page('B','Ola',2); go(B,'Mlynarze','kapusta7',role=None); print('Ola w pokoju',until(B,"__k.net.mode==='g'&&!__k.W.auth")); B.wait_for_timeout(1500)
    put(B,2.5,4.6,0,-1); print('przycisk',act(B)); q(B,"__k.W.begin(__k.W.act)"); B.wait_for_timeout(300); print('okno',q(B,"[document.querySelector('#prz').hidden,[...document.querySelectorAll('#przL .one1')].map(b=>b.textContent)].join()"))
    q(B,"document.querySelectorAll('#przL .one1')[1].click()"); B.wait_for_timeout(2600); print('w trakcie A',q(A,C)); print('w trakcie B',q(B,C))
    print('w dwójkę: gospodarz też kręci',q(A,"(()=>{__k.W.me.G.position.set(1.2,0,4.6);__k.W.look=2.4;return 0})()")); A.wait_for_timeout(400); print(act(A)); q(A,"__k.W.begin(__k.W.act)"); print('zmielone po',until(A,"!(__k.W.C.get('2,3').bn>0)",40)); A.wait_for_timeout(1500); print('koniec A',q(A,C)); print('koniec B',q(B,C))
    q(A,"(()=>{const W=__k.W;W.C.set('6,3',{t:'piec',r:0});W.tc(6,3);W.dirty=1;W.s.mat.wood=3;W.tx('s')})()"); B.wait_for_timeout(1000)
    q(B,"(()=>{const W=__k.W;W.me.G.position.set(6.5,0,4.6);W.look=3.14;W.brewNow(6,3,'bread',2)})()"); B.wait_for_timeout(700); print('gospodarz widzi pozę Oli',q(A,"JSON.stringify([...__k.W.O.values()].map(o=>[o.act,o.tool]))")); B.wait_for_timeout(1500)
    print('piec B',q(B,"JSON.stringify(__k.W.cell(6,3))"),'upieczone po',until(B,"__k.W.C.get('6,3').rd>0",70)); B.wait_for_timeout(1600); print('napis u Oli',q(B,"JSON.stringify(__k.W.done1)")); q(B,"__k.W.send('fetch',6,3)"); B.wait_for_timeout(900); print('chleb',q(A,"__k.W.s.goods.bread"),q(B,"__k.W.v.goods.bread"))
    q(B,"__k.W.send('snack','bread')"); B.wait_for_timeout(900); print('najedzona Ola',q(B,"(__k.W.mood-__k.W.t).toFixed(0)"),'Marek',q(A,"((__k.W.mood||0)-__k.W.t).toFixed(0)"),q(A,"__k.W.s.goods.bread"))
    print('błędy',err[:6]); b.close()
