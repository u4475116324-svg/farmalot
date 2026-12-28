# pozy gracza przy pracy: czy gra wybiera właściwy ruch do czynności; do tego zrzuty z bliska przy stanowiskach
import os
from playwright.sync_api import sync_playwright
os.makedirs('obrazy',exist_ok=True)
with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist'])
    g=b.new_page(viewport={'width':430,'height':800},device_scale_factor=2); g.route('**/fonts.g*/**',lambda r:r.abort()); g.on('pageerror',lambda e:print('ERR',str(e)[:900])); g.add_init_script('window.__manual=1;window.__stara=1')
    g.goto('http://localhost:8099/index.html',wait_until='load'); g.wait_for_function('window.__k'); g.evaluate(open('pomoc/g0.js').read()+';0'); H=open('ladunki.py').read(); H=H[H.index('g.evaluate("""')+14:]; H=H[:H.index('""")')]; g.evaluate(H); q=g.evaluate
    q("""(()=>{window.put=(t,x,z,r=0)=>{W.C.set(x+','+z,{t,r,b:undefined});W.dirty=1};N0();G.rich();W.s.goods={wheat:30,flour:30,apple:20,milk:20,egg:8,wool:8,sugar:4};W.s.mat.wood=20;W.s.t=600;put('zarna',2,0);put('prasa',5,0);put('maslnica',8,0);put('krosno',2,4);put('piec',5,4);put('beczka',8,4)})()""")
    R=q("""(()=>{const o=[];return Object.keys(W.me).filter(k=>/act|tool/.test(k)).join()})()"""); print(R)
    import json
    for i,(k,x,z,n) in enumerate([('flour',2,0,6),('juice',5,0,6),('butter',8,0,4),('cloth',2,4,2),('bread',5,4,2),('cheese',8,4,2)]):
        print(k,q(f"(()=>{{at({x}.5,{z}+1.55,3.14);st(3);W.brewNow({x},{z},'{k}',{n});st({55 if i==4 else 95});__k.draw();return [W.me.act,W.me.tool,W.job&&W.job.kind].join()}})()"))
        g.screenshot(path=f'obrazy/po{i}.png',clip={'x':135,'y':200,'width':190,'height':190})
    for k,x,z in [('juice',5,0),('cloth',2,4)]:
        print(k,q(f"(()=>{{W.C.get('{x},{z}').bn=0;W.C.get('{x},{z}').rd=0;W.s.goods.apple=20;W.s.goods.wool=9;at({x}.5,{z}+1.55,3.14);st(3);W.brewNow({x},{z},'{k}',2);const o=[];for(let i=0;i<16;i++){{st(12);o.push(W.me.act+'/'+W.cell({x},{z}).bn+'/'+(W.act?W.act.label:'')+(W.job?'j':''))}}return o.join(' ')}})()"))
    b.close()
