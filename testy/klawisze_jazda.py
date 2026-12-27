# pojazdy z klawiatury: W gaz, S hamulec i wsteczny, A i D skręt względem pojazdu, w każdym ustawieniu i z przyczepą; gałka działa po staremu
from playwright.sync_api import sync_playwright
import math
with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--use-angle=swiftshader','--enable-unsafe-swiftshader'])
    g=b.new_page(viewport={'width':1100,'height':720}); g.route('**/fonts.g*/**',lambda r:r.abort()); g.on('pageerror',lambda e:print('ERR',str(e)[:900])); g.add_init_script('window.__manual=1;window.__stara=1'); g.goto('http://localhost:8099/index.html',wait_until='load'); g.wait_for_function('window.__k'); g.evaluate(open('pomoc/g0.js').read()+';0')
    H=open('ladunki.py').read(); H=H[H.index('g.evaluate("""')+14:]; H=H[:H.index('""")')]; g.evaluate(H); q=g.evaluate
    def new(t,r,tow=None): q("([t,r,tow])=>{N0();window.V=null;const i=G.veh(t,0,0,r);V=W.s.veh[W.s.veh.length-1];if(tow){G.veh(tow,-Math.sin(r)*2.6,-Math.cos(r)*2.6,r)}at(0,0,0);W.send('in',V.i);st(3);if(tow){W.send('hitch',V.i,W.s.veh.find(v=>v.t===tow).i);st(3)}}",[t,r,tow])
    def hold(keys,s):
        for k in keys: g.keyboard.down(k)
        q(f"for(let i=0;i<{int(s*30)};i++)__k.step(1/30)")
        for k in keys: g.keyboard.up(k)
        q("__k.step(1/30)")
    # położenie w układzie pojazdu na starcie: [do przodu, w lewo], obrót w stopniach w lewo
    def rel(r): return q("(r)=>{const m=W.me.G.position,f=m.x*Math.sin(r)+m.z*Math.cos(r),l=m.x*Math.cos(r)-m.z*Math.sin(r);let a=W.vr-r;a=Math.atan2(Math.sin(a),Math.cos(a));return `przód ${f.toFixed(1)} lewo ${l.toFixed(1)} obrót ${(a*57.3).toFixed(0)}° v ${W.vs.toFixed(1)}`}",r)
    for t in ('quad','tractor','loader','combine'):
        o=[]
        for r in (0,2.2):
            new(t,r); hold(['w'],1.5); o.append('W: '+rel(r)); hold(['w','a'],1); o.append('W+A: '+rel(r))
            new(t,r); hold(['w'],1.2); hold(['w','d'],1); o.append('W+D: '+rel(r))
            new(t,r); hold(['w'],1.5); x=q("W.vs"); hold(['s'],.5); o.append(f'hamuje {x:.1f}→'+rel(r)); hold(['s'],1.5); o.append('cofa: '+rel(r))
            new(t,r); hold(['s'],.5); hold(['s','a'],1); o.append('S+A: '+rel(r))
            new(t,r); hold(['a'],1); o.append('samo A: '+rel(r))
        print(t,'\n   '+'\n   '.join(o))
    new('tractor',1,'trailer'); hold(['w'],2); hold(['w','a'],1.5); print('z przyczepą',rel(1),q("(()=>{const v=W.s.veh.find(v=>v.t==='trailer');return Math.hypot(v.x-V.x,v.z-V.z).toFixed(1)})()"))
    new('tractor',0); q("W.keys=null"); print('na ekranie, w lewo z siedzenia:',q("(()=>{const m=W.me.G.position,a=__k.px({x:m.x,y:0,z:m.z}),f=__k.px({x:m.x,y:0,z:m.z+2}),l=__k.px({x:m.x+2,y:0,z:m.z});const c=(f[0]-a[0])*(l[1]-a[1])-(f[1]-a[1])*(l[0]-a[0]);return c<0?'zgodnie':'ODWROTNIE'})()"))
    q("(()=>{V=0})()"); new('quad',0); q("W.keys=0"); print('pieszo bez zmian:',q("(()=>{W.send('out',V.i);st(3);delete W.runMe;return !W.drv()})()")); x=q("[W.me.G.position.x,W.me.G.position.z]"); hold(['d'],1); y=q("[W.me.G.position.x,W.me.G.position.z]"); print('   D pieszo',[round(y[i]-x[i],1) for i in (0,1)])
    b.close()
