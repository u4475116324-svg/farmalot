# celowanie: dotykiem (gałka i przycisk) oraz myszą
from playwright.sync_api import sync_playwright
import os
os.makedirs('obrazy',exist_ok=True)
START="""()=>{__k.load('gra',{reset:1});G.rich();const W=__k.W;Object.assign(W.s.tools,{lasso:1,net:30,rope:9});W.s.order=null;W.s.pal=[];W.me.G.position.set(18,0,3.6);W.send('exgo',2);for(let i=0;i<60;i++)__k.step(.05);
 window.st=(n)=>{for(let i=0;i<n;i++)__k.step(.05)};window.pos=()=>W.me.G.position;
 const a=window.A=W.s.ani.find(a=>a.wild&&a.x>250&&['horse','cowred','pony','alpaca'].includes(a.k));for(const q of W.s.ani)if(q.wild&&q!==a)q.x+=0;a.T=.5;for(let u=0;u<40;u++){const x=a.x+Math.sin(u)*4.5,z=a.z+Math.cos(u)*4.5;if(W.isLand(Math.floor(x),Math.floor(z))===a.L&&W.free(x,z,.3)){pos().x=x;pos().z=z;break}}W.look=Math.atan2(a.x-pos().x,a.z-pos().z);__k.goal().zoom=1.3;st(6);__k.draw();return a.k}"""
Q="()=>{const W=__k.W;__k.draw();return JSON.stringify([W.tg&&[W.tg.k,+W.tg.x.toFixed(1),+W.tg.z.toFixed(1)],W.act&&W.act.label+' '+(W.act.sub||''),W.act2&&W.act2.label+' '+(W.act2.sub||''),'pos',+pos().x.toFixed(1),+pos().z.toFixed(1),'trafi',W.tg&&!!W.aimed(),'lasso',A.ls,'siły',+(W.stm??1).toFixed(2)])}"
with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist'])
    def page(**k):
        g=b.new_page(**k); g.route('**/fonts.g*/**',lambda r:r.abort()); g.on('pageerror',lambda e:print('ERR',str(e)[:700])); g.add_init_script('window.__manual=1;window.__stara=1'); g.goto('http://localhost:8099/index.html',wait_until='load'); g.wait_for_function('window.__k',timeout=60000); g.evaluate(open('pomoc/g0.js').read()+';0'); print(g.evaluate(START),g.evaluate(Q)); return g
    g=page(viewport={'width':393,'height':760},has_touch=True,is_mobile=True); c=g.context.new_cdp_session(g)
    mid=lambda q: g.evaluate("(q)=>{const r=document.querySelector(q).getBoundingClientRect();return [r.x+r.width/2,r.y+r.height/2]}",q)
    T=lambda t,*l: c.send('Input.dispatchTouchEvent',{'type':t,'touchPoints':[{'x':x,'y':y,'id':i} for i,(x,y) in enumerate(l)]}) or g.wait_for_timeout(60)
    S=mid('#stick'); M=mid('#main'); 
    T('touchStart',M); T('touchEnd'); g.evaluate('st(6)'); print('po naciśnięciu',g.evaluate(Q)); g.screenshot(path='obrazy/cel1.png')
    T('touchStart',S); T('touchMove',(S[0]+45,S[1]-20)); g.evaluate('st(8)'); print('gałka w prawo',g.evaluate(Q)); g.screenshot(path='obrazy/cel2.png'); T('touchMove',(S[0]-45,S[1]+20)); g.evaluate('st(8)'); print('gałka w lewo',g.evaluate(Q))
    
    g.evaluate("()=>{const w=W=>W.pace.get(A.i),W=__k.W,p=w(W),m=pos(),t=.32+Math.hypot(p[0]-m.x,p[1]-m.z)*.045;W.aimAt(p[0]+p[2]*t,p[1]+p[3]*t)}"); T('touchMove',(S[0],S[1])); T('touchStart',(S[0],S[1]),M); T('touchEnd'); g.evaluate('st(1)'); print('rzut',g.evaluate(Q)); g.evaluate('st(4)'); g.evaluate('__k.draw()'); g.screenshot(path='obrazy/cel3.png'); g.evaluate('st(16)'); print('po locie',g.evaluate(Q))
    g.evaluate("()=>{const W=__k.W;if(A.ls)W.send('unlasso',A.i);st(3)}"); T('touchStart',mid('#main')); T('touchEnd'); g.evaluate('st(2)'); T('touchStart',mid('#a1')); T('touchEnd'); g.evaluate('st(2)'); print('anuluj',g.evaluate(Q)); g.close()
    g=page(viewport={'width':1100,'height':700})
    g.keyboard.press('e'); g.evaluate('st(3)'); g.mouse.move(400,300); g.evaluate('st(3)'); print('mysz 400,300',g.evaluate(Q)); g.mouse.move(700,300); g.evaluate('st(3)'); print('mysz 700,300',g.evaluate(Q)); g.keyboard.down('d'); g.evaluate('st(10)'); g.keyboard.up('d'); print('idzie i celuje',g.evaluate(Q)); g.screenshot(path='obrazy/cel4.png')
    g.mouse.click(700,300); g.evaluate('st(1)'); print('klik',g.evaluate(Q)); g.evaluate('st(30)'); g.keyboard.press('e'); g.evaluate('st(2)'); print('znów',g.evaluate(Q)); g.keyboard.press('Escape'); g.evaluate('st(2)'); print('Esc',g.evaluate(Q))
    b.close()
