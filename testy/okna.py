from playwright.sync_api import sync_playwright
with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist'])
    g=b.new_page(viewport={'width':393,'height':760},has_touch=True,is_mobile=True); g.route('**/fonts.g*/**',lambda r:r.abort()); g.on('pageerror',lambda e:print('ERR',str(e)[:700])); g.add_init_script('window.__manual=1;window.__stara=1'); g.goto('http://localhost:8099/index.html',wait_until='load'); g.wait_for_function('window.__k',timeout=60000)
    c=g.context.new_cdp_session(g)
    def tap(x,y,ms=60):
        c.send('Input.dispatchTouchEvent',{'type':'touchStart','touchPoints':[{'x':x,'y':y}]}); g.wait_for_timeout(ms); o=opn(); c.send('Input.dispatchTouchEvent',{'type':'touchEnd','touchPoints':[]}); return o
    opn=lambda: g.evaluate("[...document.querySelectorAll('.sheet')].filter(s=>!s.hidden).map(s=>s.id).join()")
    g.evaluate("()=>{__k.load('gra',{reset:1});__k.W.s.pal=[];__k.W.s.order=null;__k.W.syncPals&&__k.W.syncPals()}")
    mid=lambda q: g.evaluate("(q)=>{const r=document.querySelector(q).getBoundingClientRect();return [r.x+r.width/2,r.y+r.height/2]}",q)
    pos=g.evaluate("[__k.W.boardAt,__k.W.saleAt,[18,3.9]]")
    for n,(x,z) in zip(['shop','sell','exp'],pos):
        for ms in (60,700):
            g.evaluate("([x,z])=>{const W=__k.W;W.setPick(null);W.me.G.position.set(x,0,z);for(let i=0;i<8;i++)__k.step(.05);__k.draw()}",[x,z+(0 if n=='exp' else 1.3)])
            L=g.evaluate("document.querySelector('#main').textContent"); d=tap(*mid('#main'),ms); g.wait_for_timeout(700); a=opn()
            tap(196,8); g.wait_for_timeout(150); t=opn()
            if ms==60: g.screenshot(path=f'obrazy/ok_{n}.png')
            tap(*mid(f'#{n} .x')); g.wait_for_timeout(150); print(n,ms,'przycisk',L,'| w trakcie:',d,'| po puszczeniu:',a,'| po tle:',t,'| po X:',repr(opn()))
        r=g.evaluate("([x,z,n])=>{const W=__k.W,f={};W.me.G.position.set(x,0,z);for(let i=0;i<8;i++)__k.step(.05);for(let X=30;X<370;X+=15)for(let Y=180;Y<560;Y+=15){__k.tap(X,Y);const o=[...document.querySelectorAll('.sheet')].find(s=>!s.hidden),P=document.querySelector('#pick');let k=o?'otwiera '+o.id:P.hidden?'':'lista '+[...P.children].map(b=>b.textContent).join('/');if(o)o.querySelector('.x').click();P.hidden=true;W.setPick(null);if(k){(f[k]||=[]).push([X,Y])}}return Object.entries(f).filter(([k])=>/otwiera|Skup|Zam|Łódź/.test(k)).map(([k,v])=>k+' x'+v.length)}",[x,z+(0 if n=='exp' else 1.3),n]); print('  ',r)
    b.close()
