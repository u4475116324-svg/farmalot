# fizyka lassa na zdjęciach: rzut, pętla na szyi, zaciągnięta lina, pudło i zwijanie; blokada spamowania
from playwright.sync_api import sync_playwright
import os
os.makedirs('obrazy',exist_ok=True)
with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist'])
    g=b.new_page(viewport={'width':393,'height':760}); g.route('**/fonts.g*/**',lambda r:r.abort()); g.on('pageerror',lambda e:print('ERR',str(e)[:900])); g.add_init_script('window.__manual=1;window.__stara=1'); g.goto('http://localhost:8099/index.html',wait_until='load'); g.wait_for_function('window.__k'); g.evaluate(open('pomoc/g0.js').read().split(';G.cinch')[0]+';0')
    print(g.evaluate("""()=>{__k.load('gra',{reset:1});const W=window.W=__k.W;G.rich();W.s.goods={};W.s.pal=[];W.s.order=null;W.s.coins=9999;Object.assign(W.s.tools,{lasso:1,rope:9});W.me.G.position.set(18,0,4.1);__k.step(.03);W.send('exgo',2);window.st=n=>{for(let k=0;k<n;k++)__k.step(.033)};st(15);const pos=W.me.G.position;const a=window.A=W.s.ani.find(a=>a.wild&&a.x>250&&a.k==='horse')||W.s.ani.find(a=>a.wild&&a.x>250&&a.k==='pony');
      for(let u=0;u<60;u++){const v=u*.7,x=a.x+Math.sin(v)*5,z=a.z+Math.cos(v)*5;if(W.isLand(Math.floor(x),Math.floor(z))!==undefined&&W.free(x,z,.6)){pos.x=x;pos.z=z;break}}st(5);__k.goal().zoom=2;st(20);__k.draw();return a.k}"""))
    S=lambda n:(g.evaluate("__k.draw()"),g.screenshot(path=f'obrazy/ls{n}.png'))
    g.evaluate("()=>{W.prep('lasso',A);st(2);W.throwNow();st(6)}"); S(0); g.evaluate("st(10)"); S(1); print('po locie',g.evaluate("[A.lo,W.act.label]")); g.evaluate("()=>{W.send('cinch',A.i);st(14)}"); S(2); print('zaciągnięte',g.evaluate("[A.ls,W.act.label]"))
    g.evaluate("()=>{W.send('unlasso',A.i);st(40);W.prep('lasso',A);W.tg.x=4;W.tg.z=-3;st(1);W.throwNow();st(22)}"); S(3); print('pudło',g.evaluate("[W.act&&W.act.label+' '+W.act.sub,W.act&&W.act.miss,W.reeling()]")); g.evaluate("st(12)"); S(4)
    print('spam: rzutów w 10 s',g.evaluate("()=>{let n=0;const s=W.say.bind(W);W.say=(...e)=>{if(e[0]==='thr')n++;s(...e)};for(let i=0;i<300;i++){W.stm=1;const p=W.me.G.position;W.send('throw','lasso',p.x+5,p.z);st(1)}return n}"))
    b.close()
