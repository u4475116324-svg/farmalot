# ziemia: wilgoć po deszczu, grzęźnięcie i zakopanie, żwir, odkopywanie, lina ciągnika, plac od rogu do rogu, zapis
import os
from playwright.sync_api import sync_playwright
os.makedirs('obrazy',exist_ok=True)
with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist'])
    g=b.new_page(viewport={'width':393,'height':760}); g.route('**/fonts.g*/**',lambda r:r.abort()); g.on('pageerror',lambda e:print('ERR',str(e)[:900])); g.on('console',lambda m:print('C',m.text[:1500]) if m.type=='error' and 'net::' not in m.text and '404' not in m.text else 0); g.add_init_script('window.__manual=1;window.__stara=1'); g.goto('http://localhost:8099/index.html',wait_until='load'); g.wait_for_function('window.__k'); g.evaluate(open('pomoc/g0.js').read()+';0')
    H=open('ladunki.py').read(); H=H[H.index('g.evaluate("""')+14:]; H=H[:H.index('""")')]; g.evaluate(H); q=g.evaluate; shot=lambda n:(q("__k.draw();__k.draw();__k.draw()"),g.screenshot(path=f'obrazy/bl{n}.png'))
    q("""N0();
    window.gas=(vx,vz,s,f)=>{const W=__k.W,o=W.runDrive;W.runDrive=function(d,t,v){this.vx=vx;this.vz=vz;return o.call(this,d,t,v)};let n=0;for(;n<s*30;n++){__k.step(1/30);if(f&&f())break}W.runDrive=o;W.vx=W.vz=0;return +(n/30).toFixed(1)};
    window.sucho=()=>{W.s.tm=1800*2+300;for(let t=0;t<14400;t+=20)if(__k.W.constructor){}};
    window.NW=0;const N1=N0;window.N0=()=>{N1();setW(NW)};
    window.setW=(w)=>{NW=w;const W=__k.W,f=Object.getPrototypeOf(W).runSoak;W.runSoak=function(dt){this.soak=w;this.ice=false;this.skT=9;f.call(this,dt)};for(let i=0;i<40;i++)__k.step(.1)};
    window.B=(t,x,z,r=0)=>{const v=G.veh(t,x,z,r);return W.s.veh[W.s.veh.length-1]};
    window.drive=(v,x,z)=>{at(x,z,0);W.send('in',v.i);st(3)};window.D=(v)=>[+v.x.toFixed(1),+v.z.toFixed(1)].join();0""")
    print('wilgoć:',q("(()=>{const o=[];let r0=0,mx=0,wet=0,n=0;for(let t=0;t<14400;t+=100){W.s.tm=t;W.skT=0;W.runSoak(.01);const r=W.wx.rain;if(!W.ice){n++;if(W.soak>.45)wet++;mx=Math.max(mx,W.soak)}if(t%600===0)o.push(W.ck.text+(r>.1?'*':'')+(W.ice?' lód':' '+W.soak.toFixed(2)))}return o.join(' | ')+' max '+mx.toFixed(2)+' mokro '+Math.round(wet/n*100)+'%'})()"))
    for w in (0,.5,1):
        print('wilgoć',w,q("(w=>{setW(w);const o=[];for(const t of ['quad','tractor','loader','combine']){N0();const v=B(t,-10,0,Math.PI/2);drive(v,-10,0);const s=gas(4.7,0,12,()=>v.mk>0||v.x>8);o.push(t+': '+(v.x+10).toFixed(1)+' m w '+s+' s'+(v.mk>0?' ZAKOPANY':''));}return o.join(' ; ')})(%s)"%w))
    print('po żwirze:',q("(()=>{setW(1);N0();for(let x=-14;x<14;x++)for(let z=-2;z<2;z++)W.C.set(x+','+z,{t:'sc_zwir',r:0});W.dirty=1;const v=B('combine',-10,0,Math.PI/2);drive(v,-10,0);const s=gas(4.7,0,12,()=>v.mk>0||v.x>8);return (v.x+10).toFixed(1)+' m w '+s+' s, zakopany '+(v.mk||0)})()"))
    print('ciągnik z pełną wywrotką:',q("(()=>{N0();const v=B('tractor',-10,0,Math.PI/2),u=B('tipper',-13,0,Math.PI/2);u.bk={k:'wheat',n:200,q:.5};drive(v,-10,0);W.send('hitch',v.i,u.i);st(5);const s=gas(4.7,0,14,()=>v.mk>0||v.x>8);return v.h+' '+(v.x+10).toFixed(1)+' m w '+s+' s, zakopany '+(v.mk||0)})()"))
    q("(()=>{N0();window.L=B('combine',0,0,Math.PI/2);drive(L,0,0);gas(4.7,0,20,()=>L.mk>0);gas(4.7,0,1);__k.goal().zoom=1.7;st(4)})()"); g.wait_for_timeout(300); q("st(1)"); shot(0); print('w kabinie:',q("[W.act&&W.act.label,D(L),L.mk,document.getElementById('tip').innerText.replace(/\\n/g,' | ')].join(' ; ')"))
    print('odkopanie:',q("(()=>{const o=[];W.send('out',L.i);st(5);at(L.x,L.z+2.2,Math.PI);st(5);o.push(W.act&&W.act.label+' / '+(W.act2&&W.act2.label));W.send('dig',L.i);st(3);o.push(L.mk,L.dg);drive(L,L.x,L.z);const x=L.x;gas(-4.7,0,6);o.push('wyjechał '+Math.abs(L.x-x).toFixed(1)+' m, mk '+(L.mk||0));return o.join(' ; ')})()"))
    print('żwir:',q("(()=>{const o=[];gas(-4.7,0,20,()=>L.mk>0);W.send('out',L.i);st(5);W.s.inv.sc_zwir=5;at(L.x,L.z+2.2,Math.PI);st(5);o.push(W.act&&W.act.label+' '+W.act.sub);W.send('strew',L.i);st(3);o.push(L.mk,W.s.inv.sc_zwir,[...W.C].filter(([k,p])=>p.t==='sc_zwir').map(e=>e[0]).join(' '));return o.join(' ; ')})()"))
    print('lina:',q("(()=>{N0();W.s.tools.rope=1;const o=[];window.C=B('combine',0,0,Math.PI/2);C.mk=1;window.T=B('tractor',5.2,0,Math.PI/2);drive(T,5.2,0);st(5);o.push(W.act&&W.act.label+' '+W.act.sub);W.send(...W.act.cmd);st(3);o.push('zaczep '+T.ln+' koniec '+T.le);const t=gas(4.7,0,20,()=>!(C.mk>0));o.push('po '+t+' s mk '+C.mk.toFixed(2)+' ciągnik '+D(T)+' kombajn '+D(C));return o.join(' ; ')})()"))
    q("(()=>{__k.goal().zoom=1.5;C.mk=.6;gas(4.7,0,.4)})()"); shot(1); q("C.mk=0")
    print('  dalej po łuku:',q("(()=>{const o=[];gas(3.4,3.4,3);o.push(D(T)+' / '+D(C)+' r '+C.r.toFixed(2)+' lina '+Math.hypot(T.x-C.x,T.z-C.z).toFixed(1));gas(-4.7,0,2);o.push('cofa '+D(T)+' / '+D(C));o.push(W.act&&W.act.label);W.send('unln',T.i);st(3);const c=D(C);gas(4.7,0,2);o.push('odczepiony stoi '+(c===D(C))+' '+T.ln);return o.join(' ; ')})()"))
    print('bez liny:',q("(()=>{N0();W.s.tools.rope=0;const c=B('loader',0,0,0);c.mk=1;const t=B('tractor',3,0,Math.PI/2);drive(t,3,0);st(5);return [W.act&&W.act.label,W.act&&W.act.sub,W.act2&&W.act2.label].join()})()"))
    print('plac:',q("(()=>{N0();W.send('path','sc_zwir',-6,-6,-1,-3,4);st(3);return [...W.C.values()].filter(p=>p.t==='sc_plan').length})()"))
    print('zapis:',q("(()=>{N0();const c=B('combine',0,0,0);c.mk=1;W.save();__k.load('gra');const W2=__k.W;return JSON.stringify(W2.s.veh.map(v=>[v.t,v.mk]))})()"))
    q("(()=>{window.W=__k.W;N0();setW(1);for(let k=0;k<9;k++)for(const [a,z] of [[-8,2],[-8,3.4]]){for(let x=a;x<9;x+=.4)W.tread('q'+z+k,x,z+Math.sin(x*.4),40)}for(let i=2;i<6;i++)for(let j=-3;j<0;j++)W.C.set(i+','+j,{t:'plot',c:'corn',g:.4,w:9,q:.5});W.dirty=1;const v=B('tractor',-2,2.6,Math.PI/2);at(1,0,0);__k.goal().zoom=1.6;st(20)})()"); shot(2)
    q("(()=>{setW(0);st(20)})()"); shot(3)
    b.close()
