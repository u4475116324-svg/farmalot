# dziki początek wyspy, zadania od zera, powalanie i rąbanie drzew, dom i studnia z planu, budowa od razu, działki bez krawędzi
import os
from playwright.sync_api import sync_playwright
os.makedirs('obrazy',exist_ok=True)
with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist'])
    g=b.new_page(viewport={'width':393,'height':760}); g.route('**/fonts.g*/**',lambda r:r.abort()); g.on('pageerror',lambda e:print('ERR',str(e)[:900])); g.add_init_script('window.__manual=1'); g.goto('http://localhost:8099/index.html',wait_until='load'); g.wait_for_function('window.__k'); g.evaluate(open('pomoc/g0.js').read()+';0')
    q=lambda s:g.evaluate(s); shot=lambda n:(q("__k.draw()"),g.screenshot(path=f'obrazy/dz{n}.png'))
    q("""()=>{window.W=__k.W;window.st=n=>{for(let i=0;i<n;i++)__k.step(.05)};window.at=(x,z,r)=>{W.me.G.position.set(x,0,z);W.look=r;st(2)};window.lb=()=>{st(2);const a=W.act,s=W.act2;return (a?a.label+'/'+(a.sub||'')+(a.miss?'!':''):'-')+' | '+(s?s.label:'-')};window.go=()=>{const a=W.act;if(!a)return 'BRAK';W.begin(a);let n=0;while(W.job&&n++<300)st(1);st(2);return a.label};window.near=(f)=>{let b=null,d=1e9;for(const [k,p] of W.C)if(f(p.t)){const [x,z]=k.split(',').map(Number),q=Math.hypot(x-10,z);if(q<d){d=q;b=[x,z]}}return b}}""")
    print('start:',q("JSON.stringify([W.s.dz,[...W.C.values()].reduce((o,p)=>(o[p.t]=(o[p.t]||0)+1,o),{}),W.s.ani.length,W.s.coins,W.blds.length])")); q("st(300)"); q("at(6,0,-1.6)"); shot(0)
    print('skrzynie:',q("(()=>{const o=[W.goal.t];for(let i=0;i<200&&!W.s.pal.length;i++)st(20);o.push(W.s.pal.length+' paczki');for(const p of [...W.s.pal])W.send('unpack',p.i);st(8);o.push(JSON.stringify([W.s.tools,W.s.plans,W.s.inv,W.s.mat]),W.s.q+' '+W.goal.t);return o.join(' ; ')})()"))
    print('drzewa:',q("""(()=>{const o=[];for(let i=0;i<3;i++){const [x,z]=near(t=>t.startsWith('t_')&&t!=='t_apple');at(x+.5,z+1.6,Math.PI);if(!i)o.push(lb());W.sel1=null;o.push(go());if(!i){st(9);window.T1=[x,z]}else st(50)}return o.join(' ; ')+' '+JSON.stringify(W.s.logs)+' q'+W.s.q+' '+W.goal.t})()"""))
    q("(()=>{const [x,z]=near(t=>t.startsWith('t_')&&t!=='t_apple');at(x+.5,z+1.6,Math.PI);__k.goal().zoom=1.6;st(20);window.FX=[x,z];go();return 0})()"); 
    for i in range(6): q("st(4)"); shot('f'+str(i))
    q("st(40)"); print('padło:',q("JSON.stringify([W.s.logs.length,W.fells.length,W.LV.size])")); shot('f6')
    print('rąbanie:',q("""(()=>{const o=[];let n=0;while(W.s.logs.length&&n++<40){const e=W.s.logs[0],[x,z]=W.logTip(e);at(x+.6,z+.4,Math.atan2(-.6,-.4));if(n<3)o.push(lb());go()}return o.join(' ; ')+' '+n+' '+JSON.stringify(W.s.mat)+' q'+W.s.q+' '+W.goal.t+' widoki '+W.LV.size})()"""))
    print('dom i studnia:',q("""(()=>{const o=[];for(let i=0;i<3;i++){const [x,z]=near(t=>t==='rock');at(x+.5,z+1.6,Math.PI);go()}o.push(W.s.q+' '+W.goal.t);W.s.mat={wood:60,stone:60};for(const [t,x,z] of [['dom',2,-6],['studnia',2,3]]){for(let i=-1;i<8;i++)for(let j=-1;j<8;j++)W.C.delete((x+i)+','+(z+j));W.send('site',t,x,z,0);st(3);const b=W.s.bld.at(-1);let n=0;while(b.s<4&&n++<80){W.send('deliver',b.i);W.send('work',b.i);st(1);if(t==='studnia'&&b.s===2&&n){W.me.G.position.set(3,0,7);__k.goal().zoom=1.2;__k.step(.05)}}o.push(t+' '+b.s,W.s.q+' '+W.goal.t)}return o.join(' ; ')})()""")); q("(()=>{at(4,6.5,Math.PI);__k.goal().zoom=1.2;st(30)})()"); shot(2)
    print('woda i łóżko:',q("(()=>{at(3,5.7,Math.PI);const o=[lb()];const b=W.s.bld[0];W.s.tm=1800*.9;const [x,z]=[b.x+3.5-2.45,b.z+3-1.7];W.me.G.position.set(x+1,0,z);W.look=-1.57;o.push(lb());return o.join(' ; ')+' ściana studni '+W.free(3,4,.24,0)})()"))
    q("(()=>{const i=0;for(const [x,z] of [[-8,8],[-4,8]])for(let j=8;j<=11;j++){}for(let x=-9;x<=-4;x++)for(let z=6;z<=11;z++)W.C.delete(x+','+z);for(let x=-9;x<=-4;x++)for(let z=6;z<=11;z++)if(x===-9||x===-4||z===6||z===11){W.s.inv[x===-6&&z===11?'gate':'fence']=1;W.send('place',x===-6&&z===11?'gate':'fence',x,z,0)}st(40)})()"); print('zagroda 6x6:',q("JSON.stringify(W.pens.map(P=>P.n))"))
    print('zapis:',q("(()=>{W.save();__k.load('gra',{});window.W=__k.W;st(5);return JSON.stringify([W.s.dz,W.s.bld.map(b=>b.t+b.s),W.blds.length,W.wells.length,W.s.q])})()"))
    print('od razu:',q("""(async()=>{const T=await import('./js/testowe/klucz.js?v='+[...document.querySelectorAll('script')].map(s=>s.textContent).join('').match(/klucz\\.js\\?v=([\\d.]+)/)?.[1]).catch(()=>null);return String(!!T)})()"""))
    # działki bez krawędzi
    q("(()=>{for(const id of ['meadow','forest','quarry','orchard','hala','marsh','steppe','dunes']){W.rise(id);st(70)}})()")
    for i,(x,z,zm) in enumerate([(4,16,.8),(-16,2,.8),(-16,16,.8),(-16,-16,.8),(-48,16,.8),(-48,0,.7)]): q(f"(()=>{{at({x},{z},0);__k.goal().zoom={zm};st(40)}})()"); shot('s'+str(i))
    b.close()
