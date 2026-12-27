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
    q(A,G); print(q(A,"(()=>{const W=__k.W;W.C.clear();W.dirty=true;W.s.ani.length=0;Object.assign(W.s.tools,{rope:9,saddle2:1});window.H=G.ani('horse',-6,0);window.L=[G.ani('cow',-7,1.6),G.ani('sheep',-5,1.8)];for(const a of W.s.ani){a.T=1;a.w=90;a.tx=a.x;a.tz=a.z}W.tx('a','s');return JSON.stringify([H,L])})()")); B.wait_for_timeout(1500)
    H=q(A,'H'); C1,S1=q(A,'L')
    q(B,"__k.W.me.G.position.set(-6,0,1)"); B.wait_for_timeout(700)
    for c in (f"'saddle',{H}",f"'rope',{C1}",f"'tack',{H}",f"'rope',{S1}"): q(B,f"__k.W.send({c})"); B.wait_for_timeout(700)
    ST="JSON.stringify(__k.W.s.ani.map(a=>[a.k,a.sd,a.rope,a.ride,+a.x.toFixed(1),+a.z.toFixed(1)]))"
    print('gosp',q(A,ST)); print('gość',q(B,ST)); print('przyciski gościa',q(B,"(()=>{const W=__k.W;return [W.act&&W.act.label,W.act2&&W.act2.label].join()})()"))
    q(B,f"__k.W.send('ride',{H})"); B.wait_for_timeout(900); print('konno z liną:',q(B,"[!!__k.W.mount(),__k.W.act&&__k.W.act.label]")); q(B,f"__k.W.send('tack',{H})"); B.wait_for_timeout(700)
    q(B,"(()=>{const W=__k.W,r=W.runMe.bind(W);let t=0;W.runMe=(dt,q)=>{t+=dt;W.vx=t<2.5?4.7:0;W.vz=0;r(dt,q)}})()"); B.wait_for_timeout(5000); print('po jeździe gosp',q(A,ST)); print('gość',q(B,ST)); B.screenshot(path='obrazy/sl.png')
    q(B,"__k.W.send('unride',%d)"%H); B.wait_for_timeout(800); print('po zejściu',q(A,ST)); print('błędy',err); b.close()
