from playwright.sync_api import sync_playwright
with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist'])
    g=b.new_page(viewport={'width':393,'height':760},has_touch=True,is_mobile=True); g.route('**/fonts.g*/**',lambda r:r.abort()); g.on('pageerror',lambda e:print('ERR',str(e)[:700])); g.on('console',lambda m:m.type=='error' and 'ERR_' not in m.text and print('CON',m.text[:500])); g.add_init_script('window.__manual=1;window.__stara=1'); g.goto('http://localhost:8099/'); g.wait_for_function('window.__k',timeout=8000); g.evaluate(open('pomoc/g0.js').read()+';0')
    for case in ('pieszo','kon','lina','reka','cel','paleta','obok','brzeg'):
        print(case,g.evaluate("""(c)=>{__k.load('gra',{reset:1});if(c!=='paleta')G.rich();const W=__k.W;W.s.coins=999;Object.assign(W.s.tools,{rope:4,net:3,lasso:1});if(c!=='paleta'){W.s.order=null;W.s.pal=[]}for(let i=0;i<(c==='paleta'?600:20);i++)__k.step(.05);W.me.G.position.set(18,0,4.1);if(c==='kon'){const h=W.ani(G.ani('horse',17,3.6));h.ride=W.myId}if(c==='lina'){const h=W.ani(G.ani('pony',17,3));h.rope={p:W.myId}}
          for(let i=0;i<10;i++)__k.step(.05);const a0=W.act&&W.act.label;W.send('exgo',0);for(let i=0;i<40;i++)__k.step(.05);const w=W.s.ani.filter(a=>a.wild&&a.x>250);const p=W.me.G.position,arr=[p.x.toFixed(1),p.z.toFixed(1)];const first=W.act&&W.act.label;
          if(c==='reka'){const h=w.find(a=>['hen','hen2','duck'].includes(a.k))||w[0];h.x=p.x;h.z=p.z;h.nt=9;W.send('grab',h.i)}
          if(c==='cel'){const h=w[0];h.x=p.x+3;h.z=p.z;h.L='x0';for(let i=0;i<4;i++)__k.step(.05);W.setPick({key:'a'+h.i,x:h.x,z:h.z})}
          p.x=W.xP.isl[0].x-W.xP.isl[0].w/2+(c==='obok'?2.4:.6);p.z=c==='obok'?2:c==='brzeg'?0:.3;W.look=-1.57;for(let i=0;i<8;i++)__k.step(.05);__k.draw();const lab=W.act&&W.act.label+'|'+(W.act.sub||'');__k.press();for(let i=0;i<40;i++)__k.step(.05);__k.release&&__k.release();for(let i=0;i<200;i++)__k.step(.05);return ['w porcie',a0,'przyplynął',arr,first,'przy łodzi',lab,'=> x',p.x.toFixed(1),p.z.toFixed(1),'ex',!!W.s.ex].join(' ')}""",case))
    b.close()
