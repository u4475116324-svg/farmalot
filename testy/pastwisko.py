# pastwiska: same się pasą latem, przy zagęszczeniu wyjadają trawę, zimą potrzebna karma, trawa odrasta; złożony dźwig statku
from playwright.sync_api import sync_playwright
with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist'])
    g=b.new_page(viewport={'width':393,'height':760}); g.route('**/fonts.g*/**',lambda r:r.abort()); g.on('pageerror',lambda e:print('ERR',str(e)[:900])); g.add_init_script('window.__manual=1;window.__stara=1'); g.goto('http://localhost:8099/index.html',wait_until='load'); g.wait_for_function('window.__k'); g.evaluate(open('pomoc/g0.js').read()+';0')
    J="""([n,y,mins,shot])=>{__k.load('gra',{reset:1});G.rich();const W=__k.W;W.s.ani.length=0;W.s.pal=[];W.s.order=null;const x0=-6,x1=5,z0=-6,z1=5;
      for(let x=x0;x<=x1;x++)for(const z of [z0,z1])W.C.set(x+','+z,{t:'fence'});for(let z=z0;z<=z1;z++)for(const x of [x0,x1])W.C.set(x+','+z,{t:'fence'});W.dirty=true;W.s.tm=y*3600+650;
      for(let i=0;i<n;i++)G.ani('cow',-3+(i%4)*2,-3+(i>>2)*2,{n1:.8,n2:1,n3:.9,hl:1,b:1.5});for(let i=0;i<20;i++)__k.step(.05);const T=W.s.tm,o=[];const P=W.penOf(0,0);
      for(let t=0;t<mins*60;t+=.1){__k.step(.1);for(const a of W.s.ani)a.n2=1;if(t%480<.1){const l=W.s.ani;o.push(`${(t/60).toFixed(0)}min: trawa ${(W.penGrass(W.penOf(0,0))*100).toFixed(0)}% najedzenie ${(l.reduce((s,a)=>s+a.n1,0)/Math.max(1,l.length)).toFixed(2)} pastwisko ${(l.reduce((s,a)=>s+(a.gz||0),0)/Math.max(1,l.length)).toFixed(2)} (${l.length})`)}}
      return `krów ${n}, pora ${y}, pole ${P&&P.n} (wystarczy dla ${W.feeds(P).toFixed(1)}): `+o.join('; ')+' | '+W.penText(W.penOf(0,0)).slice(0,300)}"""
    import sys
    for q in ([4,0.55,50],[9,0.55,50],[16,0.55,50],[4,2.4,16],[4,3.3,16]): print(g.evaluate(J,q+[0]))
    b.close()
