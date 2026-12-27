# silos i wywrotka w pokoju: gość wsypuje do silosa gospodarza, obaj widzą załadunek statku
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
    go(B,'Wiejska Ekipa','kapusta7',role='r'); print('Ola w pokoju',until(B,"__k.net.mode==='g'&&!__k.W.auth"),'port',q(B,"__k.W.me.G.position.toArray().map(v=>+v.toFixed(1)).join()"),'miała',n0)
    q(A,G); print(q(A,"(()=>{const W=__k.W;for(const k of [...W.C.keys()]){const [x,z]=k.split(',').map(Number);if(x>-14&&x<16&&z>-14&&z<15)W.C.delete(k)}W.dirty=true;W.s.bld.push({i:W.s.nid++,t:'silo',x:11,z:-4,r:0,s:4,m:{},w:0});window.SI=W.s.nid-1;window.TR=G.veh('tractor',4,-.8,-1.57);window.TP=G.veh('tipper',7.2,-.8,-1.57);W.veh(TR).h=TP;W.veh(TP).bk={k:'wheat',n:200,q:.6};W.tx('b','v','s');return [SI,TR,TP]})()")); B.wait_for_timeout(2500)
    SI,TR,TP=q(A,'[SI,TR,TP]'); q(B,"(()=>{const p=__k.W.me.G.position;p.x=4;p.z=.6})()"); B.wait_for_timeout(700); q(B,f"__k.W.send('in',{TR})"); B.wait_for_timeout(1000)
    q(B,"window.GO=[0,0];{const W=__k.W,r=W.runMe.bind(W);W.runMe=(dt,q)=>{W.vx=GO[0];W.vz=GO[1];r(dt,q)}}0")
    # cofa, aż tył wywrotki stanie nad kratą
    q(B,"GO=[2.2,0]"); r=until(B,"__k.W.act&&__k.W.act.label==='Do silosa'",6); q(B,"GO=[0,0]"); B.wait_for_timeout(900); print('cofnął po',r,q(B,"JSON.stringify([__k.W.act.label,__k.W.act.sub])"),q(A,"JSON.stringify(__k.W.s.veh.map(v=>[v.t,+v.x.toFixed(1),+v.z.toFixed(1),+v.r.toFixed(2)]))"))
    q(B,"__k.W.begin(__k.W.act)"); B.wait_for_timeout(1900); q(B,"__k.draw()"); B.screenshot(path='obrazy/ss1.png'); B.wait_for_timeout(1500)
    print('silos u gosp',q(A,f"JSON.stringify([__k.W.s.bld.find(b=>b.i===SI).st,__k.W.veh({TP}).bk])"),'u gościa',q(B,f"JSON.stringify([__k.W.s.bld.find(b=>b.i==={SI}).st,__k.W.veh({TP}).bk])"))
    print('pomocnik zamawia:',q(B,f"String(__k.W.send('bulk',{SI},'*'))"),q(B,"document.querySelector('#toast').textContent")); q(A,"__k.W.ship.st='away';__k.W.s.order=null;__k.W.s.pal=[];__k.W.send('bulk',SI,'*');0"); B.wait_for_timeout(16500)
    for g in (A,B): print(q(g,"JSON.stringify([__k.W.ship.st,+(__k.W.ship.ld||0).toFixed(2),+(__k.W.ship.bm||0).toFixed(2),__k.W.s.blk&&__k.W.s.blk.n,__k.W.s.coins])"))
    q(B,"(()=>{__k.W.me.G.position.set(15,0,1);for(let i=0;i<10;i++)__k.step(.016);__k.draw()})()"); B.screenshot(path='obrazy/ss2.png'); B.wait_for_timeout(9000)
    for g in (A,B): print(q(g,"JSON.stringify([__k.W.ship.st,+(__k.W.ship.ld||0).toFixed(2),+(__k.W.ship.bm||0).toFixed(2),__k.W.s.blk&&__k.W.s.blk.n,__k.W.s.coins])"))
    print('błędy',err); b.close()
