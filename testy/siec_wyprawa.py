from playwright.sync_api import sync_playwright
import json
play=open('pomoc/play.js').read()
CFG="window.FARMALOT={pokoje:true,idGry:'test',maksGraczy:8,turn:[],relays:['ws://localhost:7777']};"
with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--disable-component-update','--disable-background-networking','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist','--disable-renderer-backgrounding','--disable-background-timer-throttling','--disable-features=WebRtcHideLocalIpsWithMdns'])
    err=[]
    def page(tag,name,col,hash=''):
        c=b.new_context(viewport={'width':412,'height':820},has_touch=True); g=c.new_page(); g.on('console',lambda m:err.append(tag+' '+m.text[:200]) if m.type=='error' and 'ERR_' not in m.text else None); g.on('pageerror',lambda e:err.append(tag+' '+str(e)[:500]))
        g.route('**/config.js*',lambda r:r.fulfill(body=CFG,content_type='text/javascript')); g.route('**/fonts.g*/**',lambda r:r.abort())
        g.add_init_script('window.__manual=1;window.__stara=1;try{localStorage.setItem("kepa-ja",JSON.stringify({n:"%s",c:%d}))}catch(e){}'%(name,col)); g.goto('http://localhost:8099/index.html'+hash); g.wait_for_function('window.__k',timeout=20000); g.evaluate(play+';0')
        g.evaluate("(()=>{let l=performance.now();setInterval(()=>{const t=performance.now();let d=Math.min(.4,(t-l)/1000);l=t;while(d>0){__k.step(Math.min(.04,d));d-=.04}},25)})()"); return g
    st=lambda g:g.evaluate("JSON.stringify([__k.net.mode,__k.W.auth,__k.W.C.size,[...__k.W.O.values()].map(p=>p.n),__k.net.msg||''])")
    def go(g,name,pw,host=False,listed=False,role=None):
        g.evaluate("__k.openSheet('crew')"); g.evaluate("([n,p,h,l,r])=>{const $=i=>document.getElementById(i);if(h){$('pH').click();if(l)$('rL').click()}$('rN').value=n;$('rP').value=p;if(r)$('ro_'+r).click();$('rGo').click()}",[name,pw,host,listed,role])
    TICK="(()=>{let l=performance.now();setInterval(()=>{const t=performance.now();let d=Math.min(.4,(t-l)/1000);l=t;while(d>0){__k.step(Math.min(.04,d));d-=.04}},25)})()"
    def rel(g): g.reload(); g.wait_for_function('window.__k',timeout=20000); g.evaluate(play+';0'); g.evaluate(TICK)
    def until(g,cond,s=60):
        for i in range(s*2):
            if g.evaluate(cond): return round(i/2,1)
            g.wait_for_timeout(500)
        return 'NIE'
    G=open('pomoc/g0.js').read()+';0'; q=lambda g,x:g.evaluate(x); act=lambda g:g.evaluate("(()=>{const W=__k.W;__k.step(.01);return W.act?W.act.label+' '+(W.act.sub||''):'-'})()")
    def put(g,x,z,lx,lz): g.evaluate("([x,z,a,b])=>{const p=__k.W.me.G.position;p.x=x;p.z=z;__k.W.look=Math.atan2(a,b)}",[x,z,lx,lz]); g.wait_for_timeout(500)
    INFO="JSON.stringify({docks:[...__k.W.docks.values()].map(d=>[d.n,d.x,d.z,+d.k.toFixed(2),d.on,d.out,d.s.coins,d.s.goods]),C:__k.W.C.size,ani:__k.W.s.ani.length,moje:__k.W.s.ani.filter(a=>a.f).length,monety:__k.W.s.coins,v:__k.W.v.coins})"
    SN="(z)=>{__k.openSheet(null);__k.goal().zoom=z;for(let i=0;i<40;i++)__k.step(.016);document.getElementById('toast').className='';__k.draw()}"
    A=page('A','Marek',0); q(A,G); q(A,"(()=>{const W=__k.W;G.rich();W.s.order=null;W.s.pal=[];Object.assign(W.s.tools,{lasso:1,net:9,trap:2,cage:2,rope:6});W.s.tm=0;W.dirty=true})()")
    go(A,'Wiejska Ekipa','kapusta7',True,False); A.wait_for_timeout(4000); q(A,"__k.openSheet(null)")
    B=page('B','Ola',2); q(B,G); q(B,"(()=>{const W=__k.W;Object.assign(W.s.tools,{lasso:1,net:9,rope:6,cage:2});W.s.goods.apple=9;G.ani('horse',2,8,{f:undefined,tr:.6});W.save()})()")
    C=page('C','Kuba',1); go(C,'Wiejska Ekipa','kapusta7'); until(C,"__k.net.mode==='g'&&!__k.W.auth"); q(C,"__k.openSheet(null)")
    go(B,'Wiejska Ekipa','kapusta7',role='d'); until(B,"__k.net.mode==='g'&&!__k.W.auth"); q(B,"__k.openSheet(null)"); until(A,"__k.W.docks.size>0"); print('cumuje',until(A,"[...__k.W.docks.values()].every(d=>d.k>=1)",40)); A.wait_for_timeout(1500)
    for g in (A,B,C): q(g,"(()=>{const p=__k.W.me.G.position;p.x=17.8;p.z=3.7;p.y=0})()")
    q(B,"0"); A.wait_for_timeout(900)
    q(A,"(()=>{const W=__k.W,h=W.s.ani.find(a=>a.k==='horse'&&a.f);h.x=17.8;h.z=3.2;W.tx('a')})()"); B.wait_for_timeout(600); q(B,"(()=>{const W=__k.W,h=W.s.ani.find(a=>a.k==='horse'&&a.f);W.send('ride',h.i)})()"); B.wait_for_timeout(700)
    q(A,"__k.W.send('exgo',2)"); A.wait_for_timeout(1500); print('B widzi łódź',q(B,"JSON.stringify([!!__k.W.xl,__k.W.act&&__k.W.act.label])")); q(B,"__k.W.send('exjoin')"); q(C,"__k.W.send('exjoin')"); B.wait_for_timeout(2500)
    T="JSON.stringify([__k.W.me.G.position.x.toFixed(0),__k.W.xP&&__k.W.xP.isl.length,__k.W.xl&&__k.W.xl.size,[...__k.W.C.keys()].filter(k=>+k.split(',')[0]>250).length,__k.W.s.ani.filter(a=>a.wild&&a.x>250).length,__k.W.here,__k.W.mount()&&__k.W.mount().k])"
    print('teren',[q(g,T) for g in (A,B,C)])
    print('czas u gości',[q(g,"Math.round(__k.W.s.ex.t)+' '+document.querySelector('#xtT').textContent") for g in (A,B,C)])
    # wspólne lasso B i C
    K="(()=>{const W=__k.W,a=W.s.ani.filter(a=>a.wild&&a.x>250&&(a.k==='horse'||a.k==='cowred'||a.k==='pony')).sort((p,q)=>p.i-q.i)[0];window.Z=a.i;return a.i})()"; q(A,K); zi=q(A,"window.Z"); print('cel',zi,q(A,"__k.W.ani(window.Z).k"))
    HOLD="""(o)=>{const W=__k.W,r=W.runMe.bind(W);window.V=[0,0];W.runMe=(dt,t)=>{W.vx=V[0];W.vz=V[1];r(dt,t)};const a0=W.ani(o.i),p=W.me.G.position;p.x=a0.x+o.dx;p.z=a0.z+o.dz;window.LG={n:0};setInterval(()=>{const a=W.ani(o.i);if(!a||!a.wild)return V=[0,0];const dx=p.x-a.x,dz=p.z-a.z,d=Math.hypot(dx,dz)||1;if(a.zt>0){V=[0,0];if(!LG.t)LG.t=W.t-LG.s;return}if(!(a.ls||[]).includes(W.myId)){V=d>4?[-dx/d*4.7,-dz/d*4.7]:[0,0];if(d<7&&W.t-(LG.l||0)>1){LG.l=W.t;LG.s||=W.t;G.cel('lasso',a);LG.n++}}else V=d<4.6?[dx/d*4.7,dz/d*4.7]:d>5.8?[-dx/d*4.7,-dz/d*4.7]:[0,0]},50)}"""
    B.evaluate(G); C.evaluate(G); B.evaluate(HOLD,{'i':zi,'dx':3,'dz':1}); C.evaluate("()=>{const W=__k.W}"); q(A,"__k.W.O.size"); 
    C.evaluate(HOLD,{'i':zi,'dx':2,'dz':-2.5}); A.wait_for_timeout(5000); B.evaluate(SN,1.4); B.screenshot(path='obrazy/x7.png')
    print('u gospodarza lassa',q(A,"JSON.stringify([__k.W.ani(window.Z).ls,__k.W.ani(window.Z).sn])"),'u B siły',q(B,"__k.W.ani(%d).sn"%zi)); print('zmęczone po',until(A,"!(__k.W.ani(window.Z))||__k.W.ani(window.Z).zt>0",60),[q(g,"JSON.stringify(window.LG)") for g in (B,C)])
    q(B,"(()=>{const W=__k.W,a=W.ani(%d),p=W.me.G.position;p.x=a.x+1;p.z=a.z;V=[0,0]})()"%zi); B.wait_for_timeout(500); q(B,"(()=>{const h=__k.W.mount();if(h)__k.W.send('unride',h.i)})()"); B.wait_for_timeout(700); q(B,"__k.W.send('grab',%d)"%zi); B.wait_for_timeout(900); print('złapane przez B',q(A,"JSON.stringify((a=>[a.wild,a.f,a.rope,a.k])(__k.W.ani(window.Z)))"),'B id',q(B,"__k.W.myId"))
    for g in (A,B,C): q(g,"(()=>{const p=__k.W.me.G.position,W=__k.W;p.x=W.xP.isl[0].x-9;p.z=0})()"); 
    A.wait_for_timeout(700); q(A,"(()=>{const a=__k.W.ani(window.Z);a.x=312;a.z=1;const h=__k.W.s.ani.find(q=>q.ride);if(h){}})()"); A.wait_for_timeout(300)
    for g in (B,C,A): q(g,"__k.W.send('exback')"); g.wait_for_timeout(600)
    print('koniec',until(A,"!__k.W.s.ex",20)); B.wait_for_timeout(5500); print('po powrocie',[q(g,"JSON.stringify([__k.W.me.G.position.x.toFixed(0),!!__k.W.xl,__k.W.s.ex,[...__k.W.C.keys()].filter(k=>+k.split(',')[0]>250).length])") for g in (A,B,C)],q(A,"JSON.stringify((a=>a&&[a.x.toFixed(0),a.z.toFixed(0),a.f,a.rope])(__k.W.ani(window.Z)))"))
    q(B,"(()=>{const W=__k.W;W.save();return 1})()"); print('zapis B',q(B,"JSON.parse(localStorage.getItem('kepa-3')).ani.map(a=>a.k+(a.u?'':'?')).join()"))
    print('błędy',err); b.close()
