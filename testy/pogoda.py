# pogoda z zegara, deszcz na grządkach, obornik na dworze i pod dachem, wygląd opadów
import os
from playwright.sync_api import sync_playwright
os.makedirs('obrazy',exist_ok=True)
with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist'])
    g=b.new_page(viewport={'width':393,'height':760}); g.route('**/fonts.g*/**',lambda r:r.abort()); g.on('pageerror',lambda e:print('ERR',str(e)[:900])); g.on('console',lambda m:print('C',m.text[:1500]) if m.type in('error','warning') and 'net::' not in m.text and '404' not in m.text and 'GPU stall' not in m.text else 0); g.add_init_script('window.__manual=1;window.__stara=1'); g.goto('http://localhost:8099/index.html',wait_until='load'); g.wait_for_function('window.__k'); g.evaluate(open('pomoc/g0.js').read()+';0')
    H=open('ladunki.py').read(); H=H[H.index('g.evaluate("""')+14:]; H=H[:H.index('""")')]; g.evaluate(H)
    q=lambda s:g.evaluate(s); shot=lambda n:(q("__k.draw()"),g.screenshot(path=f'obrazy/po{n}.png'))
    print(q("""async()=>{const T=await import('./js/gra/time.js');window.T=T;const o=[];for(let y=0;y<4;y++){let r=0,s=0,n=0,ev=0,on=0;for(let t=0;t<14400*40;t+=20){const k=T.clock(t);if(k.s!==y)continue;const w=T.weatherAt(t);n++;r+=w.rain>.1;s+=w.snow>.1;const z=w.rain>.1||w.snow>.1;if(z&&!on)ev++;on=z}o.push(['wiosna','lato','jesień','zima'][y]+`: deszcz ${(r/n*100).toFixed(0)}% czasu, śnieg ${(s/n*100).toFixed(0)}%, opadów na dobę ${(ev/(n*20/1800)).toFixed(1)}`)}window.find=(k,y)=>{for(let t=3000+y*3600;t<14400*9;t+=20)if(T.clock(t).s===y&&T.weatherAt(t)[k]>.75&&T.clock(t).h>9&&T.clock(t).h<16)return t};return o.join('\\n')+'\\ndeszcz o '+find('rain',0)+', śnieg o '+find('snow',3)+'; '+T.forecast(600)+' '+T.forecast(find('rain',0))}"""))
    print('grządki w deszczu:',q("(()=>{N0();W.C.set('1,1',{t:'plot',c:'wheat',g:.2,q:.5,w:0,r:0});G.bld('green',5,5);st(2);W.C.set('7,7',{t:'plot',c:'wheat',g:.2,q:.5,w:0,r:0});W.s.tm=find('rain',0);st(12);return JSON.stringify([W.at(1,1).w>0,W.at(7,7).w>0])})()"))
    print('obornik:',q("(()=>{const o=[];for(const [n,t] of [['sucho',600],['ulewa',find('rain',0)]]){N0();G.bld('shed',-8,3);st(3);const add=(x,z)=>W.addLoad({ty:'heap',k:'dung',n:60,q:.5},x,z);add(4,0);add(-3,6);W.addLoad({ty:'sack',l:[['goods','dung',20]]},7,0);W.s.items.push({i:900,k:'dung',n:10,x:2,z:-3},{i:901,k:'dung',n:10,x:-5,z:6});const s=[];for(let h=0;h<=36;h+=6){s.push(h+'h: '+W.s.bags.map(b=>b.n||b.l[0][2]).join('/')+' kupki '+W.s.items.map(e=>e.n).join('/'));for(let i=0;i<6*75/5;i++){W.s.tm=t;W.simLoads(5)}}o.push(n+' (dwór, wiata, worek): '+s.join(', '))}return o.join('\\n   ')})()"))
    q("(()=>{N0();G.bld('barn',-6,-8);W.s.tm=600;__k.goal().zoom=1;at(0,4,0);__k.sky();st(20)})()"); shot(0)
    q("(()=>{W.s.tm=find('rain',0);__k.sky();st(40)})()"); shot(1); print('ikona i zegar:',q("(document.getElementById('clk').click(),document.getElementById('toast').textContent)"))
    q("(()=>{at(-2,-5,0);st(20)})()"); shot(2)
    q("(()=>{at(0,4,0);W.s.tm=find('snow',3);__k.sky();st(40)})()"); shot(3)
    q("(()=>{let t=3000;while(!(T.weatherAt(t).rain>.7&&(T.clock(t).h>21)))t+=20;W.s.tm=t;__k.sky();st(40)})()"); shot(4)
    q("(()=>{let t=3000;while(!(T.weatherAt(t).cloud>.6&&T.weatherAt(t).rain<.02&&T.clock(t).h>10&&T.clock(t).h<15))t+=10;W.s.tm=t;__k.sky();st(10)})()"); shot(5)
    print('spanie:',q("(()=>{N0();W.s.tm=1800*.5;W.send('nap');st(3);return W.ck.text+' '+document.getElementById('toast').textContent})()"))
    print('rysowania:',q("(()=>{const r=__k.r.info;const f=(t)=>{W.s.tm=t;__k.sky();st(6);__k.r.info.autoReset=false;__k.r.info.reset();__k.draw();const n=__k.r.info.render.calls;__k.r.info.autoReset=true;return n};return [f(600),f(find('rain',0))].join(' -> ')})()"))
    b.close()
