# zwierzęta i pojazdy: płynne ruszanie, ucieczka spod kół, lekkie i ciężkie potrącenia
from playwright.sync_api import sync_playwright
with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist'])
    g=b.new_page(viewport={'width':393,'height':760}); g.route('**/fonts.g*/**',lambda r:r.abort()); g.on('pageerror',lambda e:print('ERR',str(e)[:900])); g.add_init_script('window.__manual=1;window.__stara=1'); g.goto('http://localhost:8099/index.html',wait_until='load'); g.wait_for_function('window.__k'); g.evaluate(open('pomoc/g0.js').read()+';0')
    print(g.evaluate("""()=>{const o=[];
    const run=(t,k,ani,speed,n)=>{let hit=0,dead=0,hl=0,maxda=0;for(let q=0;q<n;q++){__k.load('gra',{reset:1});const W=__k.W;W.C.clear();W.s.ani.length=0;W.s.pal=[];W.s.order=null;W.dirty=true;W.s.tm=600;const i=G.veh(t,0,-10,0);W.me.G.position.set(0,0,-8.5);__k.step(.03);W.send('in',i);let F=[0,speed];const r=W.runMe.bind(W);W.runMe=(dt,q)=>{W.vx=F[0];W.vz=F[1];r(dt,q)};for(let j=0;j<4;j++)__k.step(.03);W.me.G.position.set(0,0,-10);W.vr=0;W.vs=0;
      const a=W.s.ani[W.s.ani.push(W.fixAni({i:W.s.nid++,k,x:(q%5-2)*.15,z:1,r:q,T:.8,wild:0,w:9,sx:'f',hl:1,n1:.9,n2:.9,n3:.9,...ani}))-1];let v0=0;const ty0=W.st.hit||0,i0=a.i;let m=1;
      for(let j=0;j<130;j++){__k.step(.03);maxda=Math.max(maxda,Math.abs(W.vs-v0)/.03);v0=W.vs;if(a.hl<m)m=a.hl;if(W.me.G.position.z>9)break}
      if(!W.s.ani.some(x=>x.i===i0))dead++;else if(m<.99)hit++;hl+=m}
      return `${t} ${speed>3?'pełny gaz':'powoli'} na ${k}${ani.zz?' śpi':''}${ani.rope?' na linie':''}${ani.hl<1?' słabe':''}: potrącone ${hit}, zabite ${dead} z ${n}, śr. zdrowie ${(hl/n).toFixed(2)}`};
    for(const k of ['hen','duck','sheep','pig','cow','horse','dog','cat'])o.push(run('quad',k,{},4.7,10));
    o.push(run('quad','hen',{},1.2,5),run('tractor','hen',{},4.7,10),run('tractor','cow',{},4.7,10),run('quad','sheep',{hl:.35},4.7,10),run('quad','hen',{rope:{x:0,z:1}},4.7,6),run('quad','cow',{rope:{x:0,z:1}},4.7,6),run('quad','dog',{rope:{x:0,z:1}},4.7,6),run('tractor','sheep',{rope:{x:0,z:1}},4.7,6),run('tractor','horse',{rope:{x:0,z:1}},4.7,6),run('quad','horse',{rope:{x:0,z:1}},4.7,6));
    return o.join('\\n')}"""))
    print(g.evaluate("""()=>{const o=[];for(const t of ['quad','tractor','loader','combine']){__k.load('gra',{reset:1});const W=__k.W;W.C.clear();W.s.ani.length=0;W.s.pal=[];W.s.order=null;W.dirty=true;const i=G.veh(t,0,-12,0);W.me.G.position.set(0,0,-10.5);__k.step(.03);W.send('in',i);let F=[0,0];const r=W.runMe.bind(W);W.runMe=(dt,q)=>{W.vx=F[0];W.vz=F[1];r(dt,q)};for(let j=0;j<4;j++)__k.step(.03);W.me.G.position.set(0,0,-12);W.vr=0;const L=[];const st=n=>{for(let k=0;k<n;k++){__k.step(.03);if(k%7==6)L.push(W.vs.toFixed(1))}};F=[0,4.7];st(56);L.push('|');F=[0,0];st(70);o.push(t+' gaz i puszczenie: '+L.join(' ')+' z='+W.me.G.position.z.toFixed(1))}return o.join('\\n')}"""))
    b.close()
