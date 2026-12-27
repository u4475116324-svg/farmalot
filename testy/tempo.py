# ile trwa doba, wzrost, jajko i przenoszenie daty ze starego zapisu
from playwright.sync_api import sync_playwright
with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist'])
    g=b.new_page(viewport={'width':393,'height':760}); g.route('**/fonts.g*/**',lambda r:r.abort()); g.on('pageerror',lambda e:print('ERR',str(e)[:700])); g.add_init_script('window.__manual=1;window.__stara=1'); g.goto('http://localhost:8099/index.html',wait_until='load'); g.wait_for_function('window.__k',timeout=60000); g.evaluate(open('pomoc/g0.js').read()+';0')
    print(g.evaluate("""()=>{__k.load('gra',{reset:1});G.rich();const W=__k.W;W.s.ani.length=0;const o=[];
      const pl=[['carrot',50,2,-2],['carrot',0,3,-2],['corn',50,4,-2],['corn',0,5,-2]];for(const [c,w,x,z] of pl)W.C.set(x+','+z,{t:'plot',r:0,q:.5,w,g:0,b:0,c});
      G.ani('hen',0,0);const c=W.s.ani[0];c.x=2;c.z=2;G.ani('cow',5,5);const k=W.s.ani[1];k.mk=80;const T=[0,0,0,0];let eg=[],mk=0;const d0=W.ck.day;let day=0,n0=0;const n1=k.n1;
      for(let t=0;t<2000;t+=.1){W.update(.1);pl.forEach(([q,w,x,z],i)=>{const P=W.C.get(x+','+z);if(w)P.w=50;if(!T[i]&&P.g>=1)T[i]=Math.round(t)});const e=W.s.items.filter(i=>i.k==='egg').length;if(e>n0){eg.push(Math.round(t));n0=e}if(!mk&&k.mk<=0)mk=Math.round(t);if(!day&&W.ck.day>d0)day=Math.round(t)}
      return JSON.stringify({'marchew podlana s':T[0],'sucha':T[1],'kukurydza podlana':T[2],'kuk. sucha':T[3],'jajka w s':eg,'mleko po':mk,'od 8 do północy':day,'głód krowy po 33 min':[+n1.toFixed(2),+k.n1.toFixed(2),+k.n2.toFixed(2)]})}"""))
    print(g.evaluate("()=>{const W=__k.W,s=JSON.parse(JSON.stringify(W.dump(false)));delete s.tp;s.tm=1000;__k.load('gra',{s});const c=__k.W.ck;return ['stary zapis tm 1000 ->',__k.W.s.tm,c.text,'pora',c.s,'dzień',c.n].join(' ')}"))
    b.close()
