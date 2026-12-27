# losowe czynności na wyprawie, a potem powrót przyciskiem i z menu; wypisuje każdy przypadek, w którym powrót się nie udał
from playwright.sync_api import sync_playwright
import sys,os
os.makedirs('obrazy',exist_ok=True)
N=int(sys.argv[1]) if len(sys.argv)>1 else 40
with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist'])
    g=b.new_page(viewport={'width':393,'height':760}); g.route('**/fonts.g*/**',lambda r:r.abort()); g.on('pageerror',lambda e:print('ERR',str(e)[:900])); g.add_init_script('window.__manual=1;window.__stara=1'); g.goto('http://localhost:8099/index.html',wait_until='load'); g.wait_for_function('window.__k'); g.evaluate(open('pomoc/g0.js').read()+';0')
    g.evaluate("""()=>{__k.load('gra',{reset:1});const W=window.W=__k.W;G.rich();W.s.pal=[];W.s.order=null;window.F=[0,0];const r=W.runMe.bind(W);W.runMe=(dt,t)=>{W.vx=F[0];W.vz=F[1];r(dt,t)};window.st=n=>{for(let k=0;k<n;k++)__k.step(.04)};window.rnd=l=>l[Math.random()*l.length|0];
      window.runda=(c)=>{const pos=W.me.G.position,log=[];W.s.coins=9999;Object.assign(W.s.tools,{lasso:1,net:9,rope:9,trap:4,cage:6,saddle:1,saddle2:1});W.s.goods={apple:30,carrot:30,hay:20};
        if(W.s.ani.length>26)W.s.ani.length=0;let h=W.s.ani.find(a=>a.k==='horse'&&!a.wild);if(!h){h=W.ani(G.ani('horse',17,3))}h.T=1;h.tr=.9;h.n1=h.n2=1;if(pos.x>250){return 'NADAL NA WYPRAWIE'}
        pos.set(18,0,4.1);h.x=17;h.z=3.4;st(2);if(Math.random()<.4)W.send('saddle',h.i);if(Math.random()<.6)W.send('ride',h.i);st(12);pos.set(18,0,4.1);st(1);if(W.s.ex){let n=0;while(W.s.ex&&n++<400)st(1)}W.send('exgo',c%3);st(12);if(pos.x<250)return 'NIE WYPŁYNĄŁ '+document.querySelector('#toast').textContent;
        for(let i=0;i<26;i++){const w=W.s.ani.filter(a=>a.wild&&a.x>250),a=rnd(w);const k=Math.random();
          if(k<.2&&a){for(let u=0;u<30;u++){const x=a.x+Math.sin(u)*3,z=a.z+Math.cos(u)*3;if(W.isLand(Math.floor(x),Math.floor(z))===a.L&&W.free(x,z,.3)){pos.x=x;pos.z=z;break}}log.push('do '+a.k)}
          else if(k<.35&&a){G.cel(rnd(['lasso','net']),a);log.push('rzut')}
          else if(k<.45){const q=W.s.ani.find(q=>q.wild&&q.ls);if(q){q.sn=0;W.tire(q);pos.x=q.x+1;pos.z=q.z;log.push('zmęcz')}}
          else if(k<.85){const x=rnd([W.act,W.act,W.act2].filter(Boolean));if(x){W.begin(x);log.push(x.label)}}
          else{F=[Math.random()*9-4.5,Math.random()*9-4.5];log.push('bieg')}
          st(8+Math.random()*30|0);F=[0,0]}
        const jak=c%2?'menu':'przycisk';if(jak==='menu'){__k.draw();__k.openSheet('menu');const e=document.querySelector('#exB');if(e.hidden)log.push('BRAK PRZYCISKU W MENU');e.click();const w=document.querySelector('#exL .go');if(!w)log.push('BRAK Wróć w oknie');else w.click()}else{pos.x=310.6;pos.z=.3;st(6);const x=W.act;log.push('przy łodzi: '+(x&&x.label)+'/'+(W.act2&&W.act2.label));__k.press();__k.release()}
        st(45);__k.draw();return (pos.x<250?'ok':'NIE WRÓCIŁ x='+pos.x.toFixed(1)+' job '+!!W.job+' tpq '+W.tpq+' konno '+!!W.mount()+' lasso '+W.s.ani.filter(a=>a.ls).length+' „'+document.querySelector('#toast').textContent+'”')+' ['+jak+'] '+(pos.x<250?'':log.slice(-9).join(', '))}}""")
    # wygląd okna i dotknięcie łodzi na wyprawie
    g.evaluate("()=>{const pos=W.me.G.position;W.s.coins=9999;pos.set(18,0,4.1);st(2);W.send('exgo',2);st(20);__k.draw()}"); g.screenshot(path='obrazy/pw0.png')
    print('dotknięcia łodzi:',g.evaluate("()=>{const f={};for(let X=10;X<380;X+=12)for(let Y=150;Y<560;Y+=12){__k.tap(X,Y);const o=[...document.querySelectorAll('.sheet')].find(s=>!s.hidden);if(o){f[o.id]=(f[o.id]||0)+1;o.querySelector('.x').click()}}return JSON.stringify(f)}"))
    g.evaluate("()=>{const a=W.s.ani.find(a=>a.wild&&a.x>250&&a.k==='horse')||W.s.ani.find(a=>a.wild&&a.x>250&&KIN(a));a.wild=0;a.fr=1;a.sn=0;a.rope={p:W.myId};W.me.G.position.x=a.x+1;W.me.G.position.z=a.z;st(4)}".replace("&&KIN(a)","")); g.click('#xt'); g.wait_for_timeout(500); g.screenshot(path='obrazy/pw1.png'); g.click('#exL .go'); g.wait_for_timeout(100); print('z zegara:',g.evaluate("()=>{st(20);return [W.me.G.position.x,document.querySelector('#toast').textContent]}"))
    # lasso ciągnie przy samej łodzi
    print('z lassem:',g.evaluate("()=>{const pos=W.me.G.position;pos.set(18,0,4.1);let n=0;while(W.s.ex&&n++<400)st(1);W.send('exgo',2);st(20);const a=W.s.ani.find(a=>a.wild&&a.x>250&&['horse','cowred','pony'].includes(a.k));pos.x=311;pos.z=0;a.x=316;a.z=1;a.sn=1;a.ls=[W.myId];st(3);const l=W.act.label;__k.press();__k.release();st(10);return [l,pos.x]}"))
    ok=0
    for c in range(N):
        r=g.evaluate("(c)=>{try{return runda(c)}catch(e){return 'WYJĄTEK '+e.stack.slice(0,400)}}",c)
        if r.startswith('ok'): ok+=1
        else: print(c,r); g.evaluate("()=>{if(W.me.G.position.x>250){W.me.G.position.set(17,0,3);W.job=null;W.tpq=null;W.tg=null;W.s.ex=null;W.dropEx();W.s.ani=W.s.ani.filter(a=>a.x<250)}}")
    print('wróciło',ok,'z',N); b.close()
