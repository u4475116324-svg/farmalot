window.T={
 go(x,z,max=600){const k=__k,W=k.W,q=W.me.G.position;let n=0;const a=Math.PI/4;while(Math.hypot(x-q.x,z-q.z)>.12&&n++<max){const dx=x-q.x,dz=z-q.z,d=Math.hypot(dx,dz),m=Math.min(1,d*2+.2);k.S.x=(dx/d*Math.cos(a)-dz/d*Math.sin(a))*m;k.S.y=(dx/d*Math.sin(a)+dz/d*Math.cos(a))*m;k.step(.033)}k.S.x=k.S.y=0;k.step(.033);return n<max},
 face(dx,dz){const W=__k.W;W.look=Math.atan2(dx,dz);for(let i=0;i<10;i++)__k.step(.033)},
 wait(s){for(let i=0;i<s/.033;i++)__k.step(.033)},
 use(max=12){const W=__k.W;__k.step(.02);const a=W.act;if(!a)return 'nic';__k.press();__k.release();let t=0;while(W.job&&t<max){__k.step(.033);t+=.033}__k.step(.033);return a.label+(a.miss?'!'+a.miss.slice(0,24):'')+' '+t.toFixed(1)+'s'},
 say(){const W=__k.W,s=W.s;return JSON.stringify({q:s.q,goal:W.goal.t.slice(0,26)+' '+W.goal.p,c:s.coins,g:s.goods,sd:s.seeds,t:Object.keys(s.tools).join(),m:s.mat,inv:s.inv,pl:s.plans,pal:s.pal.length,ship:W.ship.st,b:s.bld.map(b=>b.t+b.s),pos:W.me.G.position.toArray().map(v=>+v.toFixed(1)).join()})}
};
