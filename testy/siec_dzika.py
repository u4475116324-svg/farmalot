# dzika wyspa gościa cumuje u gospodarza: bez domu na stałe, ze studnią z planu; drzewa, pnie i ścieżki u obu graczy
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
        g.add_init_script('window.__manual=1;'+('' if tag=='B' else 'window.__stara=1;')+'try{localStorage.setItem("kepa-ja",JSON.stringify({n:"%s",c:%d}))}catch(e){}'%(name,col)); g.goto('http://localhost:8099/index.html'+hash); g.wait_for_function('window.__k',timeout=20000); g.evaluate(play+';0')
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

    LOOK="(()=>{const W=__k.W,D=[...W.docks.values()][0];return JSON.stringify([D&&[D.dz,!!D.house,D.x,D.z],W.blds.map(b=>b.t+(b.f?'*':'')),W.wells.length,(W.s.logs||[]).map(e=>[e.n,!!e.f,+e.x.toFixed(0),+e.z.toFixed(0)]),[...W.C.values()].filter(p=>p.t.startsWith('sc_')).length,W.LV?W.LV.size:0])})()"
    print('u gosp',q(A,LOOK)); print('u gościa',q(B,LOOK))
    print('gość ścina u siebie:',q(B,"(()=>{const W=__k.W,D=W.docks.get(W.myId);W.v.tools.axe=1;for(const [k,p] of W.C){const [x,z]=k.split(',').map(Number);if(p.t.startsWith('t_')&&p.t!=='t_apple'&&W.dockAt(x,z)===D){W.me.G.position.set(x+.5,0,z+1.7);window.TT=[x,z];return p.t}}})()"))
    B.wait_for_timeout(900); q(A,"(()=>{const D=[...__k.W.docks.values()][0];D.s.tools.axe=1;D.s.inv.sc_zwir=9;__k.W.tx('d')})()"); B.wait_for_timeout(500); q(B,"__k.W.send('chop',TT[0],TT[1])"); B.wait_for_timeout(600); print(' pada',q(A,"(__k.W.fells||[]).length"),q(B,"(__k.W.fells||[]).length")); B.wait_for_timeout(3500); print('u gosp',q(A,LOOK)); print('u gościa',q(B,LOOK))
    q(B,"(()=>{const W=__k.W,e=W.s.logs[0];W.send('log',e.i);W.send('log',e.i);const D=W.docks.get(W.myId);W.send('path','sc_zwir',D.x+3,D.z+4,D.x+9,D.z+4,1)})()"); B.wait_for_timeout(1500); print('po rąbaniu, plan:',q(A,LOOK),q(B,"JSON.stringify(__k.W.docks.get(__k.W.myId).s.mat)+document.getElementById('toast').textContent"))
    q(B,"(()=>{const W=__k.W;let n=0;for(const [k,p] of W.C)if(p.t==='sc_plan'&&n++%3===1){const [x,z]=k.split(',').map(Number);W.send('pave',x,z)}})()"); B.wait_for_timeout(1500); print('ułożone u gosp',q(A,"[...__k.W.C.values()].filter(p=>p.t==='sc_zwir').length"),q(B,"JSON.stringify(__k.W.docks.get(__k.W.myId).s.inv)"))
    q(B,"__k.net.leave('')"); B.wait_for_timeout(2500); print('Ola u siebie:',q(B,"(()=>{const W=__k.W;return JSON.stringify([W.auth,W.s.dz,W.blds.map(b=>b.t),W.wells.length,[...W.C.values()].filter(p=>p.t==='sc_zwir').length,W.s.mat])})()"))
    print('błędy',err); b.close()
