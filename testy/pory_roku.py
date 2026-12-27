from playwright.sync_api import sync_playwright
import io
from PIL import Image
with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist'])
    g=b.new_page(viewport={'width':640,'height':440}); g.route('**/fonts.g*/**',lambda r:r.abort()); g.on('pageerror',lambda e:print('ERR',str(e)[:600])); g.on('console',lambda m:m.type=='error' and 'ERR_' not in m.text and print('CON',m.text[:700])); g.add_init_script('window.__manual=1;window.__stara=1'); g.goto('http://localhost:8099/'); g.wait_for_function('window.__k'); g.evaluate(open('pomoc/play.js').read()+';0'); g.evaluate(open('pomoc/g0.js').read()+';0')
    g.evaluate("""()=>{__k.load('gra',{reset:1});G.rich();const W=__k.W;for(const s of ['#stick','#acts','#toast'])document.querySelector(s).style.display='none';W.s.ani.length=0;W.C.clear();G.bld('coop',-6,2);G.bld('barn',2,-14);G.bld('stable',-15,5);for(let i=0;i<9;i++)G.ani(i%3?'hen':'duck',-6+i,9+i%2,{sx:i?'f':'m'});for(const k of ['cow','cowred','sheep','goat','pig'])G.ani(k,4+Math.random()*4,-2+Math.random()*3);for(const k of ['horse','pony'])G.ani(k,-10,0);W.me.G.position.set(-3,0,8);W.dirty=true;__k.goal().zoom=1;
      window.set=(y,h)=>{W.s.tm=(y*2+1+h/24-8/24)*360;W.sea0=undefined};window.rep=()=>{const W=__k.W;const o={};for(const a of W.s.ani){const b=W.bAt(a.x,a.z),k=(b?b.t:'dwór')+(a.zz?'/śpi'+(a.zz>1?'':'!'):'');(o[k]||=[]).push(a.k)}return W.ck.text+' '+Object.entries(o).map(([k,l])=>k+': '+l.join(',')).join(' | ')+' rs '+W.s.ani.map(a=>(a.rs??0).toFixed(2)).join(' ')}}""")
    im=Image.new('RGB',(1280,1320)); n=0
    g.evaluate("set(1,17.5)")
    for i in range(12):
        t=g.evaluate("()=>{const t=performance.now();for(let i=0;i<600;i++)__k.step(.04);__k.draw();return ((performance.now()-t)/600).toFixed(2)+'ms '+rep()}"); print(t[:420])
        if i in (1,3,6,8,10): im.paste(Image.open(io.BytesIO(g.screenshot())),(n%2*640,n//2*440)); n+=1
        if i==5:
            g.evaluate("()=>{__k.W.me.G.position.set(-4,0,3.6)}")
            g.evaluate("()=>{__k.goal().zoom=2;for(let i=0;i<30;i++)__k.step(.03);__k.draw()}"); im.paste(Image.open(io.BytesIO(g.screenshot())),(n%2*640,n//2*440)); n+=1; g.evaluate("()=>{__k.W.me.G.position.set(-3,0,9);__k.goal().zoom=.8}")
    im.save('w2.png'); b.close()
