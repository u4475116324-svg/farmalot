# ładowarka (widły i łyżka), baloty, palety, big bagi, hałdy, taczka, przyczepka do quada, udźwig
import os
from playwright.sync_api import sync_playwright
os.makedirs('obrazy',exist_ok=True)
with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist'])
    g=b.new_page(viewport={'width':393,'height':760}); g.route('**/fonts.g*/**',lambda r:r.abort()); g.on('pageerror',lambda e:print('ERR',str(e)[:900])); g.on('console',lambda m:print('C',m.text[:700]) if m.type=='error' and 'net::' not in m.text and '404' not in m.text else 0); g.add_init_script('window.__manual=1;window.__stara=1'); g.goto('http://localhost:8099/index.html',wait_until='load'); g.wait_for_function('window.__k'); g.evaluate(open('pomoc/g0.js').read()+';0')
    g.evaluate("""()=>{window.N0=()=>{__k.W.nosave=1;__k.SCH.forget('kepa-3');__k.load('gra',{reset:1});const W=window.W=__k.W;W.C.clear();W.s.ani.length=0;W.s.pal=[];W.s.order=null;W.s.goods={};W.s.mat={};W.s.inv={};W.s.seeds={};W.dirty=true;W.s.tm=600;window.F=[0,0];const r=W.runMe.bind(W);W.runMe=(dt,q)=>{W.vx=F[0];W.vz=F[1];r(dt,q)};__k.goal().zoom=1.6;st(3)};
      window.st=n=>{for(let k=0;k<n;k++)__k.step(.05)};window.lb=()=>{__k.step(.01);const f=a=>a?a.label+'/'+(a.sub||'')+(a.miss?'!':''):'-';return f(W.act)+' | '+f(W.act2)};
      window.go=(w)=>{st(2);const a=w?W.act2:W.act;if(!a)return 'BRAK';const l=a.label;W.begin(a);st(Math.ceil((a.time||0)/.05)+3);return l};
      window.at=(x,z,r=0)=>{const p=W.me.G.position;p.x=x;p.z=z;if(W.drv()){W.vr=r;W.vs=0}W.look=r;W.me.G.rotation.y=r;st(3)};
      window.inn=(t,x,z,r=0)=>{const i=G.veh(t,x,z,r);at(x,z+1.4);W.send('in',i);st(3);at(x,z,r);return i};
      window.L=()=>JSON.stringify(W.s.bags.map(b=>[b.ty||'bag',b.k||b.lk,b.n||b.l&&b.l.length,b.on||(b.x.toFixed(1)+','+b.z.toFixed(1))]))}""")
    q=lambda s:g.evaluate(s); shot=lambda n:(q("__k.draw()"),g.screenshot(path=f'obrazy/lad{n}.png'))
    print('--- widły: balot i paleta na przyczepę')
    print(q("""(()=>{N0();window.T=G.veh('trailer',0,4,1.57);for(let i=0;i<9;i++)W.addLoad({ty:'bale',k:'hay',n:16,q:.5},-6+i*1.1,-5);W.addLoad({ty:'pal',l:[['mat','wood',30]],lk:'M:wood'},4,-3);W.addLoad({k:'wheat',n:20,q:.6},5.5,-3);window.V=inn('loader',-6,-7,0);const o=[lb()];
      for(let i=0;i<9;i++){at(-6+i*1.1,-6.75,0);o.push(go());st(12);at(0,2,0);o.push(go()+' '+lb())}return o.join(' ; ')+'\\n'+L()+' zajęte '+W.used(T)})()""")); q("at(3.4,1,0)"); shot(1)
    print(q("(()=>{at(0,1.95,0);const o=[];o.push(lb());o.push(go());o.push(lb());at(-4,0,0);o.push(go());at(4,-4.75,0);o.push(lb());o.push(go());st(20);return o.join(' ; ')+L()})()")); shot(2)
    print('--- łyżka: obornik, hałda, nawożenie, zboże')
    print(q("""(()=>{N0();for(let i=0;i<14;i++)W.s.items.push({i:W.s.nid++,k:'dung',n:3,x:(i%3-1)*.6,z:-2+i*.5});for(let x=-1;x<2;x++)for(let z=9;z<12;z++)W.C.set(x+','+z,{t:'plot',q:.2,w:0,g:0,r:0});W.dirty=true;window.V=inn('loader',0,-6,0);const o=[lb(),go(1),lb()];F=[0,3];st(60);o.push(JSON.stringify(W.veh(V).bk)+' zostało '+W.s.items.reduce((s,e)=>s+e.n,0));F=[0,0];st(20);return o.join(' ; ')+lb()})()""")); shot(3)
    print(q("(()=>{at(.5,8.6,0);const o=[lb(),go(),JSON.stringify([...W.C].filter(e=>e[1].t==='plot').map(e=>+e[1].q.toFixed(2)))];o.push(lb());at(5,0,0);W.veh(V).bk={k:'wheat',n:40,q:.7};o.push(go(1)||'');o.push(lb()+go());o.push(L());return o.join(' ; ')})()")); shot(4)
    print(q("(()=>{const o=[];at(5,-1.6,0);F=[0,3];st(26);F=[0,0];st(10);o.push(JSON.stringify(W.veh(V).bk),L());const c=W.saleAt;at(c[0]-1.5,c[1]+2,0);o.push(lb());const m=W.s.coins;go();o.push(W.s.coins-m);W.C.set('-4,3',{t:'trough',r:0});W.C.set('-7,3',{t:'chest',r:0});W.dirty=true;W.veh(V).bk={k:'hay',n:40,q:.7};at(-3.5,1.6,0);o.push(lb(),go(),W.at(-4,3).f,W.veh(V).bk.n);at(-6.5,1.6,0);o.push(lb(),go(),JSON.stringify(W.at(-7,3).st));return o.join(' ; ')})()"))
    print('--- prasa')
    print(q("""(()=>{N0();window.V=inn('tractor',-8,-2,0);const j=G.veh('baler',-8,-4.6,0);st(4);const o=[lb(),go(),lb(),go()];F=[0,4.7];st(110);F=[0,0];st(20);o.push(lb(),L());return o.join(' ; ')})()""")); shot(5)
    print('--- taczka i udźwig')
    print(q("""(()=>{N0();W.s.tools.barrow=1;W.s.goods.carrot=38;W.s.mat.wood=30;st(12);const v=W.s.veh.find(v=>v.t==='barrow');const o=['zamiana narzędzia '+!!v+' '+W.s.tools.barrow,W.bagMax()];v.x=2;v.z=0;at(2,-1.6,0);st(9);o.push(W.bagMax(),lb());o.push(go(),lb());W.addLoad({ty:'pal',l:[['mat','stone',30]],lk:'M:stone'},2,5);F=[0,4];st(32);F=[0,0];st(4);o.push(v.z.toFixed(1),lb(),go(),lb());return o.join(' ; ')})()""")); shot(6)
    print(q("""(()=>{const o=[],v=W.s.veh.find(v=>v.t==='barrow');o.push(go(1),lb());F=[4.5,0];st(70);F=[0,0];st(10);o.push('odszedł '+W.me.G.position.x.toFixed(1)+' na taczce '+JSON.stringify(v.st)+' w torbie '+JSON.stringify([W.s.goods,W.s.mat])+' '+W.bagMax());at(v.x,v.z-2);st(12);o.push('wrócił '+JSON.stringify([v.st,W.s.goods,W.s.mat]),lb());return o.join(' ; ')})()"""))
    print('--- quad z przyczepką')
    print(q("""(()=>{N0();W.s.goods.wheat=130;const j=G.veh('cart',0,-2,0);window.V=inn('quad',0,0,0);const o=[lb(),go(),lb()];F=[0,4.7];st(24);F=[0,0];st(30);o.push(W.s.veh.map(v=>v.t+v.z.toFixed(1)).join());return o.join(' ; ')})()""")); shot(7)
    print(q("""(()=>{const o=[];W.send('out',V);st(4);const c=W.veh(W.veh(V)?.h||0);at(-9,8);st(12);const j=W.s.veh.find(v=>v.t==='cart');o.push(JSON.stringify(j.st)+JSON.stringify(W.s.goods));o.push(lb());const s=W.dump();W.save&&0;return o.join(' ; ')+' zapis: '+JSON.stringify(s.veh)})()"""))
    print('--- balot w rękach na przyczepę, paleta ze statku, paleta z torby, pełne ręce')
    print(q("""(()=>{N0();window.T=G.veh('trailer',0,4,1.57);W.addLoad({ty:'bale',k:'hay',n:16,q:.5},-3,0);at(-3,-1,0);const o=[lb(),go(),lb()];at(0,2.6,0);o.push(lb());W.begin(W.act);let y=0;for(let i=0;i<40;i++){st(1);y=Math.max(y,W.me.G.position.y)}o.push('skok '+y.toFixed(2),L(),lb());W.s.goods={corn:30,wheat:20};at(6,0,0);W.send('pack',W.surplus());st(3);o.push(L(),lb());o.push(go(),JSON.stringify(W.s.goods),L());W.s.goods.corn=41;W.C.set('6,-5',{t:'t_oak',r:0});W.C.set('6,-5',{t:'rock',r:0});W.dirty=true;at(6.5,-5.6,0);o.push(lb());const m=document.querySelector('#toast');W.begin(W.act);o.push(m.textContent);return o.join(' ; ')})()""")); shot(8)
    print(q("""(()=>{N0();W.s.pal=[{t:'M:wood',n:8,i:0},{t:'box',l:[['T:hoe',1],['S:carrot',8]],i:2}];W.syncPals();window.V=inn('loader',14.3,2.5,1.57);at(15.75,2.5,1.57);const o=[lb(),go(),lb()];at(10,2.5,-1.57);o.push(go(),L());W.send('out',V);st(3);at(8.2,1.4,0);o.push(lb(),go(),JSON.stringify([W.s.mat,W.s.tools]),L());return o.join(' ; ')})()""")); shot(9)
    b.close()
