from playwright.sync_api import sync_playwright
import io
from PIL import Image
with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist'])
    g=b.new_page(viewport={'width':900,'height':640}); g.route('**/fonts.g*/**',lambda r:r.abort()); g.on('pageerror',lambda e:print('ERR',str(e)[:700])); g.add_init_script('window.__manual=1;window.__stara=1'); g.goto('http://localhost:8099/'); g.wait_for_function('window.__k',timeout=8000); g.evaluate(open('pomoc/g0.js').read()+';0')
    im=Image.new('RGB',(1800,1920)); n=0
    for d,lv in ((0,0),(1,1),(2,2)):
        print(g.evaluate("""([d,lv])=>{__k.load('gra',{reset:1});G.rich();const W=__k.W;W.s.coins=9999;W.s.order=null;W.s.pal=[];W.s.tm=d*360+40;for(const s of ['#stick','#acts','#toast','#labels'])document.querySelector(s).style.display='none';W.me.G.position.set(18,0,4.1);for(let i=0;i<9;i++)__k.step(.05);W.send('exgo',lv);for(let i=0;i<30;i++)__k.step(.05);__k.goal().zoom=.8;for(let i=0;i<40;i++)__k.step(.03);__k.draw();const I=W.xP.isl;const m={};I.forEach(i=>m[i.gx+','+i.gz]=1);let t='';for(let z=-3;z<=3;z++){for(let x=0;x<=8;x++)t+=m[x+','+z]?'#':'.';t+='\\n'}return I.length+' parceli, komórek lądu '+W.xl.size+' stawy '+W.xP.ponds.length+' skały '+W.xP.cells.filter(c=>c[2].t==='rock').length+' dzikich '+W.s.ani.filter(a=>a.wild&&a.x>250).length+'\\n'+t}""",[d,lv])); im.paste(Image.open(io.BytesIO(g.screenshot())),(n%2*900,n//2*640)); n+=1
        g.evaluate("()=>{const W=__k.W,I=W.xP.isl[Math.floor(W.xP.isl.length*.6)];W.me.G.position.x=I.x;W.me.G.position.z=I.z;__k.goal().zoom=.33;for(let i=0;i<50;i++)__k.step(.03);__k.draw()}"); im.paste(Image.open(io.BytesIO(g.screenshot())),(n%2*900,n//2*640)); n+=1
    im.save('y1.png')
    print(g.evaluate("""()=>{const W=__k.W;__k.openSheet('menu');const v=!document.querySelector('#exB').hidden;document.querySelector('#exB').click();for(let i=0;i<220;i++)__k.step(.05);__k.openSheet('menu');return ['menu',v,W.me.G.position.x,!!W.s.ex,document.querySelector('#exB').hidden].join(' ')}""")); b.close()
