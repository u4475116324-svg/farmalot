# błoto w dwie osoby: gość zakopuje kombajn, gospodarz wyciąga go ciągnikiem na linie, a gość siedzi w środku i jedzie razem z maszyną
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
        g.add_init_script('window.__manual=1;'+('window.__stara=1;')+'try{localStorage.setItem("kepa-ja",JSON.stringify({n:"%s",c:%d}))}catch(e){}'%(name,col)); g.goto('http://localhost:8099/index.html'+hash); g.wait_for_function('window.__k',timeout=20000); g.evaluate(play+';0')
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
    ROLE=__import__('sys').argv[1] if len(__import__('sys').argv)>1 else 'd'
    A=page('A','Marek',0); go(A,'Wiejska Ekipa','kapusta7',True,False); A.wait_for_timeout(4500); q(A,"__k.W.s.coins=500;__k.W.tx('s');0")
    B=page('B','Ola',2); q(B,G); q(B,"(()=>{const W=__k.W;W.s.coins=333;W.s.goods.beet=5;for(let i=0;i<4;i++)W.C.set((3+i)+',3',{t:'plot',c:'cabbage',g:1,w:0,q:.5,r:0});for(let i=0;i<6;i++)for(let j=0;j<6;j++)W.C.delete((2+i)+','+(-14+j));G.bld('coop',2,-14);G.bld('studnia',6,8);G.ani('sheep',2,8,{f:undefined});W.save();return W.C.size+' '+W.s.ani.length})()"); n0=json.loads(q(B,"JSON.stringify([[...__k.W.C.keys()].length,__k.W.s.ani.length])"))
    go(B,'Wiejska Ekipa','kapusta7',role=ROLE); print('Ola w pokoju',until(B,"__k.net.mode==='g'&&!__k.W.auth"),'port',q(B,"__k.W.me.G.position.toArray().map(v=>+v.toFixed(1)).join()"),'miała',n0)
    B.wait_for_timeout(9000 if ROLE=='d' else 1500); q(A,G)

    WET="(()=>{const W=__k.W,f=Object.getPrototypeOf(W).runSoak;W.runSoak=function(dt){this.soak=1;this.ice=false;this.skT=9;f.call(this,dt)};window.gas=(vx,vz,ms,stop)=>new Promise(r=>{const o=W.runDrive;W.runDrive=function(d,t,v){this.vx=vx;this.vz=vz;return o.call(this,d,t,v)};const e=()=>{W.runDrive=o;W.vx=W.vz=0;r(1)};const T=performance.now(),k=setInterval(()=>{if(performance.now()-T>ms||(stop&&stop())){clearInterval(k);e()}},50)})})()"
    q(A,WET); q(B,WET)
    ids=json.loads(q(A,"(()=>{const W=__k.W;W.s.veh.length=0;for(let i=-12;i<12;i++)for(let j=-6;j<6;j++)W.C.delete(i+','+j);W.dirty=1;W.s.tools.rope=1;const c=G.veh('combine',-8,0,Math.PI/2),t=G.veh('tractor',-8,-4,Math.PI/2);W.tx('v','c','s');return JSON.stringify(W.s.veh.map(v=>v.i))})()"))
    S="JSON.stringify(__k.W.s.veh.map(v=>{const g=__k.W.VV.get(v.i).G.position;return [v.t,v.dr?'kierowca':'-',+g.x.toFixed(1),+g.z.toFixed(1),v.mk||0,v.ln||0]}))"
    ME="__k.W.me.G.position.toArray().map(v=>+v.toFixed(1)).join()"
    q(B,"(()=>{const p=__k.W.me.G.position;p.x=-8;p.z=2})()"); B.wait_for_timeout(700); q(B,"__k.W.send('in',%d)"%ids[0]); B.wait_for_timeout(900)
    B.evaluate("gas(4.7,0,12000,()=>__k.W.drv()&&__k.W.drv().mk>0)"); B.wait_for_timeout(900)
    print('gość zakopany: u gościa',q(B,S),'\n  u gosp',q(A,S))
    x=q(B,"__k.W.me.G.position.x")
    q(A,"(()=>{const v=__k.W.veh(%d);v.x=%f+5.4;v.z=0;const p=__k.W.me.G.position;p.x=v.x;p.z=1.8;__k.W.tx('v')})()"%(ids[1],x)); A.wait_for_timeout(500); q(A,"__k.W.send('in',%d)"%ids[1]); A.wait_for_timeout(700)
    print('gosp w ciągniku:',act(A)); q(A,"__k.W.send(...__k.W.act.cmd)"); A.wait_for_timeout(700)
    A.evaluate("gas(4.7,0,7000)"); B.wait_for_timeout(900)
    print('po ciągnięciu: u gościa',q(B,S),'gość',q(B,ME),'\n  u gosp',q(A,S))
    q(A,"__k.W.send('unln',%d)"%ids[1]); B.wait_for_timeout(800); x=q(B,"__k.W.me.G.position.x"); B.evaluate("gas(-4.7,0,2500)"); B.wait_for_timeout(800); print('odczepiony, gość rusza sam:',round(x-q(B,"__k.W.me.G.position.x"),1),'m; u gosp',q(A,S))
    print('błędy',err); b.close()
