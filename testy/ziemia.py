# kupowanie ziemi: 10 monet za pierwszą, dalej logarytmicznie; rodzaj losowany; zapis i stare zapisy
from playwright.sync_api import sync_playwright
import os
os.makedirs('obrazy',exist_ok=True)
with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist'])
    g=b.new_page(viewport={'width':393,'height':760}); g.route('**/fonts.g*/**',lambda r:r.abort()); g.on('pageerror',lambda e:print('ERR',str(e)[:500])); g.add_init_script('window.__manual=1'); g.goto('http://localhost:8099/index.html',wait_until='load'); g.wait_for_function('window.__k'); g.evaluate(open('pomoc/g0.js').read()+';0'); q=g.evaluate
    q("window.st=n=>{for(let i=0;i<n;i++)__k.step(.05)};window.T=()=>document.getElementById('toast').textContent;window.IDS=['meadow','forest','quarry','orchard','hala','marsh','steppe','dunes'];0")
    print('przy brzegu:',q("(()=>{const W=__k.W;for(const k of [...W.C.keys()])W.C.delete(k);W.me.G.position.set(0,0,15.2);W.look=0;W.s.coins=12;st(6);const e=W.edge();const o=[W.act?W.act.label+' '+W.act.sub:'brak akcji '+JSON.stringify([e&&e.L.id,W.me.G.position.z,W.here,W.landPrice(),W.s.coins,W.s.own])];W.send('buy','meadow');st(4);o.push(W.s.coins,JSON.stringify(W.s.lt),T());st(70);o.push(T(),'cena następnej '+W.landPrice());W.send('buy','forest');st(1);o.push(T());return o.join(' ; ')})()"))
    print('wszystkie:',q("(()=>{const W=__k.W,o=[];W.s.coins=1e5;for(const id of IDS.slice(1)){const c=W.landPrice();W.send('buy',id);st(70);o.push(c+' '+W.landType(id)+(W.own.size))}W.save();const a=JSON.stringify([W.s.lt,W.own.size,W.C.size]);__k.load('gra');const X=__k.W;o.push(a===JSON.stringify([X.s.lt,X.own.size,X.C.size]));return o.join(' ; ')})()"))
    q("(()=>{__k.goal().zoom=.45;st(60);__k.draw();__k.draw();__k.draw()})()"); g.screenshot(path='obrazy/zie.png')
    print('losowanie 4000:',q("(()=>{const W=__k.W,o={};W.s.own=[];W.s.lt={};for(let i=0;i<4000;i++){const t=W.drawLand();o[t]=(o[t]||0)+1}return JSON.stringify(o)})()"))
    print('stary zapis bez rodzajów:',q("(()=>{const s=__k.W.dump(false);s.own=['quarry','forest'];delete s.lt;__k.load('gra',{s,reset:1});return IDS.filter(i=>__k.W.s.own.includes(i)).map(i=>i+'='+__k.W.landType(i)).join()+' następna '+__k.W.landPrice()})()"))
    b.close()
