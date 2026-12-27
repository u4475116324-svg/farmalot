# gość na swojej wyspie przy brzegu układa kable i rury; obie strony widzą te same sieci, a instalacja wraca z nim do domu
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

    X,Z=json.loads(q(B,"(()=>{const D=__k.W.docks.get(__k.W.myId);return JSON.stringify([D.x,D.z])})()"))
    q(A,"(()=>{const W=__k.W,D=[...W.docks.values()][0],x=D.x,z=D.z;for(let i=-8;i<9;i++)for(let j=-8;j<9;j++)W.C.delete((x+i)+','+(z+j));for(const [t,i,j] of [['turbine',-4,0],['aku',-4,1],['arm',3,0],['zbiornik',-4,5],['sprinkler',3,5],['plot',4,5]])W.C.set((x+i)+','+(z+j),{t,r:0,...(t==='aku'?{e:900}:t==='zbiornik'?{e:300}:{})});D.s.inv.kabel=20;D.s.inv.rura=20;W.dirty=1;W.tx('g','c','s','d')})()"); B.wait_for_timeout(2500)
    I="([x,z])=>{const i=__k.W.netInfo(x,z);return i&&i.join(': ')}"
    print('przed',B.evaluate(I,[X+3,Z]),'|',B.evaluate(I,[X+3,Z+5]))
    own=q(B,"JSON.stringify(__k.W.docks.get(__k.W.myId).s.inv)")
    B.evaluate("([x,z])=>{__k.W.send('net','kabel',x-3,z,x+2,z);__k.W.send('net','rura',x-3,z+5,x+2,z+5)}",[X,Z]); B.wait_for_timeout(3500)
    print('torba gościa',own,'->',q(B,"JSON.stringify(__k.W.docks.get(__k.W.myId).s.inv)"))
    for g,n in ((B,'gość'),(A,'gosp')): print(n,g.evaluate(I,[X+3,Z]),'|',g.evaluate(I,[X+3,Z+5]),'| kratek',q(g,"__k.W.NT.size"))
    print('gospodarz nie zapisuje cudzej instalacji:',q(A,"JSON.stringify([__k.W.dump(false).nt.length/3,__k.W.dump(true).nt.length/3])"))
    B.evaluate("([x,z])=>__k.W.send('netoff','kabel',x,z)",[X,Z]); B.wait_for_timeout(1500); print('wykopany kabel',q(B,"__k.W.v.inv.kabel"),B.evaluate(I,[X+3,Z]))
    B.evaluate("([x,z])=>__k.W.send('net','kabel',x-3,z,x+2,z)",[X,Z]); B.wait_for_timeout(1500)
    B.wait_for_timeout(8000); B.close(); print('u gospodarza po odpłynięciu',until(A,"__k.W.NT.size===0",90),q(A,"JSON.stringify([...__k.W.docks.values()].map(d=>[d.n,d.on,d.out]))"))
    print('błędy',err); b.close()
