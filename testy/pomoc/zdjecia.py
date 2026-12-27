import sys,json,time
from playwright.sync_api import sync_playwright
# args: out scene w h steps hour hq js
def run(jobs):
    with sync_playwright() as p:
        b=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--disable-component-update','--disable-background-networking','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist'])
        for j in jobs:
            c=b.new_context(viewport={'width':j['w'],'height':j['h']},has_touch=True,device_scale_factor=j.get('s',1))
            g=c.new_page(); g.add_init_script('window.__manual=1;window.__stara=1')
            g.on('console',lambda m:print('C',m.text[:300]) if m.type in('error','warning') and 'GPU stall' not in m.text else None); g.on('pageerror',lambda e:print('ERR',str(e)[:900]))
            t=time.time(); g.goto('http://localhost:8099/index.html#'+j['scene']); g.wait_for_function('window.__k',timeout=15000)
            g.evaluate(open('pomoc/play.js').read()+';0')
            for x in j.get('js',[]):
                v=g.evaluate(x); 
                if v is not None: print(j['out'],v)
            g.evaluate('n=>{for(let i=0;i<n;i++)__k.step(.033);__k.draw()}',j.get('n',30)); g.wait_for_timeout(200)
            g.screenshot(path='obrazy/'+j['out']+'.png'); print(j['out'],round(time.time()-t,1),'s'); c.close()
        b.close()
run(json.loads(sys.argv[1]))
