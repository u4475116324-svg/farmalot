# celowanie: zbieranie z ziemi wśród zwierząt, przycisk „Inny cel”, zwierzę zaznaczone na liście stada
import os
from playwright.sync_api import sync_playwright
os.makedirs('obrazy',exist_ok=True)
with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist'])
    g=b.new_page(viewport={'width':393,'height':760},has_touch=True); g.route('**/fonts.g*/**',lambda r:r.abort()); g.on('pageerror',lambda e:print('ERR',str(e)[:900])); g.add_init_script('window.__manual=1'); g.goto('http://localhost:8099/index.html',wait_until='load'); g.wait_for_function('window.__k'); g.evaluate(open('pomoc/g0.js').read()+';0')
    H=open('ladunki.py').read(); H=H[H.index('g.evaluate("""')+14:]; H=H[:H.index('""")')]; g.evaluate(H)
    q=lambda s:g.evaluate(s); shot=lambda n:(q("__k.draw()"),g.screenshot(path=f'obrazy/ce{n}.png'))
    print('zbieranie wśród kur:',q("""(()=>{let bad=0,ok=0;for(let s=0;s<6;s++){N0();W.s.tools.basket=1;W.s.tools.fork=1;for(let i=0;i<9;i++)G.ani(i%3?'hen':'cow',-1.2+(i%3)*1.2,.2+((i/3)|0)*1);for(let i=0;i<8;i++)W.s.items.push({i:900+i,k:i%2?'egg':'dung',n:2,x:-1+(i%4)*.7,z:.6+(i>3?.8:0)});at(0,-.3,0);W.hold=1;for(let k=0;k<400&&W.s.items.length;k++){st(1);const c=W.job&&W.job.d.cmd;if(W.job&&W.job.t<.06)c&&c[0]==='item'?ok++:bad++;if(k%60===59)at(Math.sin(k)*.7,-.2+(k/400)*1.4,0)}W.hold=0}return 'podniesień '+ok+', innych czynności '+bad+', zostało '+W.s.items.length})()"""))
    print('inny cel:',q("""(()=>{N0();W.s.tools.basket=1;const o=[];const A=G.ani('cow',0,1.1),B=G.ani('sheep',.8,1),C=G.ani('hen',-.6,.9);W.s.items.push({i:900,k:'egg',n:1,x:.2,z:.7});at(0,0,0);o.push(lb().split(' |')[0]+' do wyboru '+W.many);for(let i=0;i<5;i++){document.getElementById('nx').click();st(2);o.push(lb().split(' |')[0]+' '+(W.sel1&&W.sel1.key))}window.ID=[A,B,C];return o.join(' ; ')+' widać '+!document.getElementById('nx').hidden})()""")); shot(0)
    print('zaznaczanie:',q("""(()=>{N0();const o=[];const l=[];for(let i=0;i<9;i++)l.push(G.ani('sheep',6+(i%3)*.8,-4+((i/3)|0)*.8,{nm:'Owca '+i}));window.LL=l;at(-3,0,0);__k.openSheet('flock');return ''})()""")); g.wait_for_timeout(700); shot(1)
    print(q("""(()=>{const o=[];const e=[...document.querySelectorAll('.celuj')].find(e=>e.getAttribute('aria-label').includes('Owca 4'));e.click();o.push('zaznaczone '+(W.trk===LL[4]));st(4);__k.draw();return o.join()})()""")); shot(2)
    print(q("""(()=>{const o=[];st(80);const m=W.me.G.position,g=W.trkAt();o.push('doszedł '+Math.hypot(m.x-g.x,m.z-g.z).toFixed(1),lb(),'cel '+(W.act&&W.act.ai===LL[4]||W.act&&W.act.cmd&&W.act.cmd[1]===LL[4]));F=[0,2];st(3);F=[0,0];st(3);o.push('po ruszeniu gałką '+lb()+' '+(W.act&&(W.act.ai===LL[4]||W.act.cmd&&W.act.cmd[1]===LL[4]))+' '+W.trk);return o.join(' ; ')})()""")); shot(3)
    print(q("""(()=>{const o=[document.getElementById('trkT').textContent];document.getElementById('trk').click();st(2);o.push('po odznaczeniu '+W.trk+' '+document.getElementById('trk').hidden);W.track(LL[2]);W.s.ani=W.s.ani.filter(a=>a.i!==LL[2]);st(3);o.push('sprzedane '+W.trk);at(20,40,0);return o.join(' ; ')})()"""))
    b.close()
