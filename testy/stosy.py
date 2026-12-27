# worki: przepychanie, łączenie, równe stosy, wskakiwanie, drabina, wyższe stosy w magazynie
import os
from playwright.sync_api import sync_playwright
os.makedirs('obrazy',exist_ok=True)
with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist'])
    g=b.new_page(viewport={'width':393,'height':760}); g.route('**/fonts.g*/**',lambda r:r.abort()); g.on('pageerror',lambda e:print('ERR',str(e)[:900])); g.on('console',lambda m:print('C',m.text[:1500]) if m.type=='error' and 'net::' not in m.text and '404' not in m.text else 0); g.add_init_script('window.__manual=1;window.__stara=1'); g.goto('http://localhost:8099/index.html',wait_until='load'); g.wait_for_function('window.__k'); g.evaluate(open('pomoc/g0.js').read()+';0')
    H=open('ladunki.py').read(); H=H[H.index('g.evaluate("""')+14:]; H=H[:H.index('""")')]; g.evaluate(H)
    q=lambda s:g.evaluate(s); shot=lambda n:(q("__k.draw();__k.draw();__k.draw()"),g.screenshot(path=f'obrazy/st{n}.png'))
    q("window.S=()=>W.s.bags.filter(b=>b.ty==='sack').map(b=>b.l[0][1]+b.l[0][2]+(b.o?'=':'~')+'@'+b.x.toFixed(2)+','+b.z.toFixed(2)+(b.y?'^'+b.y:'')+(b.on||'')).join(' ');window.sk=(x,z,n=20,k='wheat',o={})=>W.addLoad({ty:'sack',l:[['goods',k,n,.6]],...o},x,z);window.walk=(f,n)=>{F=f;st(n);F=[0,0];st(2)};window.P=()=>[W.me.G.position.x,W.me.G.position.z].map(v=>v.toFixed(2)).join()+' y'+W.jy.toFixed(2);0")
    print('pcha jeden:',q("(()=>{N0();sk(0,1.2);at(0,0,0);st(8);walk([0,4],14);return P()+' | '+S()})()"))
    print('pcha w drugi:',q("(()=>{N0();sk(0,1.2);sk(0.1,1.9,20,'corn');at(0,0,0);st(8);walk([0,4],12);return P()+' | '+S()})()"))
    print('o ścianę:',q("(()=>{N0();G.bld('barn',-4,2);sk(0,1.4);at(0,0,0);st(8);walk([0,4],24);return P()+' | '+S()})()"))
    print('sterta 3 i 4:',q("(()=>{const o=[];for(const n of [3,4]){N0();for(let i=0;i<n;i++)sk(0,1.2,20,'wheat',i?{y:i*.3}:{});at(0,0,0);st(10);walk([0,4],10);o.push(P()+' | '+S())}return o.join(' ;; ')})()"))
    print('traktor pcha:',q("(()=>{N0();sk(0,3);inn('tractor',0,0,0);st(8);walk([0,4],24);return P()+' | '+S()})()"))
    print('łączenie rzutem:',q("(()=>{N0();W.s.goods={wheat:40};W.s.gq={wheat:.8};sk(0,1.3,10);at(0,0,0);st(5);W.send('sack','goods','wheat',5);st(3);const a=S();st(25);const b=S();W.send('sack','goods','wheat',20);st(28);return a+' -> '+b+' -> '+S()+' q '+W.s.bags.map(b=>b.l[0][3])})()"))
    print('inne nie łączą:',q("(()=>{N0();sk(0,1.3,10);sk(0.3,1.3,5,'corn');sk(-.5,1.3,7);st(30);return S()})()"))
    print('równe stosy z rąk:',q("(()=>{N0();for(let i=0;i<13;i++)sk(-6+i%7,-5-(i>6),20,i%2?'wheat':'corn');const o=[];for(let i=0;i<13;i++){const b=W.s.bags.find(b=>!b.o&&!b.on);at(b.x,b.z+.9,3.14);st(3);W.send('bag',b.i);at(3,3,0);st(8);const l=lb().split(' |')[0];go();st(8);o.push(l)}at(3,2,0);st(10);return o.join(' ; ')+'\\n   '+S()})()")); q("__k.goal().zoom=2;at(4.6,5.6,-2.4);st(40)"); shot(0)
    print('przy stosie chodzi:',q("(()=>{at(3,2.6,0);st(3);const a=S();walk([0,4],14);return P()+' '+(a===S())})()"))
    print('skoki:',q("(()=>{N0();sk(0,1.2,20,'wheat',{o:1});sk(0,1.75,20,'wheat',{o:1});sk(0,1.75,20,'wheat',{o:1,y:.3});for(let i=0;i<3;i++)sk(0,2.3,20,'wheat',{o:1,y:i*.3||undefined});const o=[];const hop=(n)=>{W.jump();F=[0,2.2];st(n);F=[0,0];st(16);o.push(P())};at(0,.4,0);st(8);hop(9);hop(5);hop(5);at(0,3.3,3.14);st(8);W.jump();F=[0,-2.2];st(12);F=[0,0];st(12);o.push('od tyłu na 3: '+P());return o.join(' ; ')})()")); 
    q("(()=>{at(0,.4,0);st(8);for(const n of [9,5,5]){W.jump();F=[0,2.2];st(n);F=[0,0];st(16)}__k.goal().zoom=2;st(30)})()"); shot(1)
    print('drabina:',q("(()=>{N0();W.s.mat.wood=9;at(0,-2,0);W.send('mklad');st(4);const o=[JSON.stringify(W.s.mat),lb()];const L=W.s.bags[0];at(L.x,L.z-1,0);st(3);o.push(lb());go();st(5);window.LL=L;o.push('niesie '+L.on);for(let i=0;i<5;i++)sk(3,2,20,'corn',{o:1,y:i*.3||undefined});at(3,.35,0);st(6);o.push(lb());return o.join(' ; ')})()")); shot(2)
    print(' stoi:',q("(()=>{go();st(5);const o=[JSON.stringify([LL.on,+LL.x.toFixed(2),+LL.z.toFixed(2),LL.a])];walk([0,3],14);o.push(P());walk([0,3],50);o.push('dalej '+P());return o.join(' ; ')})()")); shot(3)
    print(' schodzi:',q("(()=>{walk([0,-3],90);return P()})()"),'bokiem i od tyłu:',q("(()=>{N0();const o=[];const L=W.addLadder(0,0,0);at(1.5,0,-1.57);st(5);walk([-3,0],20);o.push(P());at(0,2,3.14);walk([0,-3],20);o.push(P());return o.join(' ; ')})()"))
    print('magazyn:',q("(()=>{const o=[];for(const lv of [1,2,3]){N0();G.bld('store',-3,-3);W.s.bld[0].lv=lv;st(4);const L=W.addLadder(0,-.3,0);Object.assign(L,{x:0,z:-.55,a:0});at(0,-1.6,0);st(3);walk([0,2],70);o.push('poz. '+lv+' na '+P());let n=0;for(let i=0;i<12;i++){const b=sk(5,5,20,i%2?'corn':'wheat');b.on='p'+W.myId;st(2);const l=lb().split(' |')[0];go();st(3);if(b.on){b.on=null;W.dropLoad(b);o.push('nie: '+l);break}n++}o.push(n+' worków, szczyt '+Math.max(...W.s.bags.map(b=>b.y||0)))}return o.join(' ; ')})()")); q("__k.goal().zoom=2;st(30)"); shot(4)
    print('wysoko:',q("(()=>{at(0,2.2,3.14);st(10);const o=[lb()];const t=W.s.bags.filter(b=>b.ty==='sack').at(-1);W.send('bag',t.i);st(2);o.push(t.on+' '+document.getElementById('toast').textContent);return o.join(' ; ')})()"))
    print('zapis:',q("(()=>{W.save();const a=JSON.stringify(W.s.bags.map(b=>[b.ty,b.x.toFixed(2),b.y||0,b.o||0,b.a||0]));__k.load('gra');const c=JSON.stringify(__k.W.s.bags.map(b=>[b.ty,b.x.toFixed(2),b.y||0,b.o||0,b.a||0]));return a===c})()"))
    b.close()
