# belka zwierzęcia z ikoną lupy, imiona, wyszukiwarka i filtry w stadzie i w gabinecie, zbliżanie widoku i zdjęcia, ciasny pasek u góry
from playwright.sync_api import sync_playwright
import os
os.makedirs('obrazy',exist_ok=True)
with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist'])
    g=b.new_page(viewport={'width':393,'height':760},has_touch=True,is_mobile=True); g.route('**/fonts.g*/**',lambda r:r.abort()); g.on('pageerror',lambda e:print('ERR',str(e)[:900])); g.add_init_script('window.__manual=1;window.__stara=1'); g.goto('http://localhost:8099/index.html',wait_until='load'); g.wait_for_function('window.__k',timeout=60000); g.evaluate(open('pomoc/g0.js').read()+';0')
    g.evaluate("""()=>{__k.load('gra',{reset:1});const W=window.W=__k.W;G.rich();W.C.clear();W.dirty=true;W.s.pal=[];W.s.order=null;W.s.goods={};W.s.coins=1500;W.s.tools.lupa=1;W.s.ani.length=0;window.st=n=>{for(let k=0;k<n;k++)__k.step(.05)};window.$=q=>document.querySelector(q);
      const K=['horse','horse','cow','sheep','goat','hen','hen','cat','dog','pig','pony','duck'];window.A=K.filter(k=>__k.W&&k).map((k,i)=>W.ani(G.ani(k,-6+i%4*3.2,1+(i/4|0)*3))).filter(Boolean);A.forEach((a,i)=>{a.T=1;a.w=99;a.tx=a.x;a.tz=a.z;a.fo=null;a.xm=i%3===0?1:i%3===1?3:0});G.bld('lab',-7,-7);st(3);W.me.G.position.set(A[0].x+1.6,0,A[0].z+1);st(8);__k.draw()}""")
    g.wait_for_timeout(300); g.evaluate("__k.draw()"); g.screenshot(path='obrazy/li0.png')
    box=lambda q: g.evaluate("(q)=>{const e=document.querySelector(q);if(!e||e.hidden)return null;const r=e.getBoundingClientRect();return [r.x,r.y,r.width,r.height].map(Math.round)}",q)
    print('góra:',{q:box(q) for q in ['#menuB','#clk','#qI','#team','#bag','#tip','#zm','#quest']})
    # jedno dotknięcie zwierzęcia: belka z ikoną, dotknięcie belki: okno
    print('dotknięcie:',g.evaluate("""()=>{for(let X=60;X<340;X+=8)for(let Y=180;Y<520;Y+=8){W.setPick(null);__k.tap(X,Y);const P=$('#pick');if(P&&!P.hidden){P.hidden=true;continue}if(W.sel1&&W.sel1.key==='a'+A[0].i){st(1);__k.draw();return [X,Y]}}return 'nie trafiono'}""")); g.wait_for_timeout(300); g.evaluate("()=>{st(4);__k.draw()}"); g.wait_for_timeout(100)
    print('belka:',g.evaluate("[$('#tip').hidden,$('#tip').className,$('#tip').innerText]"),box('#tip')); g.screenshot(path='obrazy/li1.png')
    r=box('#tip'); g.touchscreen.tap(r[0]+r[2]-20,r[1]+r[3]/2); g.wait_for_timeout(400); print('po dotknięciu belki okno:',g.evaluate("[!$('#insp').hidden,$('#inH').textContent,$('#inB').hidden]"))
    # imię
    g.evaluate("$('.nmb').click()"); g.wait_for_timeout(100); g.fill('#inN','  Śnieżka <b>2 '); g.screenshot(path='obrazy/li2.png'); g.keyboard.press('Enter'); g.wait_for_timeout(100); g.evaluate("()=>{st(2);__k.draw()}"); g.wait_for_timeout(500); print('imię:',g.evaluate("[A[0].nm,$('#inH').textContent]"))
    # zdjęcie
    g.evaluate("$('.pho').click()"); g.wait_for_timeout(300); print('zdjęcie:',g.evaluate("[...document.querySelectorAll('.bigp button')].map(b=>b.textContent)")); g.screenshot(path='obrazy/li3.png')
    g.evaluate("[...document.querySelectorAll('.bigp button')].find(b=>b.textContent.includes('3')).click()"); g.wait_for_timeout(300); g.screenshot(path='obrazy/li4.png'); g.evaluate("__k.openSheet(null)")
    # stado
    names="[...document.querySelectorAll('#flR .beast strong')].map(e=>e.firstChild.textContent)"
    g.evaluate("()=>{A[5].nm='Zofia';A[1].nm='Grom';__k.openSheet('flock')}"); g.wait_for_timeout(700); g.screenshot(path='obrazy/li5.png'); print('stado:',g.evaluate(names))
    for q in ['sniezka','kon','KOŃ grom','zof kura','nic takiego']: g.fill('#flF input',q); print('szukam',q,'->',g.evaluate(names),g.evaluate("$('#flR .mut').textContent"),g.evaluate("document.activeElement===$('#flF input')"))
    g.fill('#flF input','')
    S=lambda i,v: g.evaluate("([i,v])=>{const s=document.querySelectorAll('#flF select')[i];s.value=v;s.onchange()}",[i,v])
    print('gatunki:',g.evaluate("[...document.querySelectorAll('#flF select')[0].options].map(o=>o.text)"))
    for v in ['l','g','z','f','m','y','c']: S(1,v); print('pokaż',v,g.evaluate("$('#flR .mut').textContent"))
    S(1,''); S(2,'name'); print('po imieniu:',g.evaluate(names)); S(2,'t:pow'); print('siła:',g.evaluate("[...document.querySelectorAll('#flR .tv')].map(e=>e.textContent)")); g.wait_for_timeout(400); g.screenshot(path='obrazy/li6.png'); S(2,'odds')
    # z listy do okna i z powrotem, filtr zostaje
    g.fill('#flF input','grom'); g.evaluate("$('#flR .beast').click()"); g.wait_for_timeout(200); print('okno z listy:',g.evaluate("[$('#inH').textContent,$('#inB').hidden]")); g.evaluate("()=>[...document.querySelectorAll('#inL .four button')].find(b=>b.textContent==='Geny').click()"); g.wait_for_timeout(200); g.evaluate("$('#inL .help').open=true"); g.screenshot(path='obrazy/li7.png'); g.evaluate("()=>{$('#inL .help').open=false;$('#inL').scrollTop=0}"); g.wait_for_timeout(100); g.screenshot(path='obrazy/li8.png'); g.evaluate("$('#inL').scrollTop=520"); g.wait_for_timeout(100); g.screenshot(path='obrazy/li9.png'); print('geny:',g.evaluate("$('#inL').innerText.replace(/\\n+/g,' · ')")[:700])
    g.evaluate("$('#inB').click()"); g.wait_for_timeout(200); print('powrót:',g.evaluate("[$('#flF input').value]"),g.evaluate(names)); g.evaluate("__k.openSheet(null)")
    # gabinet
    g.evaluate("()=>{W.me.G.position.set(-5.7,0,-3.4);st(4);__k.draw()}"); print('akcja:',g.evaluate("W.act&&W.act.label")); g.evaluate("()=>{__k.openSheet('flock','lab')}"); g.wait_for_timeout(600); print('gabinet:',g.evaluate("$('#flT').textContent"),g.evaluate(names),g.evaluate("[...document.querySelectorAll('#flR .one1')].map(e=>[e.textContent,e.disabled])")); g.screenshot(path='obrazy/li10.png')
    c=g.evaluate("W.s.coins"); g.evaluate("$('#flR .one1').click()"); g.evaluate("()=>{st(4);__k.draw()}"); g.wait_for_timeout(700); print('po badaniu:',g.evaluate(names),c,'->',g.evaluate("W.s.coins")); g.evaluate("__k.openSheet(null)")
    # zbliżenie
    z=[]
    for i in range(4): g.evaluate("$('#zm').click()"); g.evaluate("()=>{for(let i=0;i<40;i++){st(1)}__k.draw()}"); z.append(g.evaluate("$('#zm').textContent")); g.screenshot(path=f'obrazy/liz{i}.png')
    print('zbliżenia:',z)
    # cel i pora dnia
    g.evaluate("$('#clk').click()"); g.evaluate("__k.draw()"); print('zegar:',g.evaluate("$('#toast').textContent")); g.evaluate("$('#qI').click()"); g.evaluate("()=>{st(1);__k.draw()}"); print('cel:',g.evaluate("[$('#quest').hidden,$('#quest').innerText,$('#qI').innerText]")); g.screenshot(path='obrazy/li11.png')
    # zapis i oszustwa
    print('zapis:',g.evaluate("()=>JSON.parse(JSON.stringify(W.dump(false))).ani.filter(a=>a.nm).map(a=>a.nm)"))
    print('oszustwa:',g.evaluate("()=>{W.send('name',A[2].i,'x'.repeat(400));W.send('name',A[3].i,{a:1});W.send('name','zz','Ala');W.send('name',A[4].i,'<img src=x>');st(1);return [A[2].nm&&A[2].nm.length,A[3].nm,A[4].nm]}"))
    b.close()
