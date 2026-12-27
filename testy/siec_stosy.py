# gość na swojej wyspie przy brzegu: pcha worek, układa stos, stawia drabinę i wchodzi po niej; gospodarz widzi to samo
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

    BAG="JSON.stringify(__k.W.s.bags.filter(b=>b.f||1).map(b=>[b.ty,b.l.map(e=>e[1]+e[2]).join(),+b.x.toFixed(1),+b.z.toFixed(1),+(b.y||0).toFixed(1),b.o||0,b.a||0,b.on?'w rękach':0]))"
    q(A,"(()=>{const W=__k.W,D=[...W.docks.values()][0],x=D.x,z=D.z;for(let i=-8;i<9;i++)for(let j=-8;j<9;j++)W.C.delete((x+i)+','+(z+j));W.dirty=1;for(const [dx,dz,n,k] of [[0,3,20,'corn'],[4,3,12,'wheat'],[4.1,4,5,'corn'],[5,4,20,'beet']])W.addLoad({ty:'sack',l:[['goods',k,n,.6]]},x+dx,z+dz);W.addLadder(x-3,z+2,0);W.tx('g','c')})()"); B.wait_for_timeout(1500)
    X,Z=json.loads(q(B,"(()=>{const D=__k.W.docks.get(__k.W.myId);return JSON.stringify([D.x,D.z])})()")); print('start',q(B,BAG))
    KEY="([k,ms])=>new Promise(r=>{const W=__k.W,o=W.runMe;W.runMe=function(d,t){this.vx=k[0];this.vz=k[1];return o.call(this,d,t)};setTimeout(()=>{W.runMe=o;W.vx=W.vz=0;r(1)},ms)})"
    put(B,X,Z+1.6,0,1); B.evaluate(KEY,[[0,2.5],1500]); B.wait_for_timeout(900); print('gość pcha: u gościa',q(B,BAG)); print('           u gosp ',q(A,BAG),q(B,"[__k.W.me.G.position.x,__k.W.me.G.position.z].map(v=>v.toFixed(1)).join()"))
    def do(): 
        t=act(B); q(B,"(()=>{const W=__k.W;if(W.act)W.send(...W.act.cmd)})()"); B.wait_for_timeout(900); return t
    ids=json.loads(q(B,"JSON.stringify(__k.W.s.bags.filter(b=>b.ty==='sack').slice(1).map(b=>b.i))")); o=[]
    for i in ids:
        q(B,"(i=>{const W=__k.W,b=W.s.bags.find(b=>b.i===i);if(b){W.me.G.position.x=b.x;W.me.G.position.z=b.z+1.2}})(%d)"%i); B.wait_for_timeout(700); q(B,"__k.W.send('bag',%d)"%i); B.wait_for_timeout(700); put(B,X-1,Z-4,0,-1); B.wait_for_timeout(700); o.append(do())
    print('stos',o); print('u gościa',q(B,BAG)); print('u gosp  ',q(A,BAG))
    q(B,"(()=>{const W=__k.W,b=W.s.bags.find(b=>b.ty==='lad');W.me.G.position.x=b.x;W.me.G.position.z=b.z-1.3;window.LI=b.i})()"); B.wait_for_timeout(800); q(B,"__k.W.send('bag',LI)"); B.wait_for_timeout(800); put(B,X-1,Z-2.4,0,-1); print('drabina',do()); B.evaluate(KEY,[[0,-2],3500]); B.wait_for_timeout(500); print('gość na',q(B,"__k.W.jy.toFixed(2)"),'widziany przez gosp',q(A,"[...__k.W.O.values()][0].G.position.y.toFixed(2)")); print(q(A,BAG))
    print('błędy',err); b.close()
