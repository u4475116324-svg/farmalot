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
    q(A,G); q(A,"(()=>{const W=__k.W;W.C.set('2,2',{t:'chest',r:0,st:{goods:{egg:7}}});W.tc(2,2);W.s.goods={carrot:20};W.s.gq={carrot:.6};G.bld('store',-3,6);W.tx('s','b');W.s.nid++;return 1})()"); B.wait_for_timeout(1500)
    S="JSON.stringify([__k.W.at(2,2).st,__k.W.s.bld.map(b=>[b.t,b.st]),__k.W.v.goods,__k.W.bagMax()])"
    print('gość widzi',q(B,S)); put(B,2.5,3.7,0,-1); print('akcja gościa',act(B)); q(B,"__k.press();__k.release()"); B.wait_for_timeout(600); B.screenshot(path='obrazy/w3.png')
    q(B,"[...document.querySelectorAll('#bxL .tile')].find(q=>q.textContent.includes('marchew')).click()"); B.wait_for_timeout(1200); print('po przełożeniu u gosp',q(A,S)); print('u gościa',q(B,S),q(B,"document.querySelector('#bxL .half').textContent"))
    q(B,"__k.openSheet(null)"); q(A,"__k.W.s.goods={hay:50,wheat:9};__k.W.s.gq={};__k.W.tx('s')"); put(B,0,8.6,0,-1); B.wait_for_timeout(700); SK="JSON.stringify([__k.W.s.bags.map(b=>[b.l[0][1]+b.l[0][2],+b.x.toFixed(1),+b.z.toFixed(1),b.y||0]),__k.W.v.goods])"; o=[]
    for _ in range(4): o.append(act(B)); q(B,"(()=>{const W=__k.W;if(W.act&&W.act.cmd)W.send(...W.act.cmd)})()"); B.wait_for_timeout(1300)
    print('gość układa w magazynie',o); print(' u gosp',q(A,SK)); print(' u gościa',q(B,SK))
    q(B,"__k.W.send('stow',2,2,[['goods','carrot',5]],1)"); B.wait_for_timeout(900); print('za daleko, bez zmian',q(A,S)); print('błędy',err); b.close()
