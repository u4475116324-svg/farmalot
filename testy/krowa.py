# przyciski przy zwierzętach: lina jest zawsze, też gdy krowa czeka na dojenie albo koń jest brudny; wykopywanie kabli i rur
import os
from playwright.sync_api import sync_playwright
os.makedirs('obrazy',exist_ok=True)
with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--use-angle=swiftshader','--enable-unsafe-swiftshader'])
    g=b.new_page(viewport={'width':393,'height':760}); g.route('**/fonts.g*/**',lambda r:r.abort()); g.on('pageerror',lambda e:print('ERR',str(e)[:900])); g.add_init_script('window.__manual=1;window.__stara=1'); g.goto('http://localhost:8099/index.html',wait_until='load'); g.wait_for_function('window.__k'); g.evaluate(open('pomoc/g0.js').read()+';0')
    H=open('ladunki.py').read(); H=H[H.index('g.evaluate("""')+14:]; H=H[:H.index('""")')]; g.evaluate(H); q=g.evaluate; shot=lambda n:(q("__k.draw();__k.draw();__k.draw()"),g.screenshot(path=f'obrazy/kr{n}.png'))
    q("""window.pr=(k,o,t,extra)=>{N0();W.s.tm=600;Object.assign(W.s.tools,{rope:1,brush:1,...t});if(extra)extra();G.ani(k,.5,1.7,{sx:'f',...o});const a=W.s.ani[0];Object.assign(a,{ag:undefined,wild:0,...o});at(.5,3.2,Math.PI);a.x=.5;a.z=1.7;a.w=9;st(2);const f=x=>x?x.label+(x.miss?'!':''):'-';return [f(W.act),f(W.act2),f(W.act3)].join(' | ')};0""")
    for n,js in {
      'krowa pełna mleka, wiadro':"pr('cow',{T:.8,mk:0,n3:1},{bucket:1,pail:1})",
      'krowa pełna mleka, brudna, bez wiadra':"pr('cow',{T:.8,mk:0,n3:.2},{bucket:0,pail:0})",
      'krowa pełna mleka i brudna, wiadro':"pr('cow',{T:.8,mk:0,n3:.2},{bucket:1,pail:1})",
      'krowa zwykła':"pr('cow',{T:.8,mk:20,n3:1},{})",
      'krowa nieufna':"pr('cow',{T:.1,mk:0,n3:1},{bucket:1,pail:1})",
      'koń brudny':"pr('horse',{T:.8,n3:.2,tr:1},{})",
      'koń czysty, siodło w torbie':"pr('horse',{T:.8,n3:1,tr:1},{saddle:1})",
      'owca z wełną':"pr('sheep',{T:.8,mk:0,n3:1},{shears:1})",
      'przywiązana krowa z mlekiem':"pr('cow',{T:.8,mk:0,n3:1,rope:{x:.5,z:.5}},{bucket:1,pail:1},()=>{W.C.set('0,0',{t:'fence',r:0});W.dirty=1})"}.items(): print(n+':',q(js))
    print('z krową na linie:',q("""(()=>{const f=x=>x?x.label+(x.miss?'!':''):'-',o=[];for(const [n,fn] of [['pusto',()=>{}],['studnia',()=>{W.s.tools.can=1;G.bld('studnia',-1,-2)}],['grządka',()=>{W.s.seeds.carrot=5;W.C.set('0,0',{t:'plot',c:null,g:0,w:0,q:.5})}],['koryto',()=>{W.s.goods.hay=9;W.C.set('0,0',{t:'trough',r:0,f:0})}],['płot',()=>{W.C.set('0,0',{t:'fence',r:0})}],['skrzynia i przysmak',()=>{W.s.goods.apple=9;W.C.set('0,0',{t:'chest',r:0})}],['druga krowa',()=>{G.ani('cow',.5,.4,{T:.9,mk:0,n3:.2})}]]){N0();W.s.tm=600;Object.assign(W.s.tools,{rope:2,brush:1,bucket:1});fn();W.dirty=1;G.ani('cow',2,3.6,{T:.8});const a=W.s.ani[W.s.ani.length-1];a.rope={p:'me'};a.mt=99;at(.5,1.7,Math.PI);st(2);o.push(n+': '+[W.act,W.act2,W.act3].map(f).join(' | '))}return o.join('\\n   ')})()"""))
    q("pr('cow',{T:.8,mk:0,n3:.2},{bucket:1,pail:1});__k.goal().zoom=1.8;st(4)"); g.wait_for_timeout(200); q("st(1);__k.draw()"); shot(0)
    print('dotknięcie trzeciego przycisku:',q("document.getElementById('a4t').textContent")); g.click('#a4'); q("st(60)"); print('  lina',q("JSON.stringify(W.s.ani[0].rope)"))
    q("(()=>{N0();W.s.inv={kabel:9,rura:12};W.send('net','rura',-3,-2,4,-2);W.send('net','kabel',0,-5,0,2);st(3);at(1.5,.3,Math.PI);W.setBuild(1);W.sel='C:fence';W.s.inv.fence=3;st(5)})()"); print('torba',q("JSON.stringify(W.s.inv)")); 
    for z in ('-.5','0'): q(f"at(1.5,{z},Math.PI);st(6);__k.draw()"); g.wait_for_timeout(150); q("st(3)"); print('budowanie, wybrany płot, kratka',q("W.tc0.join()+' leży '+W.netAt(...W.tc0)"),'przycisk',q("document.getElementById('a2t').textContent"))
    for i in range(12):
        if q("W.netAt(...W.tc0)")=='rura': break
        q(f"at(1.5,{.6-i*.3},Math.PI);st(6)")
    g.wait_for_timeout(150); q("st(3)"); shot(1); print('na rurze:',q("document.getElementById('a2t').textContent")); g.click('#a2'); q("st(4)"); print('  po:',q("JSON.stringify([W.s.inv,W.NT.size,document.getElementById('toast').textContent])"))
    b.close()
