from playwright.sync_api import sync_playwright
with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist'])
    g=b.new_page(viewport={'width':393,'height':760},has_touch=True,is_mobile=True); g.route('**/fonts.g*/**',lambda r:r.abort()); g.on('pageerror',lambda e:print('ERR',str(e)[:700])); g.add_init_script('window.__manual=1;window.__stara=1'); g.goto('http://localhost:8099/'); g.wait_for_function('window.__k',timeout=8000); g.evaluate(open('pomoc/g0.js').read()+';0')
    V="(()=>{__k.draw();return getComputedStyle(document.querySelector('#a3')).display+' '+document.querySelector('#a3').offsetWidth+' tryb '+__k.W.build})()"
    g.evaluate("()=>{__k.load('gra',{reset:1});G.rich();const W=__k.W;W.s.coins=999;W.s.order=null;W.s.pal=[];W.s.inv.fence=5;W.me.G.position.set(18,0,4.1);for(let i=0;i<9;i++)__k.step(.05)}"); print('port',g.evaluate(V))
    g.evaluate("()=>{const W=__k.W;W.setBuild(true);W.send('exgo',0);for(let i=0;i<30;i++)__k.step(.05)}"); print('wyprawa',g.evaluate(V)); g.keyboard.press('b'); g.evaluate("()=>{const W=__k.W;W.send('place','fence',315,2,0);W.send('till',314,2);for(let i=0;i<5;i++)__k.step(.05)}"); print('po klawiszu B i probie płotu',g.evaluate(V),g.evaluate("JSON.stringify([__k.W.at(315,2),__k.W.at(314,2),__k.W.s.inv.fence])"))
    g.screenshot(path='obrazy/y2.png'); g.evaluate("()=>{const W=__k.W;W.send('exback');for(let i=0;i<30;i++)__k.step(.05)}"); print('po powrocie',g.evaluate(V)); b.close()
