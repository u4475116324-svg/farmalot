# pokój otwierany sam przy starcie i dołączanie samo do znajomego
from playwright.sync_api import sync_playwright
import json
play=open('pomoc/play.js').read()
CFG="window.FARMALOT={pokoje:true,idGry:'test',maksGraczy:8,turn:[],relays:['ws://localhost:7777']};"
with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--disable-component-update','--disable-background-networking','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist','--disable-renderer-backgrounding','--disable-background-timer-throttling','--disable-features=WebRtcHideLocalIpsWithMdns'])
    err=[]
    def page(tag,name,col,hash=''):
        c=b.new_context(viewport={'width':412,'height':820},has_touch=True); g=c.new_page(); g.on('console',lambda m:err.append(tag+' '+m.text[:200]) if m.type=='error' and 'ERR_' not in m.text else None); g.on('pageerror',lambda e:err.append(tag+' '+str(e)[:500]))
        g.route('**/config.js*',lambda r:r.fulfill(body=CFG,content_type='text/javascript')); g.route('**/fonts.g*/**',lambda r:r.abort())
        g.add_init_script('window.__manual=1;window.__stara=1;try{localStorage.setItem("kepa-ja",JSON.stringify({n:"%s",c:%d}))}catch(e){}'%(name,col)); g.goto('http://localhost:8099/index.html'+hash); g.wait_for_function('window.__k',timeout=20000); g.evaluate(play+';0')
        g.evaluate("(()=>{let l=performance.now();setInterval(()=>{const t=performance.now();let d=Math.min(.4,(t-l)/1000);l=t;while(d>0){__k.step(Math.min(.04,d));d-=.04}},25)})()"); return g
    st=lambda g:g.evaluate("JSON.stringify([__k.net.mode,__k.W.auth,__k.W.C.size,[...__k.W.O.values()].map(p=>p.n),__k.net.msg||''])")
    def go(g,name,pw,host=False,listed=False,role=None):
        g.evaluate("__k.openSheet('crew')"); g.evaluate("([n,p,h,l,r])=>{const $=i=>document.getElementById(i);if(h){$('pH').click();if(l)$('rL').click()}$('rN').value=n;$('rP').value=p;if(r)$('ro_'+r).click();$('rGo').click()}",[name,pw,host,listed,role])
    TICK="(()=>{let l=performance.now();setInterval(()=>{const t=performance.now();let d=Math.min(.4,(t-l)/1000);l=t;while(d>0){__k.step(Math.min(.04,d));d-=.04}},25)})()"
    def rel(g): g.reload(); g.wait_for_function('window.__k',timeout=20000); g.evaluate(play+';0'); g.evaluate(TICK)
    def until(g,cond,s=60):
        for i in range(s*2):
            if g.evaluate(cond): return round(i/2,1)
            g.wait_for_timeout(500)
        return 'NIE'
    G=open('pomoc/g0.js').read()+';0'; q=lambda g,x:g.evaluate(x); act=lambda g:g.evaluate("(()=>{const W=__k.W;__k.step(.01);return W.act?W.act.label+' '+(W.act.sub||''):'-'})()")
    def put(g,x,z,lx,lz): g.evaluate("([x,z,a,b])=>{const p=__k.W.me.G.position;p.x=x;p.z=z;__k.W.look=Math.atan2(a,b)}",[x,z,lx,lz]); g.wait_for_timeout(500)
    INFO="JSON.stringify({docks:[...__k.W.docks.values()].map(d=>[d.n,d.x,d.z,+d.k.toFixed(2),d.on,d.out,d.s.coins,d.s.goods]),C:__k.W.C.size,ani:__k.W.s.ani.length,moje:__k.W.s.ani.filter(a=>a.f).length,monety:__k.W.s.coins,v:__k.W.v.coins})"
    ROLE=__import__('sys').argv[1] if len(__import__('sys').argv)>1 else 'd'
    NAME,PW='Wiejska Ekipa','kapusta7'
    txt=lambda g,i:q(g,"document.getElementById('%s').textContent"%i)
    M="JSON.stringify([__k.net.mode,__k.net.info&&__k.net.info.n,!!__k.net.lk,!!__k.net.auto,__k.net.msg||'',document.getElementById('toast').textContent.slice(0,70)])"
    A=page('A','Marek',0); go(A,NAME,PW,True); print('Marek zakłada',until(A,"__k.net.mode==='h'&&!__k.net.trying"))
    B=page('B','Ola',2); go(B,NAME,PW,role='r'); print('Ola dołącza ręcznie',until(B,"__k.net.mode==='g'&&!__k.W.auth"))
    q(A,"__k.openSheet('crew')"); q(B,"__k.openSheet('crew')"); A.wait_for_timeout(800)
    print('przełączniki',txt(A,'inK'),'|',txt(B,'inK')); A.click('#inK'); B.click('#inK'); A.wait_for_timeout(700); print('            ',txt(A,'inK'),'|',txt(B,'inK')); B.screenshot(path='obrazy/sam0.png')
    print('zapis',q(A,"localStorage.getItem('farmalot-autopokoj')"),q(B,"localStorage.getItem('farmalot-znajome')").replace(PW,'***'))
    q(A,"document.getElementById('ceGo').click()"); print('Marek zamknął, Ola u siebie',until(B,"__k.net.mode===null&&__k.W.auth",20)); A.wait_for_timeout(1500); print('  Marek nie otwiera drugi raz w tej grze:',q(A,M))
    rel(A); print('Marek włącza grę: pokój sam',until(A,"__k.net.mode==='h'&&!__k.net.trying"),q(A,M))
    q(B,"__k.openSheet(null)"); print('Ola gra u siebie, pytanie po',until(B,"!document.getElementById('ask').hidden",75),txt(B,'askT'),txt(B,'askY'))
    print('  odliczanie samo dołącza po',until(B,"__k.net.mode==='g'&&!__k.W.auth",40),q(B,M))
    rel(B); print('Ola odświeża: wraca',until(B,"__k.net.mode==='g'&&!__k.W.auth",40))
    q(B,"document.getElementById('ceGo').click()"); B.wait_for_timeout(1500); print('Ola wychodzi ręcznie',q(B,M)); B.wait_for_timeout(15000); print('  po 15 s dalej u siebie',q(B,M))
    rel(B); print('Ola włącza grę od nowa: dołącza od razu',until(B,"__k.net.mode==='g'&&!__k.W.auth",40),q(B,M))
    # odmowa
    q(B,"document.getElementById('ceGo').click()"); B.wait_for_timeout(1500); q(A,"document.getElementById('ceGo').click()"); A.wait_for_timeout(1500)
    rel(B); B.wait_for_timeout(26000); rel(A); until(A,"__k.net.mode==='h'&&!__k.net.trying"); print('pytanie po',until(B,"!document.getElementById('ask').hidden",75),txt(B,'askT'),txt(B,'askY')); B.screenshot(path='obrazy/sam1.png'); B.click('#askN'); B.wait_for_timeout(2000); print('  nie teraz',q(B,M))
    q(B,"__k.openSheet('crew')"); B.wait_for_timeout(800); print('lista',q(B,"document.getElementById('pK').innerText.replace(/\\n/g,' | ')")); B.screenshot(path='obrazy/sam2.png')
    B.click('#pK .peer button'); print('dołącz z listy',until(B,"__k.net.mode==='g'&&!__k.W.auth",40))
    # obaj mają włączone
    print('błędy',err); b.close()
