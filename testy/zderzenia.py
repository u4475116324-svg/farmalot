# zderzenia pojazdów i łyżka nad każdą przyczepą: dojazd z ośmiu stron
from playwright.sync_api import sync_playwright
with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist'])
    g=b.new_page(viewport={'width':393,'height':760}); g.route('**/fonts.g*/**',lambda r:r.abort()); g.on('pageerror',lambda e:print('ERR',str(e)[:900])); g.add_init_script('window.__manual=1'); g.goto('http://localhost:8099/index.html',wait_until='load'); g.wait_for_function('window.__k'); g.evaluate(open('pomoc/g0.js').read()+';0')
    H=open('ladunki.py').read(); H=H[H.index('g.evaluate("""')+14:]; H=H[:H.index('""")')]; g.evaluate(H)
    print(g.evaluate("""()=>{const o=[];for(const t of ['cart','barrow','tipper','trailer']){const r=[];for(let k=0;k<8;k++){N0();const u=G.veh(t,0,0,0),a=k*Math.PI/4,x=-Math.sin(a)*6,z=-Math.cos(a)*6;const i=G.veh('loader',x,z,a);at(x,z+(z>0?1.5:-1.5));W.send('in',i);st(3);const v=W.veh(i);v.at='l';v.bk={k:'wheat',n:30,q:.5};at(x,z,a);F=[Math.sin(a)*4.7,Math.cos(a)*4.7];st(70);const m=W.me.G.position;const d=Math.hypot(m.x,m.z).toFixed(1);F=[0,0];st(6);const l=lb();go();r.push(`${k*45}°: ${d} m ${l.split(' |')[0]} zostało ${v.bk?v.bk.n:0}`)}o.push(t+'\\n   '+r.join('\\n   '))}return o.join('\\n')}"""))
    print(g.evaluate("""()=>{const o=[];const drive=(t,x,z,r,f,n,pre)=>{N0();const i=G.veh(t,x,z,r);at(x-1.6,z);W.send('in',i);st(3);pre&&pre(i);at(x,z,r);F=f;let mx=0;for(let k=0;k<n;k++){__k.step(.05);mx=Math.max(mx,Math.abs(W.vs))}F=[0,0];st(10);const m=W.me.G.position;return `x ${m.x.toFixed(1)} z ${m.z.toFixed(1)} najszybciej ${mx.toFixed(1)}`};
      for(const t of ['quad','tractor','loader','combine'])for(const [k,r] of [['tractor',0],['trailer',1.57],['barrow',0],['combine',.8]])o.push(`${t} w ${k}: `+drive(t,0,-9,0,[0,4.7],110,()=>G.veh(k,0,0,r)));
      o.push('quad w balot: '+drive('quad',0,-9,0,[0,4.7],100,()=>W.addLoad({ty:'bale',k:'hay',n:16,q:.5},0,0)));
      o.push('odjazd po uderzeniu: '+drive('quad',0,-9,0,[0,4.7],100,()=>G.veh('tractor',0,0,0))+(()=>{F=[0,-4.7];st(40);F=[0,0];st(10);return ' -> z '+W.me.G.position.z.toFixed(1)})());
      o.push('przyczepa zahacza: '+drive('tractor',-3,-9,0,[0,4.7],150,i=>{const j=G.veh('baler',-3,-11.7,0);W.veh(i).h=j;G.veh('quad',-1.7,0,0)}));
      o.push('zachodzące na siebie: '+drive('tractor',0,0,0,[0,4.7],60,()=>G.veh('trailer',.3,-1.2,0)));
      N0();G.veh('trailer',0,0,1.57);at(0,-4,0);F=[0,4.7];st(40);F=[0,0];o.push('pieszo w bok przyczepy: z '+W.me.G.position.z.toFixed(2));N0();G.veh('trailer',0,0,0);at(0,-4,0);F=[0,4.7];st(40);F=[0,0];o.push('pieszo w tył przyczepy: z '+W.me.G.position.z.toFixed(2));
      return o.join('\\n')}"""))
    import os; os.makedirs('obrazy',exist_ok=True)
    for i,t in enumerate(['trailer','tipper','cart']):
        g.evaluate("(t)=>{N0();__k.goal().zoom=1.8;G.veh(t,0,0,1.57);const i=G.veh('loader',0,-5,0);at(-1.6,-5);W.send('in',i);st(3);const v=W.veh(i);v.at='l';v.bk={k:'wheat',n:40,q:.5};at(0,-5,0);F=[0,3];st(50);F=[0,0];st(16);__k.draw()}",t); g.screenshot(path=f'obrazy/z{i}a.png')
        g.evaluate("()=>{W.begin(W.act);st(24);F=[0,-3];st(30);F=[0,0];st(8);__k.draw()}"); g.screenshot(path=f'obrazy/z{i}b.png')
    print('przyczepka do quada:',g.evaluate("""()=>{N0();const u=G.veh('cart',0,0,0),i=G.veh('loader',0,-5,0),o=[];at(-1.6,-5);W.send('in',i);st(3);const v=W.veh(i),C=W.veh(u);v.at='l';v.bk={k:'wheat',n:30,q:.5};at(0,-5,0);F=[0,3];st(50);F=[0,0];st(10);go();st(20);o.push('po wysypaniu wspólne '+JSON.stringify([W.s.goods,C.pt]));F=[0,-3];st(70);F=[0,0];st(12);W.send('out',i);st(3);at(-9,-9);st(14);o.push('odjechał: wózek '+JSON.stringify(C.st)+' torba '+JSON.stringify(W.s.goods));at(-.2,-1.5,0);st(14);o.push('wrócił: '+JSON.stringify([C.st,C.pt,W.s.goods])+lb());go();at(-9,-9);st(14);o.push('zabrał: '+JSON.stringify([C.st,W.s.goods]));at(-.2,-1.5,0);st(12);o.push(lb());go();at(-9,-9);st(14);o.push('odłożył: '+JSON.stringify([C.st,W.s.goods]));return o.join(' ; ')}"""))
    b.close()
