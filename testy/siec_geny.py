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
    A=page('A','Marek',0); q(A,G); q(A,"(()=>{const W=__k.W,s=W.s;s.ani.length=0;for(const k of ['cow','pony','alpaca','cat','hen','duck','sheep','horse','dog'])G.ani(k,-4+Math.random()*8,4+Math.random()*4,{sx:'f'});G.ani('cow',2,5,{sx:'m'});W.dirty=true})()")
    go(A,'Wiejska Ekipa','kapusta7',True,False); A.wait_for_timeout(4000); q(A,"__k.openSheet(null)")
    B=page('B','Ola',2); q(B,G); q(B,"(()=>{const W=__k.W;G.ani('alpaca',2,8,{f:undefined});G.ani('pony',0,6,{f:undefined});W.save()})()")
    C=page('C','Kuba',1); go(C,'Wiejska Ekipa','kapusta7'); until(C,"__k.net.mode==='g'&&!__k.W.auth")
    go(B,'Wiejska Ekipa','kapusta7',role='d'); until(B,"__k.net.mode==='g'&&!__k.W.auth"); q(B,"__k.openSheet(null)"); until(A,"__k.W.docks.size>0"); A.wait_for_timeout(6000)
    H="""async()=>{const v='?v='+document.querySelector('#meH').textContent.split(' ').pop(),{check}=await import('./js/genetyka/cert.js'+v),{look}=await import('./js/genetyka/genes.js'+v);const W=__k.W,o=[];for(const a of [...W.s.ani].sort((a,b)=>a.i-b.i)){const c=W.s.cert&&W.s.cert[a.u];o.push(a.i+a.k+' '+(a.d||'-').slice(1,9)+' '+a.u+' '+(c?await check(a,c):'brak')+' '+look(a.k,a.d).tier+' y'+(a.y??0).toFixed(1)+' '+(a.f?'gość':''))}return o}"""
    a,b2,c=[g.evaluate(H) for g in (A,B,C)]
    print('A',*a,sep='\n  '); 
    f=lambda l:[' '.join(x.split()[:3]) for x in l]
    print('B zgodne',f(a)==f(b2),'C zgodne',f(a)==f(c)); print('podpisy u B',[x.split()[3] for x in b2],'C',[x.split()[3] for x in c])
    if f(a)!=f(c): print(*c,sep='\n  ')
    q(A,"(()=>{const W=__k.W;W.s.seeds['carrot#zzuuzzzzzzzzzz']=3;W.C.set('5,9',{t:'plot',r:0,q:1,w:0,g:0});W.tc(5,9);W.tx('s');W.c_sow({id:W.myId},5,9,'carrot#zzuuzzzzzzzzzz')})()"); A.wait_for_timeout(1500)
    print('odmiany u gości',[g.evaluate("(()=>{const W=__k.W,p=W.at(5,9);return [p&&p.v,W.s.seeds['carrot#zzuuzzzzzzzzzz'],W.what('5,9',p),W.v===W.s]})()") for g in (A,B,C)])
    q(A,"(()=>{const W=__k.W;W.s.bld.push({i:W.s.nid++,t:'coop',x:-10,z:-2,r:0,s:4,m:{},w:0},{i:W.s.nid++,t:'barn',x:2,z:-14,r:0,s:4,m:{},w:0});W.tx('b','s');W.s.tm=(2+1+19/24-8/24)*360})()"); A.wait_for_timeout(45000)
    Z="(()=>{const W=__k.W;return W.ck.text+' s'+W.ck.s+' śpi '+W.s.ani.filter(a=>a.zz).length+' w budynku '+W.s.ani.filter(a=>W.bAt(a.x,a.z)).length+' z '+W.s.ani.length})()"
    q(C,"(()=>{const W=__k.W,a=W.s.ani.find(a=>a.k==='cow'&&!a.zz)||W.s.ani[0];W.me.G.position.set(6,0,8);W.send('lure','carrot')})()"); q(A,"(()=>{const W=__k.W;W.s.goods.carrot=9;W.s.ani.filter(a=>['cow','sheep','horse','alpaca'].includes(a.k)&&!a.f).forEach((a,i)=>{a.x=9;a.z=3+i*1.2});W.s.tm=(2+0+10/24-8/24)*360;W.tx('s')})()"); C.wait_for_timeout(1500); q(C,"__k.W.send('lure','carrot')"); C.wait_for_timeout(15000)
    print('wabienie gościa',q(C,"[__k.W.lure,__k.W.s.goods.carrot,__k.W.s.ani.filter(a=>Math.hypot(a.x-6,a.z-8)<4).length].join()"),q(A,"__k.W.lures&&__k.W.lures.size"))
    print('zegar',[g.evaluate(Z) for g in (A,B,C)])
    # fałszowanie
    print('podróbka:',A.evaluate("""async()=>{const v='?v='+document.querySelector('#meH').textContent.split(' ').pop(),{check}=await import('./js/genetyka/cert.js'+v);const W=__k.W,a=W.s.ani[0],c=W.s.cert[a.u],r=[await check(a,c)];const o=a.d;a.d=a.d.slice(0,3)+(a.d[3]==='5'?'6':'5')+a.d.slice(4);r.push(await check(a,c));a.d=o;const c2=JSON.parse(JSON.stringify(c));c2[0]=c2[0].replace(/\\d/,'9').replace(/^./,x=>x);r.push(await check(a,c2));return r}"""))
    # karta u gościa C, dane pełne
    print(C.evaluate("(()=>{const a=__k.W.s.ani[0],i=__k.W.aniInfo(a);return [i.name,i.rank,i.text,i.foot,JSON.stringify(i.stats)]})()"))
    # narodziny u gospodarza widoczne u gości z tym samym kodem
    print('narodziny',A.evaluate("(()=>{const W=__k.W,l=W.s.ani.filter(a=>a.k==='cow');return l.length})()"))
    B.evaluate(SN,.9); B.screenshot(path='obrazy/q1.png'); C.evaluate(SN,.9); C.screenshot(path='obrazy/q2.png')
    print('błędy',err); b.close()
