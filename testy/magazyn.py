# magazyn fizyczny: stare zapasy zamieniają się w worki, układanie z torby, branie; skrzynia i sprytne przekładanie, taśma do skrzyni
import os
from playwright.sync_api import sync_playwright
os.makedirs('obrazy',exist_ok=True)
with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist'])
    g=b.new_page(viewport={'width':393,'height':760}); g.route('**/fonts.g*/**',lambda r:r.abort()); g.on('pageerror',lambda e:print('ERR',str(e)[:900])); g.on('console',lambda m:print('C',m.text[:1500]) if m.type=='error' and 'net::' not in m.text and '404' not in m.text else 0); g.add_init_script('window.__manual=1;window.__stara=1'); g.goto('http://localhost:8099/index.html',wait_until='load'); g.wait_for_function('window.__k'); g.evaluate(open('pomoc/g0.js').read()+';0')
    H=open('ladunki.py').read(); H=H[H.index('g.evaluate("""')+14:]; H=H[:H.index('""")')]; g.evaluate(H)
    q=lambda s:g.evaluate(s); shot=lambda n:(q("__k.draw();__k.draw();__k.draw()"),g.screenshot(path=f'obrazy/mag{n}.png'))
    q("window.SUM=()=>{const o={};for(const b of W.s.bags)if(b.ty==='sack')o[b.l[0][1]]=(o[b.l[0][1]]||0)+b.l[0][2];return JSON.stringify(o)+' worków '+W.s.bags.filter(b=>b.ty==='sack').length};0")
    for r in (0,1):
        print('stary magazyn, obrót',r,q("(()=>{N0();G.bld('store',-3,-3);const B=W.s.bld[0];B.r=%d;B.st={goods:{wheat:410,corn:55,egg:7},gq:{wheat:.8,corn:.3},seeds:{carrot:300},mat:{wood:90},inv:{fence:33}};W.walls();at(0,2.6,3.14);for(let i=0;i<10;i++)W.simLoads(3);st(6);__k.goal().zoom=2;at(0,1,3.14);st(20);const o=[SUM(),JSON.stringify(B.st||null),'nakładają się '+W.s.bags.filter(a=>W.s.bags.some(b=>a!==b&&(a.y||0)===(b.y||0)&&Math.hypot(a.x-b.x,a.z-b.z)<.45)).length,'poza '+W.s.bags.filter(b=>!W.inStore(b.x,b.z)).length];return o.join(' ; ')})()"%r)); shot(r)
    print('przepełniony:',q("(()=>{N0();G.bld('store',-3,-3);const B=W.s.bld[0];B.st={goods:{wheat:9000}};W.walls();at(0,3.4,3.14);for(let i=0;i<20;i++)W.simLoads(3);const a=SUM()+' reszta '+JSON.stringify(B.st);W.s.bags=W.s.bags.filter(b=>b.x>-1);for(let i=0;i<20;i++)W.simLoads(3);return a+' ; po zrobieniu miejsca reszta '+JSON.stringify(B.st)})()")); q("__k.goal().zoom=1.6;at(0,1.4,3.14);st(20)"); shot(2)
    print('rysowanie: partii',q("(()=>{const o=[];W.root.traverse(m=>{if(m.isInstancedMesh&&m.visible&&m.count>100)o.push(m.count)});return JSON.stringify([o,W.BG.size])})()"),'klatka ms',q("(()=>{const t=performance.now();for(let i=0;i<60;i++)__k.step(.016);return ((performance.now()-t)/60).toFixed(2)})()"))
    print('układanie z torby:',q("(()=>{N0();G.bld('store',-3,-3);W.walls();W.s.goods={wheat:35,carrot:26,egg:9};W.s.gq={wheat:.8};W.s.mat={wood:18};at(0,.9,3.14);st(8);const o=[];for(let i=0;i<8;i++){const l=lb();if(!l.startsWith('Ułóż'))break;o.push(l);W.begin(W.act);st(16)}o.push(lb(),SUM(),JSON.stringify([W.s.goods,W.s.mat]),W.s.bags.map(b=>b.l[0][1]+b.l[0][2]+'@'+b.x.toFixed(1)+','+b.z.toFixed(1)+'^'+(b.y||0)).join(' '));return o.join('\\n   ')})()")); q("__k.goal().zoom=2;st(20)"); shot(3)
    print('branie:',q("(()=>{const o=[lb()];W.begin(W.act);st(16);o.push(JSON.stringify(W.s.goods),lb());return o.join(' ; ')})()"))
    print('na dworze:',q("(()=>{at(6,6,0);st(5);return lb()+' ; przed drzwiami '+(at(0,3.6,3.14),st(5),lb())})()"))
    # skrzynia po staremu
    D="JSON.stringify([W.at(8,2).st||null,W.s.goods,W.s.seeds,W.s.mat])"
    q("(()=>{N0();W.s.goods={carrot:30,egg:8};W.s.seeds={carrot:30};W.s.mat={wood:12};W.C.set('8,2',{t:'chest',r:0});W.dirty=1;at(8.5,3.9,3.14);st(6)})()"); print('skrzynia',q("lb()"))
    print('  zapasy',q("(()=>{W.send('stow',8,2,W.surplus(),0);st(2);return %s})()"%D)); print('  wszystko z powrotem',q("(()=>{W.send('stow',8,2,W.all(W.at(8,2).st),1);st(2);return %s})()"%D))
    print('taśma',q("()=>{W.at(8,2).st={};W.C.set('10,2',{t:'belt',r:3,i:{k:'egg'}});W.C.set('9,2',{t:'belt',r:3});W.dirty=true;st(80);return JSON.stringify([W.at(8,2).st,W.at(10,2).i,W.at(9,2).i])}"))
    b.close()
