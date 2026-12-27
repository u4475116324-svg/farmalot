# skrzynia, magazyn, sprytne przekładanie, ciężar torby, taśma do skrzyni
from playwright.sync_api import sync_playwright
import os
os.makedirs('obrazy',exist_ok=True)
with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist'])
    g=b.new_page(viewport={'width':393,'height':760},has_touch=True,is_mobile=True); g.route('**/fonts.g*/**',lambda r:r.abort()); g.on('pageerror',lambda e:print('ERR',str(e)[:900])); g.add_init_script('window.__manual=1;window.__stara=1'); g.goto('http://localhost:8099/index.html',wait_until='load'); g.wait_for_function('window.__k',timeout=60000); g.evaluate(open('pomoc/g0.js').read()+';0')
    g.evaluate("""()=>{__k.load('gra',{reset:1});const W=__k.W;window.W=W;W.s.order=null;W.s.pal=[];W.s.coins=5000;G.free&&G.free();window.st=(n)=>{for(let i=0;i<n;i++)__k.step(.05)};
      W.s.goods={carrot:40,apple:12,egg:18,milk:5,wool:7,hay:33,dung:14,tomato:9,corn:20,wheat:11,beet:6,cabbage:4,'carrot*':3,pd:8,pk:6};W.s.gq={carrot:.8,tomato:.5};W.s.seeds={carrot:30,corn:8};W.s.mat={wood:22,stone:9,glass:3};W.s.inv={chest:2,fence:12,belt:6};W.s.tools={hoe:1,can:1,hammer:1,rope:2,axe:1};W.s.plans={store:1};
      for(const [x,z] of [[2,2],[3,2],[4,2],[2,3]])W.C.delete(x+','+z);W.me.G.position.set(2.5,0,3.9);W.look=Math.PI;W.C.set('2,2',{t:'chest',r:0});W.dirty=true;st(6);__k.draw()}""")
    D="()=>{const W=__k.W,T=W.at(2,2)&&W.at(2,2).st;return JSON.stringify({skrzynia:T||null,torba:[W.s.goods,W.s.gq,W.s.seeds,W.s.mat,W.s.inv]})}"
    print('akcja',g.evaluate("W.act&&W.act.label+' '+W.act.sub")); g.screenshot(path='obrazy/mag0.png')
    g.evaluate("()=>{__k.press();__k.release()}"); g.wait_for_timeout(500); g.screenshot(path='obrazy/mag1.png')
    tile=lambda half,name: g.evaluate("([h,n])=>{const e=[...document.querySelectorAll('#bxL .half')][h],b=[...e.querySelectorAll('.tile')].find(q=>q.textContent.includes(n));b.click();st(1);__k.draw()}",[half,name]) or g.wait_for_timeout(350) or g.evaluate("()=>{st(1);__k.draw()}")
    fast=lambda n: g.evaluate("(n)=>{const b=[...document.querySelectorAll('#bxL .opts button')].find(q=>q.textContent.startsWith(n));if(b.disabled)return 'WYŁ';b.click();st(1)}",n) or g.wait_for_timeout(350) or g.evaluate("()=>{st(1);__k.draw()}")
    tile(1,'marchew'); print('marchew cała',g.evaluate(D)); fast('Po 10'); tile(0,'marchew'); print('10 z powrotem',g.evaluate(D)); fast('Dołóż'); print('dołóż do swoich',g.evaluate(D)); fast('Całość'); fast('Odłóż'); print('zapasy',g.evaluate(D)); g.screenshot(path='obrazy/mag2.png')
    fast('Weź wszystko'); print('wszystko z powrotem',g.evaluate(D),'zadeklarowany ciężar',g.evaluate("[W.heavy(),W.bagMax()]"))
    g.evaluate("()=>{__k.openSheet('bags');__k.draw()}"); g.wait_for_timeout(500); g.screenshot(path='obrazy/mag3.png'); g.evaluate("()=>{document.querySelector('#baL').scrollTop=9999}"); g.screenshot(path='obrazy/mag4.png')
    print('pełna skrzynia',g.evaluate("()=>{W.s.goods.hay=500;W.send('stow',2,2,[['goods','hay',500],['goods','egg',-5],['tools','hoe',1],['goods','__proto__',1],['seeds','carrot',1.9]],0);st(1);const T=W.at(2,2).st;const o=[JSON.stringify(T),W.s.goods.hay,W.heavy()];W.send('take',2,2);o.push('zabranie pełnej',!!W.at(2,2));return o}"))
    print('taśma',g.evaluate("()=>{W.at(2,2).st={};W.C.set('4,2',{t:'belt',r:3,i:{k:'egg'}});W.C.set('3,2',{t:'belt',r:3});W.dirty=true;st(80);return JSON.stringify([W.at(2,2).st,W.at(4,2).i,W.at(3,2).i])}"))
    print('zapis',g.evaluate("()=>{const d=JSON.parse(JSON.stringify(W.dump(false)));return JSON.stringify(d.cells.filter(c=>c[2].t==='chest'))}"))
    print('magazyn',g.evaluate("""()=>{__k.openSheet(null);W.C.clear();W.dirty=true;G.bld('store',-3,-3);W.walls();st(4);const B=W.s.bld.at(-1);W.me.G.position.set(0,0,3);W.look=Math.PI;st(4);const o=[W.act&&W.act.label];const c=W.boxAt(-1,-1);o.push(c&&c.n);W.send('stow',-1,-1,W.all(W.s),0);st(2);o.push(JSON.stringify(B.st).length,W.s.goods);
      W.s.bld.push({i:999,t:'coop',x:6,z:6,r:0,s:1,m:{},w:0});o.push(W.needs(),W.forSite(B.st));__k.goal().zoom=1.5;st(5);__k.draw();return JSON.stringify(o)}""")); g.screenshot(path='obrazy/mag5.png')
    g.evaluate("()=>{W.me.G.position.set(0,0,.4);st(6);__k.goal().zoom=2.2;st(20);__k.draw()}"); print('w środku',g.evaluate("W.act&&W.act.label")); g.screenshot(path='obrazy/mag6.png')
    b.close()
