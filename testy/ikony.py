# małe ikony: rzecz w ręce (wabienie), nasiona, karma, jedzenie; ekwipowanie w torbie
from playwright.sync_api import sync_playwright
import os
os.makedirs('obrazy',exist_ok=True)
with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist'])
    g=b.new_page(viewport={'width':393,'height':760},has_touch=True,is_mobile=True); g.route('**/fonts.g*/**',lambda r:r.abort()); g.on('pageerror',lambda e:print('ERR',str(e)[:900])); g.add_init_script('window.__manual=1;window.__stara=1')
    def start(): g.goto('http://localhost:8099/index.html',wait_until='load'); g.wait_for_function('window.__k',timeout=60000); g.evaluate(open('pomoc/g0.js').read()+';0')
    start(); BTN="()=>{for(let i=0;i<8;i++)__k.step(.05);__k.draw();return ['hand','seed'].map(i=>{const e=document.getElementById(i),r=e.getBoundingClientRect();return i+' '+(e.hidden?'-':e.ariaLabel+' ['+e.textContent+'] '+Math.round(r.width)+'px')}).join(' | ')+' lure '+__k.W.lure+' narzędzie '+__k.W.me.tool}"
    SET="""()=>{__k.load('gra',{reset:1});G.rich();const W=__k.W;window.W=W;W.s.order=null;W.s.pal=[];W.s.goods={carrot:14,apple:6,dung:3,hay:9};W.s.gq={};W.s.seeds={carrot:20,corn:5};W.s.ani.length=0;G.ani('sheep',4,8);G.ani('horse',0,9.5);W.me.G.position.set(2,0,8);W.dirty=true;__k.goal().zoom=1.4}"""
    tap=lambda t: g.evaluate("(t)=>{const e=[...document.querySelectorAll('#baL .tile')].find(q=>q.textContent.includes(t));e.click();return document.querySelector('#toast').textContent}",t)
    g.evaluate(SET); print('na start',g.evaluate(BTN)); g.screenshot(path='obrazy/ik0.png')
    g.evaluate("__k.openSheet('bags')"); print('obornik:',tap('obornik')); tap('marchew'); g.wait_for_timeout(500); g.screenshot(path='obrazy/ik1.png'); g.evaluate("__k.openSheet(null)"); print('w ręce',g.evaluate(BTN))
    g.tap('#hand'); print('wabi',g.evaluate(BTN)); g.evaluate("()=>{for(let i=0;i<80;i++)__k.step(.05);__k.draw()}"); g.screenshot(path='obrazy/ik2.png'); g.evaluate("__k.openSheet('bags')"); tap('jabłko'); g.evaluate("__k.openSheet(null)"); print('zmiana na jabłko',g.evaluate(BTN)); g.tap('#hand'); print('koniec wabienia',g.evaluate(BTN))
    g.evaluate("()=>{W.C.set('2,6',{t:'plot',r:0,q:.5,w:0,g:0,b:0});W.s.ani.length=0;W.me.G.position.set(2.5,0,7.6);W.look=Math.PI;W.dirty=true}"); print('grządka',g.evaluate(BTN),g.evaluate("W.act.label")); g.screenshot(path='obrazy/ik3.png'); g.tap('#seed'); print('po dotknięciu',g.evaluate(BTN),g.evaluate("document.querySelector('#toast').textContent"))
    start(); g.evaluate(SET); print('po odświeżeniu',g.evaluate(BTN)); g.evaluate("()=>{W.s.goods={}}"); print('skończyło się',g.evaluate(BTN))
    b.close()
