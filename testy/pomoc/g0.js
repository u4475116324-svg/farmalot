window.G={
 rich(){const W=__k.W,s=W.s;s.coins=9000;for(const t of ['hoe','can','hammer','axe','pick','basket','bucket','shears','fork','scythe','brush','barrow','sickle'])s.tools[t]=1;s.tools.rope=4;Object.assign(s.mat,{wood:200,stone:100});Object.assign(s.goods,{hay:40,corn:20,apple:10,carrot:20});Object.assign(s.seeds,{wheat:80,corn:30});s.q=99;for(const [k,p] of [...W.C]){const [x,z]=k.split(',').map(Number);if(x>-16&&x<16&&z>-16&&z<16&&(p.t.startsWith('t_')||p.t==='rock'))W.C.delete(k)}W.dirty=true},
 bld(t,x,z,r=0){const W=__k.W;W.s.bld.push({i:W.s.nid++,t,x,z,r,s:4,m:{},w:0})},
 ani(k,x,z,o={}){const W=__k.W;const a=W.fixAni({i:W.s.nid++,k,x,z,r:1,T:.8,wild:0,w:1,sx:'f',...o});W.s.ani.push(a);return a.i},
 veh(t,x,z,r=0){const W=__k.W;const i=W.s.nid++;W.s.veh.push({i,t,x,z,r});return i},
 at(x,z){const g=__k.W.me.G.position;g.x=x;g.z=z;for(let i=0;i<60;i++)__k.step(.033)}
};
;G.cel=(k,a)=>{const W=__k.W,m=W.me.G.position,w=W.pace&&W.pace.get(a.i)||[a.x,a.z,0,0],t=.32+Math.hypot(w[0]-m.x,w[1]-m.z)*.045;W.prep(k,a);W.aimAt(w[0]+w[2]*t,w[1]+w[3]*t);W.stm=Math.max(W.stm??1,.2);W.throwNow()};
;G.cinch=()=>{const W=__k.W;if(W.__c)return;W.__c=1;const u=W.update.bind(W);W.update=(d)=>{u(d);const a=W.looped&&W.looped();if(a)W.send('cinch',a.i)}};{const c=G.cel;G.cel=(k,a)=>{G.cinch();c(k,a)}};
