# zwierzęta nie wchodzą w siebie: tułów i głowa zderzają się osobno; nikt nie wypada z zagrody
import os
from playwright.sync_api import sync_playwright
os.makedirs('obrazy',exist_ok=True)
with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--use-angle=swiftshader','--enable-unsafe-swiftshader'])
    g=b.new_page(viewport={'width':900,'height':620}); g.route('**/fonts.g*/**',lambda r:r.abort()); g.on('pageerror',lambda e:print('ERR',str(e)[:900])); g.add_init_script('window.__manual=1;window.__stara=1'); g.goto('http://localhost:8099/index.html'); g.wait_for_function('window.__k'); g.evaluate(open('pomoc/g0.js').read()+';0')
    H=open('ladunki.py').read(); H=H[H.index('g.evaluate("""')+14:]; H=H[:H.index('""")')]; g.evaluate(H); q=g.evaluate
    q("""window.pen=(x0,z0,x1,z1)=>{for(let x=x0;x<=x1;x++)for(let z=z0;z<=z1;z++)if(x===x0||x===x1||z===z0||z===z1)W.C.set(x+','+z,{t:'fence',r:0});W.dirty=1};
    // głębokość wejścia głowy w cudze ciało, liczona niezależnie od gry: głowa krowy 0.85 m przed środkiem, promień 0.25, tułów 0.33
    window.wady=()=>{let n=0,w=0;const l=W.s.ani;for(const a of l)for(const b of l)if(a!==b){n++;const s=a.br0/.62,t=b.br0/.62,hx=a.x+Math.sin(a.r)*.85*s,hz=a.z+Math.cos(a.r)*.85*s;for(const o of [-.3,0,.35,.85]){const d=Math.hypot(b.x+Math.sin(b.r)*o*t-hx,b.z+Math.cos(b.r)*o*t-hz);if(d<(o>.8?.36:.44)*t){w++;break}}}return w};0""")
    for n,w,h in ((8,8,6),(14,8,6)):
        print(n,'krów w zagrodzie',w,'x',h,':',q("""([n,w,h])=>{N0();pen(-5,-3,-5+w+1,-3+h+1);for(let i=0;i<n;i++)G.ani('cow',-3.5+(i%5)*1.5,-1.2+(i/5|0)*1.9);let bad=0,k=0,out=0,mv=0;for(let i=0;i<6000;i++){__k.step(.05);if(i>200&&i%20===0){k++;bad+=wady();for(const a of W.s.ani){if(a.v>.05)mv++;if(a.x<-4.2||a.x>-4+w+.2||a.z<-2.2||a.z>-2+h+.2)out++}}}return `średnio ${(bad/k).toFixed(2)} głów w cudzym ciele, poza zagrodą ${out}, w ruchu ${(mv/k/n*100).toFixed(0)}%`}""",[n,w,h]))
    q("__k.goal().zoom=1.6;at(0,.5,0);st(20);__k.draw();__k.draw();__k.draw()"); g.screenshot(path='obrazy/tlok.png')
    print('czas na klatkę, 60 zwierząt:',q("(()=>{N0();const K=['cow','horse','sheep','pig','goat','hen'];for(let i=0;i<60;i++)G.ani(K[i%6],-10+(i%10)*2,-8+(i/10|0)*2.2);st(10);const t=performance.now();for(let i=0;i<300;i++)W.spread(.03);return ((performance.now()-t)/300).toFixed(3)+' ms'})()"))
    b.close()
