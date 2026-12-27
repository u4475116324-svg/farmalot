# gość z taczką, przyczepką, balotami i ładowarką; jego ładunki wracają z nim na jego wyspę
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
    B=page('B','Ola',2); q(B,G); q(B,"(()=>{const W=__k.W;W.s.coins=333;W.s.goods.beet=5;W.addLoad({ty:'bale',k:'hay',n:16,q:.6},5,5);W.addLoad({ty:'pal',l:[['mat','wood',30],['inv','fence',4]],lk:'M:wood'},7,5);{const i=G.veh('cart',9,5);W.veh(i).st={goods:{wheat:50},gq:{wheat:.7}}}G.veh('barrow',9,8);W.addLoad({ty:'heap',k:'dung',n:30},5,8);for(let i=0;i<4;i++)W.C.set((3+i)+',3',{t:'plot',c:'cabbage',g:1,w:0,q:.5,r:0});G.bld('coop',2,-14);G.ani('sheep',2,8,{f:undefined});W.save();return W.C.size+' '+W.s.ani.length})()"); n0=json.loads(q(B,"JSON.stringify([[...__k.W.C.keys()].length,__k.W.s.ani.length])"))
    go(B,'Wiejska Ekipa','kapusta7',role='d'); print('Ola w pokoju',until(B,"__k.net.mode==='g'&&!__k.W.auth"),'port',q(B,"__k.W.me.G.position.toArray().map(v=>+v.toFixed(1)).join()"),'miała',n0)

    LD="JSON.stringify([__k.W.s.bags.map(b=>[b.ty,b.k||b.l,b.n,b.on,b.x.toFixed(0)+','+b.z.toFixed(0),!!b.f]),__k.W.s.veh.map(v=>[v.t,v.x.toFixed(0)+','+v.z.toFixed(0),v.st||0,v.bk||0,!!v.f,!!v.pu])])"
    B.wait_for_timeout(5000); print('u gospodarza',q(A,LD)); print('u gościa',q(B,LD))
    q(A,G); print(q(A,"(()=>{const W=__k.W;for(const k of [...W.C.keys()]){const [x,z]=k.split(',').map(Number);if(x>-14&&x<15&&z>-14&&z<15)W.C.delete(k)}W.dirty=true;window.BR=G.veh('barrow',4,0);window.LO=G.veh('loader',0,-8);for(let i=0;i<8;i++)W.s.items.push({i:W.s.nid++,k:'dung',n:3,x:0,z:-4+i*.6});W.addLoad({ty:'bale',k:'hay',n:16,q:.5},4,4);W.s.goods.corn=70;W.tx('s','v','i','g');return BR+' '+LO})()")); B.wait_for_timeout(1500)
    BR,LO=q(A,'[BR,LO]')
    ACT="JSON.stringify([__k.W.act&&__k.W.act.label+'/'+__k.W.act.sub,__k.W.act2&&__k.W.act2.label])"
    q(B,"window.GO=[0,0];{const W=__k.W,r=W.runMe.bind(W);W.runMe=(dt,q)=>{W.vx=GO[0];W.vz=GO[1];r(dt,q)}}0")
    put(B,4,-1.4,0,1); B.wait_for_timeout(600); print('gość przy taczce',q(B,ACT)); q(B,"__k.W.begin(__k.W.act)"); B.wait_for_timeout(900); print('pcha',q(B,ACT))
    q(B,"GO=[0,3]"); B.wait_for_timeout(1350); q(B,"GO=[0,0]"); B.wait_for_timeout(900); print('przy balocie',q(B,ACT),q(B,"__k.W.me.G.position.z.toFixed(1)"),q(A,"JSON.stringify(__k.W.s.veh.filter(v=>v.pu).map(v=>[v.x.toFixed(1),v.z.toFixed(1)]))"))
    q(B,"__k.W.begin(__k.W.act)"); B.wait_for_timeout(2400); print('balot na taczce',q(A,"JSON.stringify(__k.W.s.bags.filter(b=>b.on))"),q(B,ACT))
    q(B,"__k.W.send('unpush')"); B.wait_for_timeout(500); put(B,0,-9.6,0,1); q(B,f"__k.W.send('in',{LO})"); B.wait_for_timeout(1000); print('w ładowarce',q(B,ACT)); q(B,"__k.W.begin(__k.W.act2)"); B.wait_for_timeout(1500); print(q(B,ACT))
    q(B,"GO=[0,3]"); B.wait_for_timeout(4500); q(B,"GO=[0,0]"); B.wait_for_timeout(900); print('łyżka u gosp',q(A,f"JSON.stringify([__k.W.veh({LO}).bk,__k.W.s.items.length])"),q(B,ACT)); q(B,"__k.W.begin(__k.W.act)"); B.wait_for_timeout(1500); print('hałda',q(A,"JSON.stringify(__k.W.s.bags.filter(b=>b.ty==='heap'&&!b.f).map(b=>[b.k,b.n]))"))
    print('nadmiar gospodarza na jego taczce',q(A,f"JSON.stringify([__k.W.veh(BR).st,__k.W.s.goods])"))
    q(B,"__k.W.saveDock();0"); B.wait_for_timeout(500); print('zapis gościa',B.wait_for_timeout(300),q(B,"(()=>{const s=JSON.parse(localStorage.getItem('kepa-3'));return JSON.stringify([s.bags,s.veh])})()"))
    q(A,"(()=>{const W=__k.W;W.s.goods={wheat:30,egg:9};W.empties(3,10,-6.6);W.tx('s')})()"); B.wait_for_timeout(1200); q(B,"__k.W.send('out',"+str(LO)+")"); B.wait_for_timeout(500); put(B,8,-6,0,1)
    q(B,"__k.W.send('sack','goods','wheat',20)"); B.wait_for_timeout(300); print('worek leci u gościa:',q(B,"JSON.stringify([...__k.W.BG.values()].filter(m=>m.fly).map(m=>+m.position.y.toFixed(2)))")); B.wait_for_timeout(1500)
    q(B,"__k.openSheet('bags')"); B.wait_for_timeout(500); q(B,"[...document.querySelectorAll('#baL button')].find(e=>e.textContent.includes('Zapakuj')).click()"); B.wait_for_timeout(500); q(B,"[...document.querySelectorAll('#bxL button')].find(e=>e.textContent.includes('Na paletę')&&!e.disabled).click()"); B.wait_for_timeout(1800); print('okno gościa:',q(B,"document.getElementById('bxH').textContent")); q(B,"[...document.querySelectorAll('#bxL button')].filter(e=>e.textContent.includes('jajko')).at(-1).click()"); B.wait_for_timeout(1500)
    print('u gospodarza:',q(A,"JSON.stringify([__k.W.s.bags.filter(b=>!b.f).map(b=>[b.ty,b.l||b.n]),__k.W.s.goods,__k.W.s.mat])")); q(B,"__k.openSheet(null)")
    X=json.loads(q(A,"JSON.stringify([...__k.W.docks.values()].map(d=>[d.x,d.z])[0])")); put(B,X[0]+3,X[1]+1,0,1); q(B,"__k.W.send('out',"+str(LO)+")"); B.wait_for_timeout(500); put(B,X[0]+3,X[1]+1,0,1)
    q(A,"(()=>{const D=[...__k.W.docks.values()][0];D.s.plans.coop=1;Object.assign(D.s.mat,{wood:40,stone:20});__k.W.tx('d')})()"); B.wait_for_timeout(1500)
    print('gość buduje u siebie:',q(B,"(()=>{const D=[...__k.W.docks.values()][0],W=__k.W;for(let z=-14;z<12;z++)for(let x=-14;x<10;x++)if(W.okSite('coop',D.x+x,D.z+z,0)){W.send('site','coop',D.x+x,D.z+z,0);return [x,z].join()}return 'brak miejsca'})()")); B.wait_for_timeout(1500)
    q(A,"(()=>{const b=__k.W.s.bld.find(b=>b.t==='coop'&&b.f);if(b)b.s=4;__k.W.tx('b')})()"); B.wait_for_timeout(1500); q(B,"__k.W.saveDock();0"); B.wait_for_timeout(500)
    print('kurnik u gosp',q(A,"JSON.stringify(__k.W.s.bld.map(b=>[b.t,!!b.f]))"),'w zapisie gościa',q(B,"JSON.stringify(JSON.parse(localStorage.getItem('kepa-3')).bld.map(b=>[b.t,b.x,b.z,b.s]))"))
    q(B,"__k.W.s.bld=[];__k.W.saveDock();0"); print('gdy budynki nie dojdą:',q(B,"JSON.stringify(JSON.parse(localStorage.getItem('kepa-3')).bld.map(b=>b.t))"),'zapis gosp',q(A,"JSON.stringify(__k.W.dump(false).bld.length)"))
    print('błędy',err); b.close()
