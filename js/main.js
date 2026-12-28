// Aplikacja: kamera, gałka i przyciski, HUD, okna, wspólna gra i pętla rysowania.
import * as THREE from 'three';
import { cfg, U, HOURS, mixHour, makeWater, MAXB, Fx, Post, clamp, lerp, smooth, turnTo } from './grafika/engine.js';
import { Game } from './gra/game.js';
import { wipe } from './gra/zapis.js';
import { runCut } from './gra/przeswit.js';
import { runGrass, grass } from './grafika/trawa.js';
import * as SCH from './gra/schowek.js';
import { Opady } from './grafika/opady.js';
import { CROPS, GOODS, MATS, TOOLS, KINDS, COLORS, FEED, PASZE, goodName, aniName, aniLow, likes, BUILDS } from './dane/data.js';
import { SHOP, shopModel, PATHS, PARTS } from './dane/parts.js';
import { Net } from './siec/net.js';
import { show as beast } from './grafika/fauna.js';
import { look, TIER, TIERC } from './genetyka/genes.js';
import { pomiar } from './okna/pomiar.js';
import { przetwor } from './okna/przetwor.js';
import { FOOD } from './dane/przepisy.js';
import { SOFT, browser, gpuName } from './grafika/karta.js';
import { zwierze } from './okna/zwierze.js';
import { stado } from './okna/stado.js';
import { budynek } from './okna/budynek.js';
import { plant, seedKey, seedName, seedClass, qClass } from './genetyka/plants.js';
import { check } from './genetyka/cert.js';
import { light, paint, smoothKey, gloom, forecast, sunPath, windText } from './gra/time.js';
import * as TEST from './testowe/klucz.js';
import { KINDS4, bulk } from './gra/magazyn.js';
import { MINB } from './gra/silos.js';
import { NETB } from './gra/instalacje.js';
import { groundText } from './gra/grunt.js';
import { offers, THEMES, WAY, XB, SNACK } from './gra/wild.js';
import { known as znane, mine } from './siec/znajome.js';
import { slot, unbox, homePart, MAXSLOT, slotKey } from './gra/dock.js';
import { slug, lobby } from './siec/room-p2p.js';
import { _t, DOT, LOC, EN, setLang, page } from './jezyk/t.js';

page(); // napisy z index.html

const UI = { n: 0 }; // ile razy zmieniło się coś na przyciskach i paskach
const VER = '0.35.0',
  $ = (id) => document.getElementById(id),
  cv = $('c'),
  // zmiana napisu albo widoczności każe telefonowi malować przycisk od nowa, więc ruszam stronę tylko wtedy, gdy coś się naprawdę zmienia
  show = (id, on) => {
    const e = $(id);
    if (e.hidden === !!on) {
      e.hidden = !on;
      UI.n++;
    }
  },
  el = (t, c, x) => {
    const e = document.createElement(t);
    if (c) e.className = c;
    if (x !== undefined) e.textContent = x;
    return e;
  };
// poziom jakości z poprzedniej gry; gdy karta graficzna zaczęła albo przestała pracować, zaczynam od nowa
const LVKEY = 'farmalot-jakosc',
  kept = (() => {
    try {
      const q = JSON.parse(localStorage.getItem(LVKEY));
      if (!q || q.s !== +SOFT) return null;
      return Date.now() - q.t > 432e5 && !SOFT ? Math.max(0, q.l - 1) : q.l; // po pół dnia próbuję o poziom lepiej
    } catch (e) {
      return null;
    }
  })();
let slowGpu = false; // gra zeszła na poziom, na który komputer z działającą kartą nie schodzi
let r;
try {
  // wygładzanie płótna podwaja koszt obrazu, a poziomy 1-3 mają własne; zostaje tylko dla poziomu 4
  r = new THREE.WebGLRenderer({ canvas: cv, antialias: kept === 3, powerPreference: 'high-performance' });
} catch (e) {
  $('load').textContent = _t('Ta przeglądarka nie włączyła grafiki 3D (WebGL). Otwórz stronę w Chrome albo w aplikacji na telefonie.');
  throw e;
}
r.shadowMap.type = THREE.PCFShadowMap;
r.shadowMap.autoUpdate = false;
r.toneMapping = THREE.NeutralToneMapping;

/* ---------- miniatury do sklepu i torby, rysowane przy pierwszym otwarciu ---------- */
const LAB3 = new Map();
const ICON = {},
  ic = { s: new THREE.Scene(), c: new THREE.OrthographicCamera(-1, 1, 1, -1, 0.1, 80), k: document.createElement('canvas') };
{
  const l = new THREE.DirectionalLight('#fff3da', 2.8);
  l.position.set(-2, 5, 4);
  ic.s.add(l, new THREE.HemisphereLight('#e6f2ff', '#b4b494', 2.1));
  ic.s.background = new THREE.Color('#e6ece8');
  ic.k.width = ic.k.height = 128;
  ic.x = ic.k.getContext('2d');
}
function icons(ids) {
  const todo = ids.filter((i) => !ICON[i] && (SHOP[i] || i[0] === 'G' || i[0] === 'N'));
  if (!todo.length) return;
  const b = new THREE.Box3(),
    m = new THREE.Vector3(),
    z = new THREE.Vector3(),
    g0 = U.glow.value,
    sh = r.shadowMap.enabled;
  r.shadowMap.enabled = false;
  r.setRenderTarget(null);
  r.setPixelRatio(1);
  r.setSize(128, 128, false);
  U.glow.value = 0.9;
  U.cut.value.z = 0; // prześwit wokół gracza nie może dziurawić obrazków
  U.cut.value.z = 0; // prześwit wokół gracza nie może dziurawić obrazków
  for (const id of todo) {
    const g = shopModel(id);
    ic.s.add(g);
    b.setFromObject(g);
    b.getCenter(m);
    b.getSize(z);
    const q =
        Math.max(z.y * 0.6 + (z.x + z.z) * 0.24, (z.x + z.z) * 0.37) *
          (id[0] === 'T' ? 0.72 : id[0] === 'S' ? 0.85 : id[0] === 'G' || id[0] === 'N' ? 0.84 : 1) +
        0.05,
      c = ic.c;
    c.left = c.bottom = -q;
    c.right = c.top = q;
    c.position.copy(m).add(new THREE.Vector3(17, 18, 22));
    c.lookAt(m);
    c.updateProjectionMatrix();
    r.render(ic.s, c);
    ic.x.drawImage(cv, 0, 0, 128, 128);
    ICON[id] = ic.k.toDataURL();
    ic.s.remove(g);
  }
  U.glow.value = g0;
  r.shadowMap.enabled = sh;
  size();
}

/* ---------- portret konkretnego zwierzęcia, z jego umaszczeniem ---------- */
const FACE = new Map();
function face(a) {
  const key = a.k + (a.sx === 'm' && a.ag === undefined) + a.d,
    hit = FACE.get(key);
  if (hit) return hit;
  ic.k.width = ic.k.height = 160;
  shoot(a, ic.k, { rot: 1.05, zoom: 1, y: 0 });
  const u = ic.k.toDataURL();
  ic.k.width = ic.k.height = 128;
  if (FACE.size > 400) FACE.clear();
  FACE.set(key, u);
  return u;
}
let model = null; // ostatnio oglądane zwierzę, żeby obracanie nie budowało go od nowa
const unmodel = () => {
  if (!model) return;
  model.g.traverse((o) => {
    if (o.isInstancedMesh) {
      o.geometry.dispose();
      o.dispose();
    }
  });
  model = null;
};
// zdjęcie zwierzęcia na podane płótno: rot obrót, zoom zbliżenie, y przesunięcie w pionie
function shoot(a, out, { rot, zoom, y }) {
  const ml = a.sx === 'm' && a.ag === undefined,
    key = a.k + ml + a.d,
    n = out.width,
    g0 = U.glow.value,
    sh = r.shadowMap.enabled;
  if (!model || model.key !== key) {
    unmodel();
    const g = beast(a.k, ml, a.d),
      b = new THREE.Box3(),
      v = new THREE.Box3();
    g.rotation.y = 1.05;
    g.updateMatrixWorld(true);
    b.makeEmpty();
    g.traverse((o) => {
      if (o.isInstancedMesh) {
        o.geometry.computeBoundingBox();
        v.copy(o.geometry.boundingBox).applyMatrix4(o.matrixWorld);
        if (v.max.x - v.min.x > 0.001) b.union(v);
      }
    });
    model = { key, g, m: b.getCenter(new THREE.Vector3()), z: b.getSize(new THREE.Vector3()) };
  }
  const { g, m, z } = model;
  r.shadowMap.enabled = false;
  r.setRenderTarget(null);
  r.setPixelRatio(1);
  r.setSize(n, n, false);
  U.glow.value = 0.9;
  U.cut.value.z = 0; // prześwit wokół gracza nie może dziurawić obrazków
  U.cut.value.z = 0; // prześwit wokół gracza nie może dziurawić obrazków
  g.rotation.y = rot;
  ic.s.add(g);
  const full = Math.max(z.y * 0.62 + (z.x + z.z) * 0.12, (z.x + z.z) * 0.36) * 0.86,
    q = full / zoom,
    c = ic.c,
    up = y * full;
  c.left = -q;
  c.right = q;
  c.bottom = -q + up;
  c.top = q + up;
  // obrót wokół środka zwierzęcia, nie wokół punktu między kopytami
  const at = new THREE.Vector3(m.x, 0, m.z).applyAxisAngle(new THREE.Vector3(0, 1, 0), rot - 1.05).setY(m.y);
  c.position.copy(at).add(new THREE.Vector3(17, 13, 22));
  c.lookAt(at);
  c.updateProjectionMatrix();
  r.render(ic.s, c);
  const x = out.getContext('2d');
  x.clearRect(0, 0, n, n);
  x.drawImage(cv, 0, 0, n, n);
  ic.s.remove(g);
  U.glow.value = g0;
  r.shadowMap.enabled = sh;
  size();
}

const scene = new THREE.Scene(),
  cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 1, 260);
const sun = new THREE.DirectionalLight(),
  hemi = new THREE.HemisphereLight(),
  fill = new THREE.DirectionalLight('#dfe9ff', 0.35),
  water = makeWater(),
  post = new Post(r);
sun.castShadow = true;
sun.shadow.mapSize.set(1536, 1536);
sun.shadow.bias = -0.0006;
sun.shadow.normalBias = 0.035;
sun.shadow.radius = 3;
const lamps = Array.from({ length: 4 }, () => {
  const l = new THREE.PointLight('#ffb765', 0, 8, 1.3);
  l.position.y = -40;
  scene.add(l);
  return l;
});
scene.add(sun, sun.target, hemi, fill, fill.target, water.mesh);
const fx = new Fx(scene, 340),
  opad = new Opady(scene);

let W = null,
  id = '',
  hour = 'day',
  H = HOURS.day,
  H0 = H,
  ht = 1,
  yaw0 = Math.PI / 4,
  view = { x: 0, z: 0, yaw: yaw0, zoom: 1 },
  goal = { ...view },
  base = 20,
  tilt = 0.7,
  dpr = 1,
  follow = false;

/* ---------- to, z czego korzysta świat ---------- */
let who = { n: '', c: 0 };
try {
  const q = JSON.parse(localStorage.getItem('kepa-ja'));
  if (q) who = { n: String(q.n || '').slice(0, 14), c: clamp(q.c | 0, 0, 5) };
} catch (e) {
  /* brak */
}
let tt = 0;
const pops = [];
let marks = [];
const app = {
  fx,
  joining: false,
  yaw: yaw0,
  get hour() {
    return H;
  },
  world: () => W,
  repeat: () => !!rep, // czy to powtórzenie z przytrzymanego przycisku
  cellHint: () =>
    matchMedia('(pointer: fine)').matches
      ? _t('Kursor wskazuje kratkę, lewy przycisk myszy odkłada worek albo nim rzuca.')
      : _t('Przesuń palcem po ekranie, żeby wybrać kratkę. Bez wyboru worek trafia przed ciebie.'),
  buildHint: () =>
    matchMedia('(pointer: fine)').matches
      ? _t('Kursor wskazuje miejsce, lewy przycisk myszy stawia, R obraca, prawy kończy. Rurę i kabel prawy wykopuje.')
      : _t('Przesuwaj palcem po ekranie, a potem naciśnij przycisk stawiania. Dwa palce obracają widok.'),
  name: () => who.n || _t('Gracz'),
  color: () => who.c,
  coins(n) {
    const k = TEST.dziala() && W && W.auth && W.v === W.s ? '∞' : n;
    if (last.cn === k) return;
    last.cn = k;
    txt('coin', k === '∞' ? k : n.toLocaleString(LOC));
  },
  // coś, co może poczekać na wolną chwilę między klatkami
  idle(fn) {
    const w = W,
      go = () => {
        if (W !== w) return;
        PT.note('zapis');
        fn();
      };
    window.requestIdleCallback && !window.__manual ? requestIdleCallback(go, { timeout: 3000 }) : go();
  },
  focus() {},
  relabel() {
    relabelT = 1;
  },
  // obrazek towaru na worku: materiał robiony raz na rodzaj
  label3(t, k) {
    const id = picOf(t, k);
    if (LAB3.has(id)) return LAB3.get(id);
    const c = document.createElement('canvas'),
      x = c.getContext('2d'),
      T = new THREE.CanvasTexture(c),
      m = new THREE.MeshLambertMaterial({ map: T, transparent: true });
    c.width = c.height = 96;
    T.colorSpace = THREE.SRGBColorSpace;
    LAB3.set(id, m);
    const i = new Image();
    i.onload = () => {
      x.beginPath();
      x.arc(48, 48, 46, 0, 7);
      x.fillStyle = '#e6ece8';
      x.fill();
      x.clip();
      x.drawImage(i, -14, -14, 124, 124);
      T.needsUpdate = true;
    };
    setTimeout(() => {
      icons([id]);
      i.src = ICON[id] || '';
    }, 0);
    return m;
  },
  open(n, at) {
    if (n === 'box') boxCell = at;
    if (W.hold) later = [n, at];
    else openSheet(n, at);
  },
  jump(x, z) {
    view.x = goal.x = x;
    view.z = goal.z = z;
  },
  toast(t) {
    $('toast').textContent = t;
    $('toast').className = 'on' + (LOW.includes(openN) ? ' low' : '');
    toastY();
    clearTimeout(tt);
    tt = setTimeout(() => ($('toast').className = ''), 1800 + t.length * 45);
  },
  info(p) {
    const A = p.id !== undefined && W.ani && W.ani(p.id);
    show('cpic', !!A);
    show('more', !!A);
    show('crank', p.tier >= 0);
    show('codd', !!p.odds);
    txt('codd', p.odds || '');
    show('cfoot', !!p.foot);
    if (A) {
      const f = face(A);
      if ($('cpic').src !== f) $('cpic').src = f;
      $('crank').textContent = p.rank || '';
      $('crank').style.background = TIERC[p.tier || 0];
      if (p.foot && $('cfoot').dataset.u !== String(p.u)) {
        $('cfoot').dataset.u = String(p.u);
        $('cfoot').textContent = p.foot;
        const c = p.u && W.s.cert && W.s.cert[p.u];
        if (c)
          check(A, c).then((q) => {
            if ($('cfoot').dataset.u === String(p.u))
              $('cfoot').textContent =
                p.foot + (q > 0 ? _t(', podpis hodowcy zgodny') : q < 0 ? _t(', UWAGA: dane nie zgadzają się z numerem') : '');
          });
      }
    }
    $('ct').textContent = p.name;
    $('cp').textContent = p.text;
    const d = $('cd');
    d.replaceChildren();
    for (const [n, v] of Object.entries(p.stats || {})) {
      const b = el('dd');
      b.setAttribute('aria-label', v + _t(' na 5'));
      for (let i = 0; i < 5; i++) b.append(el('s', i < v ? 'on' : ''));
      d.append(el('dt', '', n), b);
    }
    show('card', true);
  },
  exam: (i) => insp.done(i),
  pop(x, y, z, t) {
    const e = el('div', 'pop', t);
    $('labels').append(e);
    pops.push({ e, p: new THREE.Vector3(x, y, z), t: 0 });
    if (pops.length > 14) pops.shift().e.remove();
  },
  netUi() {
    crewKey = '';
  },
  progress(p) {
    $('ceS').textContent = _t`Wczytuję wyspę znajomego: ${Math.round(p * 100)}%`;
  },
  uid: (() => {
    let u = '';
    try {
      u = localStorage.getItem('farmalot-id') || '';
      if (!u) localStorage.setItem('farmalot-id', (u = Math.random().toString(36).slice(2, 12) + Date.now().toString(36)));
    } catch (e) {
      /* nic */
    }
    return u;
  })(),
  dockOrig: null,
  dockN: 0,
  dockC: 0,
  ask(peer, u, n) {
    const A = $('ask');
    $('askT').textContent = _t`${n} prosi o partnerstwo. Partner sprzedaje, zamawia i buduje tak jak ty.`;
    A.hidden = false;
    $('askY').onclick = () => {
      A.hidden = true;
      W.grant(peer, u, 1);
      crewKey = '';
    };
    $('askN').onclick = () => {
      A.hidden = true;
      W.say('to', peer, _t('Gospodarz na razie się nie zgodził. Grasz jako pomocnik.'));
    };
  },
  sameRoom: (a, b) => slug(a) === slug(b),
  // znajomy otworzył pokój: tuż po starcie gry dołączam od razu, a w trakcie pytam i odliczam
  autoAsk(n, who) {
    if (performance.now() < 25000) {
      app.toast(_t`${who} gra. Dołączam do pokoju „${n}”…`);
      return Promise.resolve(true);
    }
    const A = $('ask'),
      Y = $('askY'),
      N = $('askN');
    return new Promise((ok) => {
      let s = 12;
      const end = (v) => {
          clearInterval(t);
          A.hidden = true;
          Y.textContent = _t('Zgoda');
          ok(v);
        },
        put = () => (Y.textContent = _t`Dołącz (${s})`),
        // na wyprawie i z otwartym oknem nie odlicza, żeby nic nie przerwać
        t = setInterval(() => {
          if (W.s.ex || openN || W.build || W.job) return;
          if (--s <= 0) end(true);
          else put();
        }, 1000);
      $('askT').textContent = _t`${who} otwiera pokój „${n}”. Dołączyć?`;
      put();
      Y.onclick = () => end(true);
      N.onclick = () => end(false);
      A.hidden = false;
    });
  },
  enter(s, me) {
    app.joining = false;
    if (W && W.isGame && W.auth) W.save();
    let part = null;
    app.dockOrig = null;
    if (net.role === 'd') {
      const o = slot.read();
      if (o && Array.isArray(o.cells)) {
        SCH.note(`dopłynięcie wyspą do pokoju, zapis nr ${o.rev | 0}`);
        try {
          localStorage.setItem('farmalot-kopia', JSON.stringify(o));
        } catch (e) {
          /* brak miejsca */
        }
        unbox(o);
        slot.write(o);
        part = homePart(o);
        app.dockOrig = o;
        app.dockN = part.ani.length;
        app.dockC = part.cells.length;
      }
    }
    setTimeout(() => part && net.mode === 'g' && net.upload(part), 600);
    load('gra', { guest: 1, s, id: me });
    if (openN === 'crew' && !OWN) openSheet(null);
    const zostaly = part && app.dockOrig.bld ? app.dockOrig.bld.length - part.bld.length : 0;
    app.toast(
      OWN
        ? _t('Dołączasz do wspólnej wyspy.')
        : zostaly
          ? _t`Dopływasz główną częścią wyspy. Pozostałe działki i budynki na nich (${zostaly}) czekają w domu.`
          : _t('Jesteś na wyspie znajomego. Wszystko, co zrobicie, jest wspólne.'),
    );
  },
  takeover() {
    const t = W.dump(true);
    load('gra', { s: t, id: net.me, stay: 1 });
    app.toast(_t('Prowadzący wyszedł. Teraz ty prowadzisz wspólną wyspę.'));
  },
  back(why) {
    SCH.note('powrót z pokoju na swoją wyspę');
    app.joining = false;
    app.dockOrig = null;
    if (W && W.isGame && !W.auth) load('gra', {});
    if (why) app.toast(why);
  },
};
const OWN = !!window.KEPA_SERWER; // gra otwarta z własnego serwera
const net = (app.net = new Net(app));
if (OWN)
  app.srv = (t) => {
    if (net.mode !== 'h') return;
    const b = new Blob([t], { type: 'application/json' });
    if (document.hidden && navigator.sendBeacon) navigator.sendBeacon('/zapis', b);
    else fetch('/zapis', { method: 'POST', body: b }).catch(() => {});
  };
const keepMe = () => {
  try {
    localStorage.setItem('kepa-ja', JSON.stringify(who));
  } catch (e) {
    /* nic */
  }
  net.hello();
};

function load(name, opt = {}) {
  const old = W,
    keep = opt.keep;
  if (old && old.isGame && !opt.reset) old.save();
  if (old) {
    scene.remove(old.root);
    old.root.traverse((o) => {
      o.geometry && o.geometry.dispose();
      o.isInstancedMesh && o.dispose();
    });
    if (old.herd) old.herd.free();
  }
  show('card', false);
  for (const p of fx.a) p.l = 0;
  id = name;
  const g = name === 'gra';
  water.u.hq.value = cfg.hq ? 1 : 0;
  U.wind.value = cfg.hq && !cfg.calm ? 1 : 0;
  let o = { reset: opt.reset, s: opt.s, guest: opt.guest, id: opt.id || (net.mode === 'h' ? net.me : undefined), color: who.c };
  if (keep && old && old.isGame) {
    const p = old.me.G.position;
    o = { s: old.dump(true), guest: !old.auth, id: old.myId, color: who.c };
    o.s.me = [p.x, p.z];
    if (old.auth) delete o.s.sh;
  }
  if (g && !OWN) SCH.claim(slotKey());
  W = new Game(app, o);
  scene.add(W.root);
  if (keep && old && old.isGame) {
    W.can = old.can;
    W.seed = old.seed;
    if (!W.auth) W.me.G.position.set(o.s.me[0], 0, o.s.me[1]);
  }
  r.shadowMap.enabled = cfg.hq;
  sun.castShadow = cfg.hq;
  scene.traverse((q) => {
    if (q.material) [].concat(q.material).forEach((m) => (m.needsUpdate = true));
  });
  last = {};
  app.coins(g ? W.s.coins : W.coins);
  for (const n of ['bag', 'team', 'clk']) show(n, g);
  $('a3').hidden = !g;
  if (!g) show('qI', false);
  if (!g) show('quest', false);
  kitKey = '!';
  follow = g;
  label();
  if (!keep) {
    if (!opt.guest && !opt.stay) hour = W.hour;
    setHour(true);
    fit();
    view = { x: W.view.x, z: W.view.z, yaw: yaw0, zoom: 1 };
    if (g) {
      const q = W.me.G.position;
      view.x = q.x;
      view.z = q.z;
    }
    goal = { ...view };
  }
  lit();
}
let relabelT = 0;
function label() {
  relabelT = 0;
  $('labels').replaceChildren();
  pops.length = 0;
  marks = [];
  const add = (e, get, off, o = {}) => {
    $('labels').append(e);
    marks.push({ e, get, off, ...o });
  };
  for (const p of W.people) {
    if (W.isGame && p === W.me) continue;
    const v = new THREE.Vector3();
    add(el('div', 'who' + (p === W.me ? ' me' : ''), W.isGame ? p.n : p.f.n), () => {
      p.G.getWorldPosition(v);
      v.y += p.y;
      return v;
    });
    if (W.isGame)
      add(
        el('div', 'ring'),
        () => {
          p.G.getWorldPosition(v);
          v.y += 2.4;
          return v;
        },
        () => !(p.prog > 0.01),
        { ring: () => p.prog },
      );
  }
  const tag = (name, price, get, run, off) => {
    const e = el('button', 'tag'),
      n = el('span');
    n.append(el('i'), price.toLocaleString(LOC));
    e.append(el('b', '', name), n);
    e.onclick = run;
    add(e, get, off, { price, tag: 1 });
  };
  for (const g of W.tags) {
    const v = new THREE.Vector3(g.x, 0, g.z);
    tag(
      g.name,
      g.price,
      () => v,
      () => g.buy(),
      () => g.off,
    );
  }
  if (W.isGame) {
    const a = new THREE.Vector3(W.sale0[0], 2.95, W.sale0[1]),
      b = new THREE.Vector3(W.board0[0], 2.2, W.board0[1]);
    add(el('div', 'who', _t('Skup')), () => a);
    add(el('div', 'who', _t('Zamówienia')), () => b);
    for (const D of W.docks.values())
      if (D.on) {
        const p = new THREE.Vector3(D.sale[0], 2.95, D.sale[1]),
          q = new THREE.Vector3(D.board[0], 2.2, D.board[1]),
          f = new THREE.Vector3(D.x + 10.6, 3.9, D.z - 7.4);
        add(el('div', 'who', _t('Skup')), () => p);
        add(el('div', 'who', _t('Zamówienia')), () => q);
        add(el('div', 'who me', _t('Wyspa: ') + D.n), () => f);
      }
    // urządzenia, które stoją: krótko, czego im brakuje
    for (const [x, z, t] of W.bad || []) {
      const p = new THREE.Vector3(x, 1.5, z);
      add(
        el('div', 'who bad', t),
        () => p,
        () => Math.hypot(W.me.G.position.x - x, W.me.G.position.z - z) > 12,
      );
    }
    // gotowy towar na stanowiskach
    for (const [x, z, t] of W.done1 || []) {
      const p = new THREE.Vector3(x, 1.5, z);
      add(
        el('div', 'who ok', t),
        () => p,
        () => Math.hypot(W.me.G.position.x - x, W.me.G.position.z - z) > 14,
      );
    }
    const v = new THREE.Vector3();
    add(
      el('div', 'ring'),
      () => {
        const d = W.job.d,
          m = W.me.G.position;
        return v.set(d.x ?? m.x, 1.9, d.z ?? m.z);
      },
      () => !W.job,
      { ring: () => W.prog },
    );
  }
}

/* ---------- jeden podpis naraz, obok zadania: to, czym się właśnie zajmujesz ---------- */
const TB = el('b'),
  TS = el('span'),
  TD = Array.from({ length: 5 }, () => el('i'));
const TI = el('em');
TI.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="10" cy="10" r="6.5"/><path d="M15 15l6 6"/></svg>';
let tipA = 0; // zwierzę opisane na belce; dotknięcie belki otwiera jego okno
$('tip').append(TB, ...TD, TS, TI);
const put = (e, v) => {
  if (e.textContent === v) return;
  e.textContent = v;
  UI.n++;
};
let tipT = 0;
// komunikat staje pod górnymi paskami, żeby ich nie zasłaniać
const toastY = () => ($('toast').style.top = $('top').getBoundingClientRect().bottom + 8 + 'px');
const caught = () => {
  let b = null;
  for (const a of W.s.ani) if (a.fr && (a.held === W.myId || W.boss(a) === W.myId) && (!b || (a.sn ?? 0) > (b.sn ?? 0))) b = a;
  return b;
};
function tips() {
  const t = performance.now();
  if (t - tipT < 150) return;
  tipT = t;
  if ($('toast').className === 'on') toastY();
  let n = '',
    d = '',
    dots = -1;
  tipA = 0;
  if (W.isGame && !W.build && !W.me.sit && !openN && $('card').hidden) {
    const m = W.me.G.position,
      S = W.sel1,
      A = W.act,
      a =
        S && S.key[0] === 'a'
          ? W.ani(+S.key.slice(1))
          : A && A.ai0
            ? W.ani(A.ai0)
            : W.s.ex && m.x > XB && caught()
              ? caught()
              : W.led() || (A && A.ai && W.ani(A.ai)),
      P = W.penOf(m.x, m.z),
      pt = !a && (P || (A && A.x !== undefined && W.penOf(A.x, A.z))),
      x = pt && W.penText(pt);
    let pk = null;
    if (a) tipA = a.i;
    if (a && a.wild && a.x > XB && a.sn !== undefined) {
      n = `${aniName(a)}, ${TIER[look(a.k, a.d).tier]}`;
      dots = Math.round(a.sn * 5);
      d = a.tt
        ? _t('w pułapce, zabierz')
        : a.nt > 0
          ? _t('w sieci, łap szybko!')
          : a.zt > 0
            ? _t('opadło z sił, łap!')
            : a.T >= 0.6
              ? _t('ufa ci, podejdź')
              : WAY[a.k].t;
    } else if (a && a.fr) {
      n = aniName(a);
      dots = Math.round((a.sn ?? 0) * 5);
      d = a.T >= 0.8 ? _t('spokojne') : a.sn >= 0.6 ? _t('szarpie się! daj przysmak') : _t('zmęczone, zbiera siły');
    } else if (a) {
      n = aniName(a);
      dots = Math.round(a.T * 5);
      d = a.wild
        ? _t('dzikie')
        : a.hl < 0.6
          ? _t('słabnie!')
          : a.n2 < 0.3
            ? _t('chce pić')
            : a.n1 < 0.3
              ? _t('chce jeść')
              : KINDS[a.k].big && a.n3 < 0.25
                ? _t('brudne')
                : TIER[look(a.k, a.d).tier];
    } else if (
      ((c) => {
        const V = c && c.t === 'plot' && c.c && c.v && plant(c.c, c.v);
        if (V && (S || V.kl > 1)) {
          n = V.name;
          d = TIER[V.kl];
          return 1;
        }
      })(S ? W.C.get(S.key) : A && A.x !== undefined && W.at(Math.floor(A.x), Math.floor(A.z)))
    ) {
      /* odmiana rośliny */
    } else if (A && A.nk && (pk = W.netInfo(...A.nk.split(',').map(Number)))) [n, d] = pk;
    else if ((pk = W.peek(A))) [n, d] = pk;
    else if (x && x[1] !== _t('pusta')) [n, d] = x;
    else if (W.docks.has(W.here)) {
      n = _t('Wyspa: ') + W.docks.get(W.here).n;
      d = W.here === W.myId ? _t('twój magazyn') : _t('pomagasz tutaj');
    } else {
      const e = W.edge();
      if (e) {
        const c = W.v.coins,
          p = W.landPrice();
        n = _t('Nieznana ziemia');
        d = c >= p ? _t`do kupienia za ${p}` : _t`za ${p}, brakuje ${p - c}`;
      }
    }
  }
  if (W.isGame && !W.build && W.me.sit && !openN && $('card').hidden) {
    const q = W.mudTip();
    if (q) [n, d] = q;
  }
  show('tip', !!n);
  if ($('tip').classList.contains('can') !== !!tipA) $('tip').classList.toggle('can');
  if (!n) return;
  put(TB, n);
  put(TS, d);
  TD.forEach((q, i) => {
    const c = i < dots ? 'on' : '';
    if (q.className !== c) q.className = c;
    if (q.hidden !== dots < 0) q.hidden = dots < 0;
  });
}

/* ---------- światło ---------- */
const NAMES = Object.keys(HOURS),
  sv = new THREE.Vector3(),
  sr = new THREE.Vector3(),
  su = new THREE.Vector3(),
  sc = new THREE.Vector3();
function setHour(now) {
  H0 = H;
  ht = now ? 1 : 0;
  if (now) H = HOURS[hour];
  $('hour').textContent =
    W && W.isGame ? _t('Światło: ') + (sunny ? _t('zawsze dzień') : _t('według pory')) : _t('Pora: ') + _t(HOURS[hour].name);
  ckK = '';
  if (!W || !W.isGame) U.season.value.set(0, 0, 0, 0);
  lit();
}
let sunny = false,
  ckT = 0,
  ckK = '';
try {
  sunny = localStorage.getItem('farmalot-dzien') === '1';
} catch (e) {
  /* nic */
}
const CLOUD = '<path d="M7 15.500a4 4 0 0 1 .4-8A5.500 5.500 0 0 1 18 8.200a3.700 3.700 0 0 1-.6 7.300z" fill="#8fa0b3"/>',
  DROPS =
    '<g stroke="#3f8fd0" stroke-width="2.200" stroke-linecap="round"><path d="M8.500 18.500l-1 3M13 18.500l-1 3M17.500 18.500l-1 3"/></g>',
  FLAKES =
    '<g fill="#7fb4dd"><circle cx="8" cy="20" r="1.500"/><circle cx="12.500" cy="21" r="1.500"/><circle cx="17" cy="19.500" r="1.500"/></g>';
const SUN =
    '<circle cx="12" cy="12" r="5.500" fill="#f2b92c"/><g stroke="#f2b92c" stroke-width="2.600" stroke-linecap="round"><path d="M12 1.800v2M12 20.200v2M1.800 12h2M20.200 12h2M4.800 4.800l1.400 1.400M17.800 17.800l1.400 1.400M4.800 19.200l1.400-1.400M17.800 6.200l1.400-1.400"/></g>',
  MOON = '<path d="M20 14.500A8.500 8.500 0 1 1 9.500 4a7 7 0 0 0 10.500 10.500z" fill="#5b6fc0"/>';
function sky(dt) {
  // światło, kolory i zegar z czasu świata
  ckT -= dt;
  if (ckT > 0) return;
  ckT = 0.12;
  const k = W.ck,
    wx = W.wx,
    q = smoothKey(k, sunny, wx);
  if (q !== ckK) {
    PT.note('zmiana światła');
    ckK = q;
    H = gloom(light(k, sunny), wx.cloud);
    ht = 1;
    paint(k, wx.rain);
    lit();
  }
  const n = wx.rain > 0.1 ? 2 : wx.snow > 0.1 ? 3 : (k.night ? 1 : 0) + (wx.cloud > 0.4 ? 4 : 0);
  if (last.ckn !== n) {
    last.ckn = n;
    $('ckI').innerHTML = n === 2 ? CLOUD + DROPS : n === 3 ? CLOUD + FLAKES : n > 3 ? CLOUD : n ? MOON : SUN;
  }
}
const SEAS = [_t('Wiosna'), _t('Lato'), _t('Jesień'), _t('Zima')];
// u góry jest sama ikona słońca albo księżyca, godzinę i porę roku podaje po dotknięciu
$('clk').onclick = () =>
  app.toast(
    _t`${W.ck.text}, ${SEAS[W.ck.s].toLowerCase()}, dzień ${W.ck.n}, ${windText(W.wnd ?? 0.5)}, ${groundText(W.soak || 0, W.ice)}. ${forecast(W.s.tm || 0)}`,
  );
function weather(dt) {
  // śnieg i liście wokół widoku, tylko ozdoba
  const k = W.ck,
    x = W.wx,
    m = W.me.G.position,
    dim = W.bAt(m.x, m.z) ? 0.35 : 1; // pod dachem opad jest ledwo widoczny
  opad.run(dt, view.x, view.z, x.rain * dim, x.snow * dim, cfg.calm ? 0 : lv > 3 ? 0.45 : lv > 1 ? 0.7 : 1, clamp(H.si / 2.4, 0.45, 1));
  if (lv > 2) return;
  if (x.rain > 0.2 && Math.random() < dt * 30 * x.rain)
    fx.add(view.x + (Math.random() - 0.5) * 18, 0.05, view.z + (Math.random() - 0.5) * 18, 0, 0.9, 0, '#cfe6f5', 0.28, 0.06, 5);
  if (k.s === 2 && Math.random() < dt * 1.6)
    fx.add(
      view.x + (Math.random() - 0.5) * 24,
      5,
      view.z + (Math.random() - 0.5) * 24,
      0.7,
      -0.9,
      0.3,
      ['#e07a2e', '#f2b92c', '#b8443f'][(Math.random() * 3) | 0],
      5.4,
      0.1,
      0,
    );
}
const nextHour = () => {
  if (W.isGame) {
    sunny = !sunny;
    try {
      localStorage.setItem('farmalot-dzien', sunny ? '1' : '0');
    } catch (e) {
      /* nic */
    }
    $('hour').textContent = _t('Światło: ') + (sunny ? _t('zawsze dzień') : _t('według pory'));
    ckK = '';
    return;
  }
  hour = NAMES[(NAMES.indexOf(hour) + 1) % 3];
  setHour(cfg.calm);
};
function lit() {
  sun.color.copy(H.sun);
  sun.intensity = H.si;
  hemi.color.copy(H.sky);
  hemi.groundColor.copy(H.gnd);
  hemi.intensity = H.hi;
  U.glow.value = H.glow;
  for (const l of lamps) {
    l.intensity = H.lamp;
    l.visible = H.lamp > 0.05;
  }
  water.u.deep.value.copy(H.deep);
  water.u.shal.value.copy(H.shal);
  water.u.foam.value.copy(H.foam);
  water.u.shade.value = H.shade;
  scene.background = H.deep;
  sunAim(W && W.isGame ? null : [H.az, H.el]);
  shade();
}
// kierunek słońca: w grze płynnie goni za porą dnia, więc cienie wędrują, a nie skaczą
const SA = { a: null, e: 0, x: 0, z: 0 };
function sunAim(at, dt = 0) {
  const [az, el] = at || sunPath(W.ck, sunny),
    k = SA.a === null || at ? 1 : 1 - Math.exp(-dt * 1.2);
  SA.a = SA.a === null ? az : lerp(SA.a, az, k);
  SA.e = lerp(SA.e, el, k);
  const a = yaw0 - SA.a * 1.9 - 0.2,
    c = Math.cos(SA.e),
    q = Math.min(1.5, 0.75 / Math.tan(SA.e));
  sv.set(Math.sin(a) * c, Math.sin(SA.e), Math.cos(a) * c);
  sr.set(0, 1, 0).cross(sv).normalize();
  su.crossVectors(sv, sr);
  water.u.sun.value.set(-Math.sin(a) * q, -Math.cos(a) * q);
}
function shade() {
  // cień idzie za graczem, przesuwany o całe teksele, żeby krawędzie nie drgały
  if (!W) return;
  const g = W.isGame,
    R = g ? Math.round(clamp(23 / view.zoom, 14, 34)) : Math.max(W.view.w, W.view.h) * 0.62;
  sc.set(g ? view.x : W.view.x, 0, g ? view.z : W.view.z);
  // siatka teksli jest zaczepiona blisko widoku: gdy słońce się obraca, krawędzie cieni przesuwają się gładko
  if (Math.hypot(sc.x - SA.x, sc.z - SA.z) > 12) {
    SA.x = Math.round(sc.x);
    SA.z = Math.round(sc.z);
  }
  const e = (2 * R) / sun.shadow.mapSize.x,
    a = (sc.x - SA.x) * sr.x + (sc.z - SA.z) * sr.z,
    b = (sc.x - SA.x) * su.x + (sc.z - SA.z) * su.z;
  sc.addScaledVector(sr, Math.round(a / e) * e - a).addScaledVector(su, Math.round(b / e) * e - b);
  sun.target.position.copy(sc);
  sun.position.copy(sc).addScaledVector(sv, 60);
  const s = sun.shadow.camera;
  if (s.right !== R) {
    s.left = s.bottom = -R;
    s.right = s.top = R;
    s.near = 5;
    s.far = 130;
    s.updateProjectionMatrix();
  }
}

/* ---------- kamera ---------- */
let w = 1,
  h = 1,
  topPx = 70,
  botPx = 190;
function fit() {
  w = innerWidth;
  h = innerHeight;
  const p = w / h < 0.8,
    V = W.view;
  yaw0 = V.turn && !p ? -Math.PI / 4 : Math.PI / 4;
  tilt = p ? 0.84 : 0.7;
  topPx = p ? 74 : 40;
  botPx = p ? 215 : 40;
  if (V.follow) base = p ? (V.w / w) * h : V.h * (h < 480 ? 0.8 : 1);
  else {
    const free = Math.max(160, h - topPx - botPx),
      fw = V.turn && !p ? V.w * 1.32 : V.w * (p ? V.crop || 1 : 1),
      fh = V.turn && !p ? V.h * 0.66 : V.h;
    base = Math.max((fw / w) * h, (fh / free) * h * (p ? 0.8 : 0.92));
  }
  size();
}
function size() {
  r.setPixelRatio(dpr);
  r.setSize(w, h, false);
  const a = r.getDrawingBufferSize(new THREE.Vector2());
  post.size(a.x, a.y);
}
const mid = () => (botPx + (h - topPx - botPx) / 2) / h,
  dir = new THREE.Vector3();
function aim() {
  const H2 = base / view.zoom / 2,
    A = (H2 * w) / h,
    off = (mid() - 0.5) * 2 * H2;
  app.radius = 0.5 * Math.hypot(2 * A, (2 * H2) / Math.sin(tilt)) + Math.abs(off) / Math.sin(tilt);
  cam.left = -A;
  cam.right = A;
  cam.top = H2 - off;
  cam.bottom = -H2 - off;
  app.yaw = view.yaw;
  dir.set(Math.sin(view.yaw) * Math.cos(tilt), Math.sin(tilt), Math.cos(view.yaw) * Math.cos(tilt));
  cam.position.set(view.x, 0, view.z).addScaledVector(dir, 110);
  cam.lookAt(view.x, 0, view.z);
  cam.updateProjectionMatrix();
  cam.updateMatrixWorld();
  water.u.ax.value.set(Math.sin(view.yaw), Math.cos(view.yaw));
  fill.position.set(view.x, 0, view.z).addScaledVector(dir, 40);
  fill.target.position.set(view.x, 0, view.z);
}
// przycisk zbliżenia: ×1, ×2, ×3 i z powrotem
const zoomNext = () => {
  const z = goal.zoom;
  zoomTo(z < 0.95 ? 1 : z < 1.9 ? 2 : z < 2.9 ? 3 : 1);
};
const zoomTo = (z) => {
  goal.zoom = clamp(z, 0.45, 3);
};

/* ---------- gałka: lewa strona ekranu ---------- */
const stick = $('stick'),
  knob = $('knob'),
  S = { id: null, x: 0, y: 0, cx: 0, cy: 0, t: 0, far: 0 },
  KEY = {};
let kbd = 0; // ostatnio sterowała klawiatura, a nie gałka
function stickOn(e) {
  mouse = null;
  $('pick').hidden = true;
  S.id = e.pointerId;
  S.t = performance.now();
  S.far = 0;
  const b = stick.getBoundingClientRect(),
    R = b.width / 2;
  S.cx = e.clientX;
  S.cy = e.clientY;
  if (Math.hypot(e.clientX - b.left - R, e.clientY - b.top - R) < R) {
    S.cx = b.left + R;
    S.cy = b.top + R;
    stickMove(e);
  } else stick.style.transform = `translate(${clamp(e.clientX, R + 6, w) - b.left - R}px,${clamp(e.clientY, 0, h - R - 6) - b.top - R}px)`;
}
function stickMove(e) {
  const R = 54,
    dx = e.clientX - S.cx,
    dy = e.clientY - S.cy,
    d = Math.hypot(dx, dy),
    k = d > R ? R / d : 1;
  S.far = Math.max(S.far, d);
  S.x = (dx * k) / R;
  S.y = (dy * k) / R;
  knob.style.transform = `translate(${dx * k}px,${dy * k}px)`;
}
function stickOff() {
  S.id = null;
  S.x = S.y = 0;
  knob.style.transform = stick.style.transform = '';
}
stick.addEventListener('pointerdown', (e) => {
  e.preventDefault();
  stick.setPointerCapture(e.pointerId);
  stickOn(e);
});
stick.addEventListener('pointermove', (e) => e.pointerId === S.id && stickMove(e));
for (const n of ['pointerup', 'pointercancel']) stick.addEventListener(n, (e) => e.pointerId === S.id && stickOff());
function drive(dt) {
  const tg = W.isGame && W.tg;
  // po rzucie gałka jeszcze wychylona do celowania nie porywa postaci, dopóki kciuk nie wróci na środek
  if (tg) S.lock = S.id !== null;
  else if (S.id === null || Math.hypot(S.x, S.y) < 0.28) S.lock = false;
  let x = tg || S.lock ? 0 : S.x,
    y = tg || S.lock ? 0 : S.y;
  if (PT.walk) {
    x = Math.cos(PT.walk);
    y = Math.sin(PT.walk);
  }
  if (KEY.a || KEY.arrowleft) x -= 1;
  if (KEY.d || KEY.arrowright) x += 1;
  if (KEY.w || KEY.arrowup) y -= 1;
  if (KEY.s || KEY.arrowdown) y += 1;
  let m = Math.hypot(x, y);
  if (m > 1) {
    x /= m;
    y /= m;
    m = 1;
  }
  if (m < 0.14) x = y = 0;
  else if (KEY.shift) {
    x *= 0.33;
    y *= 0.33;
  }
  const s = Math.sin(view.yaw),
    c = Math.cos(view.yaw),
    v = 4.7,
    vx = (x * c + y * s) * v,
    vz = (-x * s + y * c) * v;
  if (W.isGame) {
    // w pojeździe klawisze to pedały i kierownica: W gaz, S hamulec i wsteczny, A i D skręt
    const kx = (KEY.a || KEY.arrowleft ? 1 : 0) - (KEY.d || KEY.arrowright ? 1 : 0),
      ky = (KEY.w || KEY.arrowup ? 1 : 0) - (KEY.s || KEY.arrowdown ? 1 : 0);
    if (S.id !== null) kbd = 0;
    else if (kx || ky) kbd = 1;
    W.keys = kbd && W.isGame ? [ky * (KEY.shift ? 0.5 : 1), kx] : null;
    W.vx = vx;
    W.vz = vz;
    if (tg && S.id !== null) W.aimBy(S.x * c + S.y * s, -S.x * s + S.y * c, dt);
    else if (tg && mouse) aimAt(...mouse);
    else if (mouse && !W.build && W.cellLoad()) pointAt(...mouse);
    else if (!mouse && W.cpt && W.cpt[4]) W.cpt = null;
  } else if (m > 0.14) {
    if (!follow) {
      follow = true;
      if (goal.zoom < 1.7) goal.zoom = 1.7;
    }
    W.drive(vx, vz, dt);
  }
}

/* ---------- reszta ekranu: kamera, szczypanie, stuknięcie ---------- */
const P = new Map();
let mouse = null; // ostatnie miejsce kursora, tylko dla myszy
function aimAt(x, y) {
  ray.setFromCamera(new THREE.Vector2((x / w) * 2 - 1, 1 - (y / h) * 2), cam);
  if (ray.ray.intersectPlane(pl, hit)) W.aimAt(hit.x, hit.z);
}
// budowanie: punkt na ziemi pod kursorem i przesunięcie palca przeliczone na ziemię
const ground = (x, y) => {
  ray.setFromCamera(new THREE.Vector2((x / w) * 2 - 1, 1 - (y / h) * 2), cam);
  return ray.ray.intersectPlane(pl, hit) ? [hit.x, hit.z] : null;
};
const pointAt = (x, y) => {
  const q = ground(x, y);
  if (!q) return;
  if (W.build) W.point(...q);
  else {
    W.pointCell(...q);
    W.cpt[4] = !!mouse; // kursor myszy prowadzi kratkę cały czas, wybór palcem przepada, gdy odejdziesz
  }
};
const slideBy = (x, y, dx, dy) => {
  const a = ground(x - dx, y - dy),
    b = ground(x, y);
  if (a && b) W[W.build ? 'dragPut' : 'dragCell'](b[0] - a[0], b[1] - a[1]);
};
let moved = 0,
  pinch = 0,
  ang = 0;
cv.addEventListener('pointerdown', (e) => {
  if (e.pointerType === 'mouse') mouse = [e.clientX, e.clientY];
  W.byMouse = e.pointerType === 'mouse';
  if (e.button === 2 && W.isGame && W.tg) return (W.tg = null);
  if (e.button === 2 && W.isGame && W.build) {
    // liczy się miejsce kliknięcia, a nie to sprzed klatki
    pointAt(e.clientX, e.clientY);
    W.tc0 = W.aim();
    return W.pA || W.digAt() ? grab() : build();
  }
  cv.setPointerCapture(e.pointerId);
  cv.focus({ preventScroll: true });
  if (W.isGame && W.build && e.pointerType !== 'mouse') {
    // w budowaniu cały ekran poza samą gałką służy do przesuwania tego, co stawiasz
    const b = stick.getBoundingClientRect(),
      R = b.width / 2;
    if (S.id === null && Math.hypot(e.clientX - b.left - R, e.clientY - b.top - R) < R * 1.25) return stickOn(e);
  } else if (S.id === null && e.pointerType !== 'mouse' && e.clientX < w * 0.46 && e.clientY > h * 0.42) return stickOn(e);
  P.set(e.pointerId, [e.clientX, e.clientY]);
  moved = P.size === 1 ? 0 : 99;
  pinch = 0;
});
cv.addEventListener('pointermove', (e) => {
  if (e.pointerType === 'mouse') mouse = [e.clientX, e.clientY];
  W.byMouse = e.pointerType === 'mouse';
  if (e.pointerId === S.id) return stickMove(e);
  const o = P.get(e.pointerId);
  if (e.pointerType === 'mouse' && W.isGame && (W.build || W.cellLoad()) && !(o && moved > 9)) pointAt(e.clientX, e.clientY);
  if (!o) return;
  const dx = e.clientX - o[0],
    dy = e.clientY - o[1];
  o[0] = e.clientX;
  o[1] = e.clientY;
  moved += Math.abs(dx) + Math.abs(dy);
  if (P.size === 1) {
    if (W.isGame && e.pointerType !== 'mouse' && (W.build || W.cellLoad())) {
      if (moved > 6) slideBy(e.clientX, e.clientY, dx, dy);
      return;
    }
    if (moved > 9) goal.yaw = view.yaw -= dx * 0.0065;
    return;
  }
  const [a, b] = [...P.values()],
    d = Math.hypot(a[0] - b[0], a[1] - b[1]),
    g = Math.atan2(a[1] - b[1], a[0] - b[0]);
  if (pinch) {
    zoomTo((goal.zoom * d) / pinch);
    view.zoom = goal.zoom;
    goal.yaw = view.yaw = turnTo(view.yaw, view.yaw + (g - ang), 1);
  }
  pinch = d;
  ang = g;
});
const up = (e) => {
  if (e.pointerId === S.id) {
    const q = S.far < 9 && performance.now() - S.t < 260;
    stickOff();
    if (q && e.type === 'pointerup') tap(e.clientX, e.clientY);
    return;
  }
  if (!P.has(e.pointerId)) return;
  P.delete(e.pointerId);
  pinch = 0;
  if (e.type === 'pointerup' && moved < 10 && !P.size) tap(e.clientX, e.clientY);
};
cv.addEventListener('pointerup', up);
cv.addEventListener('pointercancel', up);
addEventListener('contextmenu', (e) => e.preventDefault());
cv.addEventListener(
  'wheel',
  (e) => {
    e.preventDefault();
    zoomTo(goal.zoom * Math.exp(-e.deltaY * 0.0012));
  },
  { passive: false },
);
const ray = new THREE.Raycaster(),
  pl = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0),
  hit = new THREE.Vector3(),
  q3 = new THREE.Vector3();
const px = (v) => {
  q3.copy(v).project(cam);
  return [((q3.x + 1) / 2) * w, ((1 - q3.y) / 2) * h];
};
let pickT = 0; // lista, gdy w jednym miejscu jest kilka rzeczy
function closePick() {
  $('pick').hidden = true;
  clearTimeout(pickT);
}
function choose(e) {
  closePick();
  if (e.open) {
    const m = W.me.G.position;
    if (Math.hypot(e.x - m.x, e.z - m.z) < e.near) return app.open(e.open, e.at);
    if (e.open === 'exp')
      return app.toast(e.x > XB ? _t('Podejdź bliżej do łodzi albo dotknij zegara wyprawy u góry.') : _t('Podejdź bliżej do łodzi.'));
  }
  const same = W.sel1 && W.sel1.key === e.key;
  if (same && e.key[0] === 'a') {
    const a = W.ani(+e.key.slice(1));
    if (a) insp.open(a);
    return;
  }
  W.setPick(e);
}
function openPick(l, x, y) {
  const P = $('pick');
  P.replaceChildren(
    ...l.map((e) => {
      const b = el('button', '', e.n);
      b.onclick = () => choose(e);
      return b;
    }),
  );
  P.hidden = false;
  const q = P.offsetWidth,
    k = P.offsetHeight;
  P.style.left = clamp(x - q / 2, 10, w - q - 10) + 'px';
  P.style.top = clamp(y - k - 26, topPx + 6, h - k - 10) + 'px';
  clearTimeout(pickT);
  pickT = setTimeout(closePick, 7000);
}
let cardA = null,
  cardT = 0; // karta zwierzęcia odświeża się, dopóki jest otwarta
function tap(x, y) {
  show('card', false);
  if (W.isGame && W.build) {
    // palec tylko wskazuje miejsce, stawia przycisk; kliknięcie myszą stawia od razu
    pointAt(x, y);
    if (mouse && W.sel) W.place(...W.aim());
    return;
  }
  if (W.isGame && !W.tg && W.cellLoad()) {
    // niesiesz ładunek: palec wybiera kratkę, kliknięcie myszą od razu odkłada albo rzuca
    pointAt(x, y);
    if (mouse) {
      press();
      release();
    }
    return;
  }
  if (W.isGame && W.tg) {
    aimAt(x, y); // palcem przestawiasz celownik, myszą od razu rzucasz
    if (mouse) W.throwNow();
    return;
  }
  if (W.isGame) {
    closePick();
    const busy = W.me.sit || W.held() || W.pushed() || W.loadOn('p' + W.myId);
    ray.setFromCamera(new THREE.Vector2((x / w) * 2 - 1, 1 - (y / h) * 2), cam);
    if (!ray.ray.intersectPlane(pl, hit)) return;
    // z konia i z pełnymi rękami da się tylko otwierać łódź, tablicę, Skup i skrzynie
    const l = W.targets(hit.x, hit.z, px, x, y).filter((e) => !busy || e.open);
    if (!l.length) return busy || W.setPick(null);
    if (l.length > 1 && !(l[0].d < 9 && l[1].d > 24)) return openPick(l, x, y);
    return choose(l[0]);
  }
  let b = null,
    bd = 1e9;
  for (const p of W.picks) {
    const [a, c] = px(p.get()),
      d = Math.hypot(a - x, c - y);
    if (d < Math.max(26, p.r) && d < bd) {
      bd = d;
      b = p;
    }
  }
  if (b) app.info(b);
}

/* ---------- prawa ręka ---------- */
let later = null; // okno czekające na puszczenie przycisku
const press = () => {
    if (W.isGame) {
      if (W.build) {
        if (W.tc0) W.place(...W.tc0);
      } else {
        W.hold = 1;
        if (W.act && !W.job) W.begin(W.act);
      }
    } else {
      const p = W.near();
      if (p) app.info(p);
    }
  },
  release = () => {
    if (W.isGame) W.hold = 0;
    if (!later) return;
    const n = later; // okno otwiera się dopiero po puszczeniu palca, żeby to samo dotknięcie go nie zamknęło
    later = null;
    openSheet(...n);
  };
$('au').onclick = () => W.isGame && W.setAuto(!W.auto);
$('nx').onclick = () => W.isGame && W.nextPick();
$('trk').onclick = () => W.isGame && W.track(0);
const second = () => {
    if (!W.isGame) return;
    if (W.build) W.rot = (W.rot + 1) % 4;
    else if (W.act2) W.begin(W.act2);
  },
  build = () => {
    if (!W.isGame || (W.me.G.position.x > XB && !W.build && !W.mount() && !W.drv())) return;
    const v = W.drv(),
      q = W.mount();
    if (v) return Math.abs(W.vs) > 2.5 ? app.toast(_t('Najpierw zwolnij.')) : W.send('out', v.i);
    if (q) return W.send('unride', q.i);
    W.setBuild(!W.build);
    kitKey = '';
    show('card', false);
  },
  grab = () => {
    if (W.build && W.pA) {
      W.pA = null;
      app.toast(_t('Początek skasowany.'));
    } else if (W.digAt()) W.send('netoff', ...W.digAt());
    else if (W.build && W.tc0) {
      const p = W.at(...W.tc0);
      if (p && (p.t.startsWith('t_') || p.t === 'rock' || p.t === 'stump'))
        app.toast(_t('Drzewa i skały usuwa się narzędziem, poza trybem budowania.'));
      else if (W.razeAt()) {
        const b = W.razeAt();
        W.setBuild(false);
        app.open('bud', b.i);
      } else W.send('take', ...W.tc0);
    }
  };
let rep = 0;
const btn = (e, fn, off, again) => {
  const end = () => {
    clearInterval(rep);
    rep = 0;
    off && off();
  };
  e.addEventListener('pointerdown', (v) => {
    v.preventDefault();
    try {
      e.setPointerCapture(v.pointerId);
    } catch (_) {
      /* nic */
    }
    clearInterval(rep);
    rep = 0;
    fn();
    if (again && again()) rep = setInterval(() => (again() ? fn() : end()), 300);
  });
  for (const n of ['pointerup', 'pointercancel', 'lostpointercapture']) e.addEventListener(n, end);
  e.addEventListener('click', (v) => {
    if (v.detail === 0) {
      fn();
      off && off();
    }
  });
};
btn($('main'), press, release, () => W.isGame && W.build && W.sel && W.sel[0] === 'C');
btn($('a1'), second);
btn($('a4'), () => W.isGame && !W.build && W.act3 && W.begin(W.act3));
btn($('a2'), grab, null, () => W.build);
btn($('a3'), build);
btn($('jp'), () => W.isGame && W.jump());
/* ---------- rzecz w ręce: wybierasz ją w torbie, mała ikona wabi nią zwierzęta ---------- */
const HAND = 'farmalot-reka',
  tempts = (k) => Object.keys(KINDS).some((q) => likes(q, k)); // czy jakieś zwierzę to lubi
let hand = null,
  snackK = null;
try {
  hand = localStorage.getItem(HAND);
} catch (e) {
  /* brak pamięci */
}
function equip(k) {
  hand = hand === k ? null : k;
  try {
    if (hand) localStorage.setItem(HAND, hand);
    else localStorage.removeItem(HAND);
  } catch (e) {
    /* brak pamięci */
  }
  if (hand && FEED.includes(hand)) W.fk = hand; // to samo trafia do koryta i pułapki
  if (W.lure) W.send('lure', hand && !FOOD[hand] ? hand : null);
}
const wave = () => {
  if (!W.isGame || !(W.v.goods[hand] > 0)) return;
  if (FOOD[hand]) return void W.send('snack', hand);
  W.send('lure', W.lure ? null : hand);
};
$('hand').onclick = wave;
$('zm').onclick = zoomNext;
$('seed').onclick = () => {
  if (snackK) {
    W.send('snack', snackK);
    return;
  }
  if (W.act && W.act.feed) {
    const l = FEED.filter((q) => W.v.goods[q] > 0);
    if (l.length) {
      W.fk = l[(l.indexOf(W.fk) + 1) % l.length];
      app.toast(_t('Karma: ') + GOODS[W.fk].n + '.');
    }
    return;
  }
  const own = seedList(),
    l = own.length ? own : Object.keys(CROPS);
  W.seed = l[(l.indexOf(W.seed) + 1) % l.length];
  app.toast(_t('Nasiona: ') + seedName(W.seed) + klas(W.seed) + '.');
};
const seedList = () => {
    const o = Object.keys(CROPS);
    return Object.keys(W.v.seeds)
      .filter((k) => W.v.seeds[k] > 0 && CROPS[seedKey(k)[0]])
      .sort((a, b) => o.indexOf(seedKey(a)[0]) - o.indexOf(seedKey(b)[0]) || seedClass(b) - seedClass(a));
  },
  klas = (k) => (seedClass(k) < 0 ? '' : _t`, klasa ${seedClass(k) + 1}`);
addEventListener('keydown', (e) => {
  const k = e.key.toLowerCase();
  if (k === 'escape') {
    if (W.isGame) W.tg = null;
    openSheet(null);
    return;
  }
  if ((e.ctrlKey || e.metaKey) && k === 's') {
    e.preventDefault();
    return void saveNow();
  }
  if (e.ctrlKey || e.metaKey || !$('veil').hidden) return;
  KEY[k] = 1;
  if (e.target.closest && e.target.closest('button') && (k === ' ' || k === 'enter')) return;
  if (e.repeat) return;
  if (k === ' ' && W.isGame) {
    e.preventDefault();
    W.jump();
  } else if (k === 'e' || k === ' ') {
    e.preventDefault();
    press();
  } else if (k === 'f') second();
  else if (k === 'g' && W.isGame && !W.build && W.act3) W.begin(W.act3);
  else if (k === 'b') build();
  else if (k === 'q') wave();
  else if (k === 'z') zoomNext();
  else if (k === 'c' && W.isGame && (W.auto || W.auK)) W.setAuto(!W.auto);
  else if (k === 'r' && W.isGame && W.build) second();
  else if (k === 'x' && W.isGame) grab();
  else if (k === '[') turn(1);
  else if (k === ']') turn(-1);
});
addEventListener('keyup', (e) => {
  const k = e.key.toLowerCase();
  delete KEY[k];
  if (k === 'e' || k === ' ') release();
});
addEventListener('blur', () => {
  for (const k in KEY) delete KEY[k];
  stickOff();
  release();
});

/* ---------- HUD ---------- */
let kitKey = '',
  boxT = 0,
  last = {},
  crewKey = '';
const txt = (k, v) => {
  if (last[k] !== v) {
    last[k] = v;
    $(k).textContent = v;
    UI.n++;
  }
};
function iconBtn(id, ic, n, label) {
  // mały okrągły przycisk: obrazek rzeczy i liczba sztuk
  const key = ic + n + label;
  if (last['i' + id] === key) return;
  last['i' + id] = key;
  icons([ic]);
  const e = $(id);
  e.replaceChildren(pic(ic), el('b', '', String(n)));
  e.ariaLabel = label;
  e.title = label;
}
function hud() {
  if (relabelT) label();
  if (!W.isGame) {
    const p = W.near();
    txt('mt', p ? _t('Zobacz') : _t('Akcja'));
    txt('ms', p ? p.name : '');
    $('main').classList.toggle('dim', !p);
    for (const n of ['kit', 'seed', 'hand', 'a1', 'a2', 'jp', 'dir']) show(n, false);
    return;
  }
  const a = W.act,
    b2 = W.act2,
    b = W.build,
    S = W.v,
    st = b ? W.stock() : null;
  if (performance.now() - boxT > 300) {
    boxT = performance.now();
    if (openN === 'box') boxUi();
    if (openN === 'bud') budUi();
    if (openN === 'prz') przUi();
    if (openN === 'insp') insp.draw();
    if (openN === 'flock') herd.tick();
    const n = bulk(S),
      hot = n > W.bagMax();
    txt('bagN', String(n));
    if (last.hv !== hot) {
      last.hv = hot;
      $('bag').classList.toggle('heavy', hot);
      if (hot) app.toast(_t('Niesiesz za dużo i idziesz wolniej. Odłóż coś do skrzyni, na paletę albo weź taczkę.'));
    }
  }
  if (W.goal) quest(W.goal, W.s.q);
  if (b) {
    const n = (st.find((q) => q[0] === W.sel) || [0, 0])[1],
      P = W.sel && W.sel[0] === 'P',
      Q = W.sel && W.sel[0] === 'Q';
    const dg = Q && (W.digAt() || [])[0] === W.sel.slice(2);
    txt('mt', dg ? _t('Wykop') : Q ? (W.pA ? _t('Dotąd') : _t('Odtąd')) : P ? _t('Wytycz') : _t('Postaw'));
    txt(
      'ms',
      W.over && W.okPut && !Q
        ? _t('zniszczy uprawę')
        : Q
          ? W.pA
            ? _t`kratek ${W.pvN}, masz ${n}`
            : dg
              ? _t('odcinek')
              : NETB[W.sel.slice(2)]
                ? _t('masz ') + n
                : _t('ścieżki')
          : n
            ? P
              ? _t('plac')
              : _t('zostało ') + n
            : _t('brak'),
    );
    $('main').classList.toggle('dim', !((n || Q) && W.okPut));
    $('main').style.setProperty('--p', 0);
  } else {
    const au = W.job && W.job.d.auto;
    txt('mt', au ? _t('Zbieram') : W.sel1 && W.sel1.go ? _t('Idę') : a ? a.label : _t('Akcja'));
    txt(
      'ms',
      W.job
        ? Math.max(0, W.job.d.time - W.job.t)
            .toFixed(1)
            .replace('.', DOT) + _t(' s')
        : (a && a.sub) || '',
    );
    $('main').classList.toggle('dim', !au && (!a || !!a.miss || (!a.time && !a.run && !a.cmd)));
    const p = Math.round(W.prog * 100);
    if (last.p !== p) {
      last.p = p;
      $('main').style.setProperty('--p', p);
    }
  }
  show('a1', b ? !NETB[W.sel?.slice(2)] && W.sel !== 'P:silo' : !!b2);
  show('a2', b);
  if (b) txt('a2t', W.pA ? _t('Anuluj') : W.digAt() ? _t('Wykop') : W.razeAt() ? _t('Zburz') : _t('Zabierz'));
  $('a2').classList.toggle('dig', b && !!W.digAt());
  show('au', !b && !!W.auK && W.autoFree());
  if (last.au !== W.auto) {
    last.au = W.auto;
    $('au').setAttribute('aria-pressed', !!W.auto);
  }
  txt('auS', _t(W.auK || ''));
  show('nx', !b && !W.job && W.many > 1 && !W.tg);
  const tk = W.trkAt();
  show('trk', !!tk && !b);
  if (tk) txt('trkT', `${aniName(W.ani(W.trk))}, ${Math.round(Math.hypot(tk.x - W.me.G.position.x, tk.z - W.me.G.position.z))} m`);
  show('jp', !b && !W.drv());
  show('kit', b);
  show('a3', !(W.me.G.position.x > XB) || !!W.mount() || !!W.drv());
  if (last.b !== b) {
    last.b = b;
    $('a3').className = b ? 'on' : '';
    $('a3').setAttribute('aria-pressed', b);
    $('a1i').style.display = b ? '' : 'none';
  }
  txt('a1t', b ? _t('Obróć') : b2 ? b2.label : '');
  txt('a1s', b ? '' : (b2 && b2.sub) || '');
  const b3 = b ? null : W.act3;
  show('a4', !!b3);
  $('a4').classList.toggle('up', !!(a && (a.seed || a.feed)));
  if (b3) txt('a4t', b3.label);
  {
    const q = !!(W.drv() || W.mount());
    if (last.sd !== q) {
      last.sd = q;
      const i = $('a3').querySelector('svg');
      if (i) i.style.display = q ? 'none' : '';
      W.xr.visible = !q;
    }
  }
  txt('a3t', b ? _t('Koniec') : W.drv() ? _t('Wysiądź') : W.mount() ? _t('Zsiądź') : _t('Buduj'));
  const inX = W.me.G.position.x > XB;
  snackK = inX && (W.stm ?? 1) < 0.5 ? SNACK.find((k) => S.goods[k] > 0) : null;
  const sf = !!(a && (a.seed || a.feed)) && !snackK;
  show('xt', inX && !!W.s.ex);
  if (inX && W.s.ex) {
    const t = Math.max(0, Math.ceil(W.s.ex.t ?? 0));
    txt('xtT', `${Math.floor(t / 60)}:${String(t % 60).padStart(2, '0')}`);
    const st = Math.round((W.stm ?? 1) * 50) * 2,
      low = W.spent ? 2 : st < 30 ? 1 : 0;
    if (last.xs !== st) {
      last.xs = st;
      $('xtB').style.width = st + '%';
    }
    if (last.xl !== low + (t < 60 ? 4 : 0)) {
      last.xl = low + (t < 60 ? 4 : 0);
      $('xt').className = 'plate' + (low ? ' low' : '') + (t < 60 ? ' hot' : '');
    }
  }
  W.hand = hand;
  show('zm', !b);
  txt('zm', '×' + (Math.abs(goal.zoom - Math.round(goal.zoom)) < 0.06 ? Math.round(goal.zoom) : goal.zoom.toFixed(1).replace('.', DOT)));
  const feedK = W.v.goods[W.fk] > 0 ? W.fk : FEED.find((q) => W.v.goods[q] > 0) || 'hay';
  show('seed', !b && (sf || !!snackK || W.auto === 'siew') && (!W.job || W.auto === 'siew'));
  if (snackK) iconBtn('seed', 'G:' + snackK, S.goods[snackK], _t('Zjedz dla sił: ') + GOODS[snackK].n);
  else if (a && a.feed) iconBtn('seed', 'G:' + feedK, S.goods[feedK] || 0, _t('Zmień karmę: ') + GOODS[feedK].n);
  else iconBtn('seed', 'N:' + seedKey(W.seed)[0], S.seeds[W.seed] || 0, _t('Zmień nasiona: ') + seedName(W.seed) + klas(W.seed));
  const hn = hand && S.goods[hand] > 0;
  show('hand', !!hn && !b && !W.tg && !W.drv() && !W.mount() && !W.held());
  if (hn)
    iconBtn(
      'hand',
      'G:' + hand,
      S.goods[hand],
      (FOOD[hand] ? _t('Zjedz: ') : W.lure ? _t('Schowaj przynętę: ') : _t('Wab przysmakiem: ')) + goodName(hand),
    );
  if (last.lu !== !!W.lure) {
    last.lu = !!W.lure;
    $('hand').setAttribute('aria-pressed', !!W.lure);
  }
  if (cardA && !$('card').hidden && performance.now() - cardT > 600) {
    cardT = performance.now();
    const q = W.ani && W.ani(cardA.i);
    if (q) app.info(W.aniInfo(q));
    else {
      cardA = null;
      show('card', false);
    }
  }
  const cr = net.live ? net.crew().length + 1 : 0;
  txt('teamN', cr ? String(cr) : '');
  if (b) {
    const k = st.map((q) => q.join('')).join() + W.sel + (W.sel && W.sel[0] === 'Q' ? W.rot % 4 : '');
    if (k !== kitKey) {
      kitKey = k;
      icons(st.map((q) => q[0].replace('Q:', 'C:')));
      const L = $('kitL'),
        sx = L.scrollLeft;
      L.replaceChildren(
        ...st.map(([t, n]) => {
          const e = el('button'),
            i = new Image();
          i.src = ICON[t.replace('Q:', 'C:')];
          i.alt = SHOP[t.replace('Q:', 'C:')].n;
          e.append(i, el('b', '', n));
          e.setAttribute('aria-pressed', t === W.sel);
          e.onclick = () => {
            W.sel = t;
            W.rot = 0;
          };
          return e;
        }),
      );
      L.scrollLeft = sx;
    }
    // opis nad listą zmienia się od razu, gdy kursor albo palec wejdzie na leżącą rurę
    const nm = W.sel && W.sel[0] === 'Q' ? SHOP['C:' + W.sel.slice(2)].n : '',
      dn = W.digAt(),
      same = dn && W.sel === 'Q:' + dn[0],
      what = dn && PARTS[dn[0]].n.toLowerCase();
    txt(
      'kitN',
      dn
        ? W.byMouse
          ? _t`${same ? _t('Kliknij') : _t('Prawy przycisk myszy')}: wykopie żółty odcinek (${what})`
          : _t`„Wykop” zabierze żółty odcinek (${what})`
        : !st.length
          ? _t('Nie masz czego postawić. Zamów plan budynku albo płot przy tablicy.')
          : nm && NETB[W.sel.slice(2)]
            ? nm + (W.pA ? _t(': wskaż koniec') : _t(': wskaż początek i koniec'))
            : nm
              ? _t('Plan: ') + nm.toLowerCase() + (W.rot % 4 === 3 ? _t(', cały plac od rogu do rogu') : _t`, szerokość ${(W.rot % 4) + 1}`)
              : SHOP[W.sel]
                ? SHOP[W.sel].n +
                  (W.sel === 'P:silo'
                    ? W.siloSites().ok.length
                      ? _t(', postaw na zielonym polu przy nabrzeżu')
                      : _t(', przy nabrzeżu brakuje miejsca')
                    : '') +
                  (W.sel === 'C:pompa' && W.tc0 ? (W.source(...W.tc0) ? _t(': sięgnie do wody') : _t(': tu za daleko od wody')) : '')
                : '',
    );
  }
}
let qSeen = null,
  qOpen = false,
  qT = 0; // zadanie pokazuje się na chwilę, potem zostaje ikona chorągiewki; dotknięcie rozwija je z powrotem
function quest(g, n) {
  const now = performance.now();
  if (g.t !== qSeen) {
    qSeen = g.t;
    qOpen = true;
    qT = now + 7000;
  }
  if (qOpen && qT && now > qT) qOpen = false;
  const end = !g.p && !g.at && g.t.startsWith(_t('Gospodarstwo'));
  show('qI', !end || qOpen);
  show('quest', qOpen);
  txt('qt', g.t);
  txt('qp', g.p);
  txt('qN', qOpen ? '' : g.p);
  if (last.qo !== qOpen) {
    last.qo = qOpen;
    $('quest').className = 'plate' + (qOpen ? ' open' : '');
    $('qI').setAttribute('aria-expanded', qOpen);
  }
}
$('qI').onclick = $('quest').onclick = () => {
  qOpen = !qOpen;
  qT = 0;
};
function guide(g) {
  // strzałka do celu, gdy jest poza ekranem
  const d = $('dir');
  if (!g || W.build) return show('dir', false);
  const [x, y] = px(g),
    l = 30,
    t = topPx + 34,
    R = w - 30,
    B = h - botPx - 24;
  if (x > l && x < R && y > t && y < B) return show('dir', false);
  const cx = w / 2,
    cy = (t + B) / 2,
    dx = x - cx,
    dy = y - cy,
    k = Math.min((R - cx) / Math.abs(dx || 1), (B - cy) / Math.abs(dy || 1));
  show('dir', true);
  d.style.transform = `translate(${cx + dx * k}px,${cy + dy * k}px) rotate(${Math.atan2(dy, dx)}rad)`;
}

/* ---------- strzałki przy przewijanych paskach ---------- */
const SIDE = ['shC', 'kitL'].map((i) => {
  const L = $(i),
    b = el('div', 'arw'),
    l = el('button', 'ar l', '‹'),
    q = el('button', 'ar r', '›');
  L.before(b);
  b.append(l, L, q);
  l.ariaLabel = _t('Przewiń w lewo');
  q.ariaLabel = _t('Przewiń w prawo');
  for (const [e, s] of [
    [l, -1],
    [q, 1],
  ])
    e.onclick = () => L.scrollBy({ left: s * L.clientWidth * 0.7, behavior: cfg.calm ? 'auto' : 'smooth' });
  return [L, l, q];
});
let arT = 0;
function arrows() {
  const t = performance.now();
  if (t - arT < 120) return;
  arT = t;
  for (const [L, l, q] of SIDE) {
    if (!L.clientWidth) continue;
    const a = L.scrollLeft > 6,
      b = L.scrollLeft + L.clientWidth < L.scrollWidth - 6;
    l.hidden = !a;
    q.hidden = !b;
  }
  for (const n of ['shL', 'seL', 'crL', 'baL']) {
    const e = $(n);
    if (e.clientHeight) e.classList.toggle('more', e.scrollTop + e.clientHeight < e.scrollHeight - 8);
  }
}

/* ---------- okna ---------- */
const LOW = ['insp', 'flock', 'box', 'bags', 'bud']; // przy tych oknach komunikat jest na dole, żeby nie zasłaniał treści
const SHEETS = [
  'karta',
  'insp',
  'box',
  'klucz',
  'exp',
  'flock',
  'isl',
  'save',
  'shop',
  'sell',
  'craft',
  'bud',
  'prz',
  'bags',
  'crew',
  'menu',
  'ust',
  'jak',
  'pom',
];
let cart = {},
  cat = '',
  openN = null;
// okna otwarte z menu mają strzałkę powrotu, a otwarte wprost z gry nie
const PARENT = { flock: 'menu', crew: 'menu', isl: 'menu', save: 'menu', ust: 'menu', jak: 'menu', klucz: 'ust' };
let viaMenu = false;
function goBack(n, from) {
  if (n !== from) viaMenu = !!n && (from === PARENT[n] || (viaMenu && PARENT[from] === n));
  if (!PARENT[n]) return;
  const H = $(n).querySelector('header');
  let b = H.querySelector('.bk');
  if (!b) {
    b = el('button', 'bk');
    b.setAttribute('aria-label', _t('Wróć do menu'));
    b.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15 4l-8 8 8 8"/></svg>';
    b.onclick = () => openSheet(PARENT[n]);
    H.prepend(b);
  }
  b.hidden = !viaMenu;
}
function openSheet(n, arg) {
  closePick();
  goBack(n, openN);
  openN = n;
  if (W) W.openWin = n;
  for (const s of SHEETS) show(s, s === n);
  show('veil', !!n);
  $('toast').classList.toggle('low', LOW.includes(n));
  if (!n) return;
  for (const k in KEY) delete KEY[k];
  stickOff();
  release();
  if (n === 'ust') lvText();
  if (n === 'shop') {
    cart = {};
    cat ||= _t('Narzędzia');
    shop();
  }
  if (n === 'sell') {
    sale = {};
    bill = '';
    sell();
  }
  const E = $(n);
  E.classList.add('fresh');
  setTimeout(() => E.classList.remove('fresh'), 450);
  /* okno otwiera się pod palcem, więc chwilę nie reaguje */ if (n === 'craft') craft();
  if (n === 'bags') bags();
  if (n === 'bud') budUi(arg);
  if (n === 'prz') przUi(arg);
  if (n === 'box') {
    $('bxL').scrollTop = 0;
    boxUi(1);
  }
  if (n === 'save') copies();
  if (n === 'save') $('svT').value = W.isGame && W.auth ? JSON.stringify(W.dump(false)) : '';
  if (n === 'klucz') keyUi('');
  if (n === 'ust') show('tkB', TEST.MOZNA);
  if (n === 'menu') show('exB', W.isGame && W.me.G.position.x > XB);
  if (n === 'exp') exped();
  if (n === 'flock') herd.open(arg || 'flock');
  if (n === 'isl') isles();
  if (n === 'crew') {
    $('nick').value = who.n;
    crewKey = '';
    crew();
  }
}
// okna zamyka tylko krzyżyk (albo Esc), dotknięcie tła nic nie robi
document.querySelectorAll('[data-close]').forEach((b) => (b.onclick = () => openSheet(null)));
$('menuB').onclick = () => openSheet('menu');
$('meU').onclick = () => openSheet('ust');
$('meJ').onclick = () => openSheet('jak');
$('meC').onclick = () => openSheet('crew');
$('bag').onclick = () => openSheet('bags');
$('team').onclick = () => openSheet('crew');
$('shut').onclick = () => show('card', false);
const pic = (i) => {
    const e = new Image();
    e.src = ICON[i] || '';
    e.alt = '';
    return e;
  },
  dot = (c) => {
    const e = el('div', 'sw');
    e.style.background = c;
    return e;
  },
  price = (t) => {
    const e = el('em');
    e.append(el('i', 'coin'), t);
    return e;
  };
function row(p, n, d, em, right) {
  const e = el('div', 'row'),
    m = el('div');
  m.append(el('strong', '', n));
  if (d) m.append(el('p', '', d));
  if (em) m.append(em);
  if (!p) e.classList.add('nop');
  e.append(...[p, m, right].filter(Boolean));
  return e;
}
function shop() {
  const sx = $('shC').scrollLeft,
    cats = [...new Set(Object.values(SHOP).map((q) => q.cat))];
  $('shC').replaceChildren(
    ...cats.map((c) => {
      const e = el('button', '', c);
      e.setAttribute('aria-pressed', c === cat);
      e.onclick = () => {
        cat = c;
        shop();
        $('shL').scrollTop = 0;
      };
      return e;
    }),
  );
  $('shC').scrollLeft = sx;
  const ids = Object.keys(SHOP).filter((q) => SHOP[q].cat === cat);
  icons(ids);
  $('shL').replaceChildren(
    ...ids.map((i) => {
      const d = SHOP[i],
        own = i[0] === 'T' && !TOOLS[i.slice(2)].many && W.v.tools[i.slice(2)],
        s = el('div', 'step'),
        m = el('button', '', '−'),
        n = el('span', '', '0'),
        p = el('button', '', '+');
      m.ariaLabel = _t('Mniej: ') + d.n;
      p.ariaLabel = _t('Więcej: ') + d.n;
      m.onclick = () => {
        cart[i] = Math.max(0, (cart[i] || 0) - 1);
        sum();
      };
      p.onclick = () => {
        cart[i] = (cart[i] || 0) + 1;
        sum();
      };
      s.append(m, n, p);
      const e = row(
        pic(i),
        d.n,
        d.d + (own ? _t(' Masz już jedną sztukę.') : ''),
        price(d.pack > 1 ? _t`${d.price} za ${d.pack} szt.` : String(d.price)),
        s,
      );
      e.up = (left, full) => {
        n.textContent = cart[i] || 0;
        m.disabled = !cart[i];
        p.disabled = left < d.price || (full && !(d.small && many().box));
      };
      return e;
    }),
  );
  sum();
}
const total = () => Object.entries(cart).reduce((a, [t, n]) => a + n * SHOP[t].price, 0),
  many = () => {
    let n = 0,
      box = 0;
    for (const [t, q] of Object.entries(cart)) if (q) SHOP[t].small ? (box = 1) : (n += q);
    return { n: n + box, box };
  };
function sum() {
  const { n } = many(),
    c = total(),
    max = W.spots().length,
    ok = W.auth ? W.canOrder : W.ship.st === 'away' || W.ship.st === 'out';
  $('shL')
    .querySelectorAll('.row')
    .forEach((e) => e.up(W.v.coins - c, n >= max));
  $('shS').textContent = !ok
    ? _t('Statek jest w drodze. Następny rejs zamówisz, gdy odpłynie.')
    : !max
      ? _t('Na nabrzeżu nie ma miejsca. Rozpakuj paczki.')
      : _t`Paczki: ${n} z ${max}. Masz ${W.v.coins} monet.`;
  $('shGo').disabled = !ok || !n;
  $('shGo').textContent = n ? _t('Zamów za ') + c : _t('Zamów');
}
$('shGo').onclick = () => {
  if (!many().n) return;
  W.send(
    'order',
    Object.entries(cart).filter((q) => q[1]),
  );
  openSheet(null);
};
// sprzedaż w dwóch krokach: najpierw zaznaczasz, potem przycisk z kwotą; po wszystkim zostaje rachunek
let sale = {},
  bill = '';
const KEEP = ['dung', 'hay', 'pd', 'pb', 'pk', 'pw'],
  saleSum = () => Object.entries(sale).reduce((a, [k, n]) => a + n * W.price(k), 0),
  sztuk = (l) => l.map(([k, n]) => `${goodName(k)} ${n}`).join(', ');
function sell() {
  const G = W.v.goods,
    g = Object.keys(G);
  for (const k in sale) if (!((sale[k] = Math.min(sale[k], G[k] || 0)) > 0)) delete sale[k];
  icons(g.map((k) => 'G:' + k));
  $('seL').replaceChildren(
    ...(bill ? [el('p', 'bill', bill)] : []),
    ...(g.length
      ? g.map((k) => {
          const c = el('div', 'pickn'),
            s = el('div', 'step'),
            m = el('button', '', '−'),
            n = el('span', '', '0'),
            p = el('button', '', '+'),
            all = el('button', 'all', _t('Całość'));
          m.ariaLabel = _t('Mniej: ') + goodName(k);
          p.ariaLabel = _t('Więcej: ') + goodName(k);
          const set = (v) => {
            sale[k] = clamp(v, 0, W.v.goods[k] || 0);
            if (!sale[k]) delete sale[k];
            bill = '';
            saleUi();
          };
          m.onclick = () => set((sale[k] || 0) - 1);
          p.onclick = () => set((sale[k] || 0) + 1);
          all.onclick = () => set(sale[k] === W.v.goods[k] ? 0 : 999);
          s.append(m, n, p);
          c.append(s, all);
          const e = row(
            pic('G:' + k),
            goodName(k),
            _t`masz ${G[k]}${W.v.gq && W.v.gq[k] !== undefined ? _t`, klasa ${qClass(W.v.gq[k]) + 1}` : ''}`,
            price(W.price(k) + _t(' za sztukę')),
            c,
          );
          e.up = () => {
            const v = sale[k] || 0;
            n.textContent = v;
            m.disabled = !v;
            p.disabled = v >= G[k];
            all.setAttribute('aria-pressed', v >= G[k]);
            e.classList.toggle('sel', v > 0);
          };
          return e;
        })
      : [el('p', '', _t('Nie masz nic na sprzedaż. Zbierz plon, jajka, mleko albo wełnę.'))]),
  );
  saleUi();
}
function saleUi() {
  const l = Object.entries(sale),
    v = saleSum();
  $('seL')
    .querySelectorAll('.row')
    .forEach((e) => e.up());
  const b = $('seL').querySelector('.bill');
  if (b && !bill) b.remove();
  $('seS').textContent = l.length ? _t('Sprzedajesz: ') + sztuk(l) : _t('Zaznacz, co chcesz sprzedać.');
  $('seGo').disabled = !v;
  $('seGo').textContent = v ? _t('Sprzedaj za ') + v : _t('Sprzedaj');
  const r = Object.keys(W.v.goods).filter((k) => !KEEP.includes(k));
  $('seA').hidden = !r.length;
  $('seA').textContent = r.every((k) => sale[k] >= W.v.goods[k]) ? _t('Odznacz wszystko') : _t('Zaznacz wszystko poza paszą i obornikiem');
}
$('seA').onclick = () => {
  const r = Object.keys(W.v.goods).filter((k) => !KEEP.includes(k)),
    off = r.every((k) => sale[k] >= W.v.goods[k]);
  sale = {};
  if (!off) for (const k of r) sale[k] = W.v.goods[k];
  bill = '';
  sell();
};
$('seGo').onclick = () => {
  const l = Object.entries(sale);
  if (!l.length) return;
  bill = _t`Sprzedane: ${sztuk(l)}. Dostajesz ${saleSum()} monet.`;
  if (!W.send('sells', l)) {
    bill = '';
    return;
  }
  sale = {};
  if (!W.auth)
    for (const [k, n] of l) {
      W.v.goods[k] -= n;
      if (W.v.goods[k] <= 0) delete W.v.goods[k];
    }
  sell();
  $('seL').scrollTop = 0;
};
function craft() {
  const pa = Object.entries(PASZE).filter((q) => q[1].a),
    l = Object.entries(TOOLS).filter((q) => q[1].craft);
  icons([
    'M:pallet',
    'M:ladder',
    ...Object.keys(PARTS)
      .filter((k) => PARTS[k].stn)
      .map((k) => 'C:' + k),
    ...Object.keys(PATHS).map((k) => 'C:' + k),
    ...l.map((q) => 'T:' + q[0]),
    ...pa.map((q) => 'F:' + q[0]),
  ]);
  $('crL').replaceChildren(
    el('h3', '', _t('Pasze')),
    ...pa.map(([k, f]) => {
      const b = el('button', 'one1', _t('Zrób 10'));
      b.disabled = f.a.some((q) => (W.v.goods[q] || 0) < 3);
      b.onclick = () => {
        W.send('mixf', k);
        setTimeout(craft, W.auth ? 0 : 350);
      };
      return row(
        pic('F:' + k),
        `${f.N}${W.v.goods[k] ? _t`, masz ${W.v.goods[k]}` : ''}`,
        f.d,
        el('em', '', f.a.map((q) => _t`${GOODS[q].n} ${W.v.goods[q] || 0} z 3`).join(', ')),
        b,
      );
    }),
    el('h3', '', _t('Palety')),
    (() => {
      const b = el('button', 'one1', _t`Zrób ${W.shopLv()}`);
      b.disabled = (W.v.mat.wood || 0) < 3;
      b.onclick = () => {
        W.send('mkpal');
        setTimeout(craft, W.auth ? 0 : 350);
      };
      return row(
        pic('M:pallet'),
        _t('Palety'),
        _t('Każda mieści 60 sztuk i pasuje na widły. Gotowe kładą się obok ciebie w stos.'),
        el('em', '', _t`drewno ${W.v.mat.wood || 0} z 3`),
        b,
      );
    })(),
    (() => {
      const b = el('button', 'one1', _t('Zrób'));
      b.disabled = (W.v.mat.wood || 0) < 6;
      b.onclick = () => {
        W.send('mklad');
        setTimeout(craft, W.auth ? 0 : 350);
      };
      return row(pic('M:ladder'), _t('Drabina'), MATS.ladder.d, el('em', '', _t`drewno ${W.v.mat.wood || 0} z 6`), b);
    })(),
    el('h3', '', _t('Przetwórstwo')),
    ...Object.entries(PARTS)
      .filter((q) => q[1].stn)
      .map(([k, p]) => {
        const b = el('button', 'one1', _t('Zrób'));
        b.disabled = Object.entries(p.craft).some(([m, n]) => (W.v.mat[m] || 0) < n);
        b.onclick = () => {
          W.send('mkst', k);
          setTimeout(craft, W.auth ? 0 : 350);
        };
        return row(
          pic('C:' + k),
          `${p.n}${W.v.inv[k] ? _t`, masz ${W.v.inv[k]}` : ''}`,
          p.d,
          el(
            'em',
            '',
            Object.entries(p.craft)
              .map(([m, n]) => _t`${MATS[m].n} ${W.v.mat[m] || 0} z ${n}`)
              .join(', '),
          ),
          b,
        );
      }),
    el('h3', '', _t('Ścieżki')),
    ...Object.entries(PATHS).map(([k, p]) => {
      const b = el('button', 'one1', _t`Zrób ${p.make}`);
      b.disabled = Object.entries(p.craft).some(([m, n]) => (W.v.mat[m] || 0) < n);
      b.onclick = () => {
        W.send('mkpath', k);
        setTimeout(craft, W.auth ? 0 : 350);
      };
      return row(
        pic('C:' + k),
        `${PARTS[k].n}${W.v.inv[k] ? _t`, masz ${W.v.inv[k]}` : ''}`,
        PARTS[k].d,
        el(
          'em',
          '',
          Object.entries(p.craft)
            .map(([m, n]) => _t`${MATS[m].n} ${W.v.mat[m] || 0} z ${n}`)
            .join(', '),
        ),
        b,
      );
    }),
    el('h3', '', _t('Narzędzia')),
    ...l.map(([k, t]) => {
      const b = el('button', 'one1', W.v.tools[k] ? _t('Masz') : _t('Zrób')),
        no = Object.entries(t.craft).some(([m, n]) => (W.v.mat[m] || 0) < n);
      b.disabled = no || !!W.v.tools[k];
      b.onclick = () => {
        W.send('craft', k);
        setTimeout(craft, W.auth ? 0 : 350);
      };
      const em = el(
        'em',
        '',
        Object.entries(t.craft)
          .map(([m, n]) => _t`${MATS[m].n} ${W.v.mat[m] || 0} z ${n}`)
          .join(', '),
      );
      return row(pic('T:' + k), t.n, t.d, em, b);
    }),
  );
}
/* ---------- torba, skrzynia i magazyn: te same kafelki z obrazkami ---------- */
const TITLE = {
    goods: _t('Zbiory'),
    seeds: _t('Nasiona'),
    mat: _t('Materiały'),
    inv: _t('Do postawienia'),
    tools: _t('Narzędzia'),
    plans: _t('Plany budynków'),
  },
  picOf = (t, k) =>
    t === 'goods'
      ? 'G:' + k
      : t === 'seeds'
        ? 'N:' + seedKey(k)[0]
        : t === 'mat'
          ? 'M:' + k
          : t === 'inv'
            ? 'C:' + k
            : t === 'plans'
              ? 'P:' + k
              : 'T:' + k,
  nameOf = (t, k) =>
    t === 'goods'
      ? goodName(k)
      : t === 'seeds'
        ? seedClass(k) < 0
          ? CROPS[k].n
          : plant(...seedKey(k)).name
        : t === 'mat'
          ? MATS[k].N
          : t === 'tools'
            ? TOOLS[k].n
            : SHOP[(t === 'inv' ? 'C:' : 'P:') + k].n,
  known = (t, k) => !!(t === 'goods' ? GOODS[k.replace('*', '')] : t === 'seeds' ? CROPS[seedKey(k)[0]] : SHOP[picOf(t, k)]);
function tiles(L, S, types, onTap, mark) {
  // kafelki jednego schowka; zwraca, ile rodzajów rzeczy pokazano
  let c = 0;
  for (const t of types) {
    const ks = (t === 'seeds' ? Object.keys(S[t] || {}).sort((a, b) => seedClass(b) - seedClass(a)) : Object.keys(S[t] || {})).filter(
      (k) => S[t][k] > 0 && known(t, k),
    );
    if (!ks.length) continue;
    icons(ks.map((k) => picOf(t, k)));
    const g = el('div', 'tiles');
    for (const k of ks) {
      const e = el(onTap ? 'button' : 'div', 'tile'),
        n = S[t][k],
        q = t === 'goods' && S.gq && S.gq[k] !== undefined ? qClass(S.gq[k]) : t === 'seeds' ? seedClass(k) : -1;
      e.append(pic(picOf(t, k)));
      if (n > 1 || t !== 'tools') e.append(el('b', '', String(n)));
      if (q >= 0) {
        const u = el('u', '', _t('kl. ') + (q + 1));
        u.style.background = TIERC[q];
        e.append(u);
      }
      e.append(el('span', '', nameOf(t, k)));
      if (onTap) {
        e.onclick = () => onTap(t, k, n);
        e.ariaLabel = `${mark ? _t('Wybierz') : _t('Przełóż')}: ${nameOf(t, k)}, ${n}`;
      }
      if (mark && mark(t, k)) {
        e.classList.add('sel');
        e.append(el('i', '', t === 'seeds' ? _t('wybrane') : _t('w ręce')));
      }
      g.append(e);
      c++;
    }
    L.append(el('h3', '', TITLE[t]), g);
  }
  return c;
}
const weight = () => {
  // ile niesiesz i czy cię to spowalnia
  const n = bulk(W.v),
    m = W.bagMax(),
    e = el('div', 'weigh' + (n > m ? ' hot' : '')),
    b = el('i');
  b.style.width = Math.min(100, (n / m) * 100) + '%';
  const w = el('div');
  w.append(b);
  e.append(
    el(
      'span',
      '',
      _t`Niesiesz ${n} z ${m}${m > 40 ? _t(' (z taczką albo przyczepką)') : ''}${n > m ? _t('. Za ciężko, idziesz wolniej.') : ''}`,
    ),
    w,
  );
  return e;
};
function bags() {
  const S = W.v,
    L = $('baL');
  L.replaceChildren(weight());
  {
    const b = el('button', 'one1 wide', _t`Stado: ${herd.all().length}`);
    b.onclick = () => openSheet('flock');
    L.append(b);
  }
  const box = nearBox();
  if (box) {
    const b = el('button', 'one1 wide', _t('Przełóż rzeczy: ') + box.n.toLowerCase());
    b.onclick = () => app.open('box', box.at);
    L.append(b);
  }
  if (W.me.G.position.x < XB) {
    const b = el('button', 'one1 wide', _t('Zapakuj do worka albo na paletę'));
    b.onclick = () => app.open('box', { pack: 1 });
    L.append(b);
  }
  const plain = { ...S, seeds: Object.fromEntries(Object.entries(S.seeds).filter(([k]) => seedClass(k) < 0)) };
  const mark = (t, k) => (t === 'goods' ? hand === k : W.seed === k),
    pick = (t, k) => {
      if (t === 'seeds') W.seed = k;
      else if (FOOD[k] || tempts(k)) equip(k);
      else return app.toast(_t('Żadne zwierzę tego nie je, więc nie da się tym wabić.'));
      const y = L.scrollTop;
      bags();
      L.scrollTop = y;
    };
  let c = 0;
  L.append(
    el(
      'p',
      'mut',
      _t(
        'Dotknij jedzenia albo przysmaku, żeby wziąć je do ręki, albo nasion, żeby nimi siać. Jedzenie z ręki zjesz małą ikoną przy przyciskach.',
      ),
    ),
  );
  c += tiles(L, plain, ['goods', 'seeds'], pick, mark);
  {
    const l = seedList().filter((k) => seedClass(k) >= 0);
    c += l.length;
    if (l.length) {
      L.append(
        el('h3', '', _t('Odmiany nasion')),
        ...l.map((k) => {
          const V = plant(...seedKey(k)),
            e = el('button', 'beast vari'),
            m = el('div'),
            t = el('strong', '', V.name),
            u = el('u', '', TIER[V.kl]);
          u.style.background = TIERC[V.kl];
          t.append(u);
          m.append(t, el('p', 'mut', V.text));
          e.append(dot(V.hex), m, el('em', '', String(S.seeds[k])));
          e.onclick = () => {
            W.seed = k;
            app.toast(_t('Wybrane nasiona: ') + V.name + '.');
            openSheet(null);
          };
          return e;
        }),
      );
    }
  }
  c += tiles(L, S, ['tools', 'mat', 'inv', 'plans']);
  if (!c) L.append(el('p', '', _t('Pusto. Zbierz marchew i rozpakuj skrzynię z nabrzeża.')));
}
let boxCell = null,
  boxKey = '',
  boxN = 'all'; // ile sztuk przekłada jedno dotknięcie
function nearBox() {
  // najbliższa skrzynia albo magazyn w zasięgu ręki
  if (!W.isGame || W.me.G.position.x > XB) return null;
  const m = W.me.G.position,
    X = Math.floor(m.x),
    Z = Math.floor(m.z);
  let b = null,
    bd = 9;
  for (let i = -3; i <= 3; i++)
    for (let j = -3; j <= 3; j++) {
      const q = W.boxAt(X + i, Z + j);
      if (!q) continue;
      const d = q.b && !i && !j ? 0 : Math.hypot(X + i + 0.5 - m.x, Z + j + 0.5 - m.z);
      if (d < bd && Math.hypot(q.x - m.x, q.z - m.z) < q.r) {
        bd = d;
        b = { ...q, at: [X + i, Z + j] };
      }
    }
  return b;
}
// hurtowy odbiór plonów z silosa
function shipBulk(b) {
  const e = el('section', 'half'),
    q = W.s.blk;
  e.append(el('h2', '', _t('Statek po plony')));
  if (q) {
    e.append(el('p', '', _t`Statek zabiera ${q.n} sztuk i zapłaci ${q.v} monet po załadunku.`));
    return e;
  }
  const all = W.bulkOffer(b),
    g = el('div', 'opts');
  e.append(
    el(
      'p',
      'mut',
      all.n < MINB
        ? _t`Zgromadź co najmniej ${MINB} sztuk, a statek przypłynie i zapłaci o 20% więcej niż Skup.`
        : _t('Statek przypłynie i zapłaci o 20% więcej niż Skup.'),
    ),
  );
  for (const k of ['*', ...(all.l.length > 1 ? all.l.map((x) => x[0]) : [])]) {
    const o = k === '*' ? all : W.bulkOffer(b, k);
    if (o.n < MINB) continue;
    const c = el('button', '', k === '*' ? _t('Zabierz wszystko') : goodName(k));
    c.append(el('small', '', _t`${o.n} sztuk za ${o.v} monet`));
    c.onclick = () => {
      if (W.send('bulk', b.i, k)) openSheet(null);
    };
    g.append(c);
  }
  if (g.children.length) e.append(g);
  return e;
}
// zdejmuje jedną paletę ze stosu i od razu otwiera jej okno
function onePallet(i) {
  const had = new Set(W.s.bags.map((b) => b.i));
  W.send('pallet', i);
  let n = 0;
  const t = setInterval(() => {
    const b = W.s.bags.find((q) => !had.has(q.i) && q.ty === 'pal' && !q.on && !q.l.length);
    if (b && openN === 'box') app.open('box', { l: b.i });
    if (b || ++n > 25 || openN !== 'box') clearInterval(t);
  }, 80);
}
function boxUi(force) {
  const ref = boxCell && !Array.isArray(boxCell) ? boxCell : null,
    B = ref
      ? ref.pack
        ? { pack: 1, n: _t('Zapakuj do worka'), T: {}, cap: 0 }
        : ref.l
          ? W.palBox(ref.l)
          : W.cartBox(ref.v)
      : boxCell && W.boxAt(...boxCell),
    T = B && (B.T || B.p.st || {});
  if (!B) return openSheet(null);
  const key = JSON.stringify([T, W.s.blk, boxN, KINDS4.map((t) => W.v[t])]);
  if (key === boxKey && !force) return;
  boxKey = key;
  $('bxH').textContent = B.n;
  const L = $('bxL'),
    at = L.scrollTop,
    move = (l, back) => {
      if (!l.length) return;
      if (B.pack) W.send('sack', l[0][0], l[0][1], Math.min(l[0][2], l[0][0] === 'seeds' ? 200 : 20));
      else if (B.pal) W.send('palmv', ref.l, l, back ? 1 : 0);
      else if (B.cart) W.send('cartmv', ref.v, l, back ? 1 : 0);
      else W.send('stow', ...boxCell, l, back ? 1 : 0);
    },
    tap = (back) => (t, k, n) => move([[t, k, boxN === 'all' ? n : Math.min(n, boxN)]], back),
    seg = el('div', 'opts three'),
    fast = el('div', 'opts'),
    btn2 = (t, d, l, back) => {
      const e = el('button', '', t);
      e.append(el('small', '', d));
      e.disabled = !l.length;
      e.onclick = () => move(l, back);
      fast.append(e);
    };
  for (const [v, t] of [
    [1, _t('Po 1')],
    [10, _t('Po 10')],
    ['all', _t('Całość')],
  ]) {
    const e = el('button', '', t);
    e.setAttribute('aria-pressed', boxN === v);
    e.onclick = () => {
      boxN = v;
      boxUi();
    };
    seg.append(e);
  }
  const fit = (l) => (B.only ? l.filter((e) => e[0] === 'goods' && B.only(e[1])) : l);
  if (!B.silo && !B.pack) btn2(_t('Dołóż do swoich'), _t('to, co już tu leży'), fit(W.matching(T)));
  if (!B.pack) btn2(B.silo ? _t('Wsyp plony') : _t('Odłóż zapasy'), _t('zostaw podręczne'), fit(W.surplus()));
  if (!B.pack && Object.keys(W.needs()).length) btn2(_t('Weź na budowę'), _t('brakujące materiały'), W.forSite(T), 1);
  if (!B.pack) btn2(_t('Weź wszystko'), _t('ile udźwigniesz'), W.all(T), 1);
  if (B.pack) {
    const n = W.palHere() || W.palHere(1),
      e = el('button', '', _t('Na paletę'));
    e.append(el('small', '', !n ? _t('połóż jedną obok') : n.e > 1 ? _t('weź jedną ze stosu') : _t('leży obok ciebie')));
    e.disabled = !n;
    e.onclick = () => (n.e > 1 ? onePallet(n.i) : app.open('box', { l: n.i }));
    fast.append(e);
  }
  const cap = el(
      'p',
      'mut',
      B.pack
        ? _t('Dotknij rzeczy: do 20 sztuk wyląduje w worku przed tobą.')
        : _t`Zajęte ${bulk(T)} z ${B.cap}. Dotknij rzeczy, żeby ją przełożyć.`,
    ),
    up = el('section', 'half'),
    dn = el('section', 'half');
  up.append(el('h2', '', _t('W środku')));
  if (!tiles(up, T, KINDS4, tap(1))) up.append(el('p', 'mut', _t('Pusto.')));
  dn.append(el('h2', '', _t('W torbie')), weight());
  const mine = B.only ? { goods: Object.fromEntries(Object.entries(W.v.goods).filter(([k]) => B.only(k))), gq: W.v.gq } : W.v;
  if (!tiles(dn, mine, KINDS4, tap(0))) dn.append(el('p', 'mut', _t('Pusto. Narzędzia zawsze zostają przy tobie.')));
  L.replaceChildren(...(B.silo ? [shipBulk(B.b)] : []), fast, seg, cap, ...(B.pack ? [] : [up]), dn);
  L.scrollTop = at;
}

/* ---------- zwierzęta: lista z filtrami i okno badania ---------- */
const budUi = budynek({ $, el, row, pic, icons: (l) => icons(l), world: () => W, close: () => openSheet(null) }),
  przUi = przetwor({ $, el, row, pic, icons: (l) => icons(l), world: () => W, close: () => openSheet(null) });
const herd = stado({
  $,
  el,
  face,
  price: (t) => price(t),
  world: () => W,
  isOpen: () => openN === 'flock',
  mark(a) {
    openSheet(null);
    W.track(a.i);
    app.toast(_t`${aniName(a)}: strzałka pokazuje drogę. Z bliska przycisk działa na to zwierzę, nawet w tłoku.`);
  },
  pick: (a, from) => insp.open(a, from === 'lab' && a.xm & 1 ? 'geny' : undefined, from),
});
const insp = zwierze({ $, el, face, shoot, openSheet, world: () => W, isOpen: () => openN === 'insp', back: (m) => openSheet('flock', m) });
$('more').onclick = () => cardA && insp.open(cardA, 'cialo');
$('tip').onclick = () => {
  const a = tipA && W.ani(tipA);
  if (a) insp.open(a);
};
/* ---------- wyprawy: łódź w porcie ---------- */
function toBoat(...cmd) {
  // wypływa, a gdy nic się nie stało, mówi dlaczego
  openSheet(null);
  const w = W;
  $('toast').textContent = '';
  W.send(...cmd);
  setTimeout(() => {
    if (W === w && !document.hidden && !(W.me.G.position.x > XB) && !W.tpq && !$('toast').textContent)
      app.toast(_t('Gospodarz nie odpowiada. Sprawdź, czy ma grę na ekranie, i spróbuj jeszcze raz.'));
  }, 5000);
}
function exped() {
  const S = W.docks.get(W.myId)?.s || W.v,
    L = $('exL'),
    T = S.tools,
    ex = W.s.ex,
    gear = ['lasso', 'net', 'trap', 'cage', 'rope'];
  icons(gear.map((k) => 'T:' + k));
  L.replaceChildren();
  const at = W.me.G.position,
    mine = W.crew({ id: W.myId, x: at.x, z: at.z });
  $('exp').classList.toggle('short', at.x > XB);
  if (at.x > XB) {
    // jesteś na wyprawie: powrót z każdego miejsca
    const far = W.farFromBoat(at),
      lost = far ? mine.filter((a) => a.fr) : [],
      go = mine.filter((a) => !lost.includes(a)),
      b = el('button', 'go wide', _t('Wróć do portu')),
      names = (l) => l.map((a) => aniLow(a)).join(', ');
    b.onclick = () => {
      openSheet(null);
      W.tg = null;
      W.send('exback');
    };
    L.append(
      el('p', '', go.length ? _t`Wracają z tobą: ${names(go)}.` : lost.length ? '' : _t('Nie prowadzisz teraz żadnych zwierząt.')),
      ...(lost.length
        ? [
            el(
              'p',
              'bill bad',
              _t`Zostaną na brzegu, bo jesteś daleko od łodzi: ${names(lost)}. Doprowadź je do łodzi albo włóż do klatek.`,
            ),
          ]
        : []),
      b,
    );
    return;
  }
  if (ex) {
    const b = el('button', 'one1', _t('Dołącz'));
    b.onclick = () => toBoat('exjoin');
    const e = row(
      null,
      THEMES[ex.th].n,
      _t('Wyprawa trwa. Dołączasz za darmo, z liną, wierzchowcem i zwierzętami, które prowadzisz.'),
      '',
      b,
    );
    L.append(e);
  } else {
    L.append(el('h3', '', _t('Dokąd dziś płynie łódź')));
    for (const { i, T: t, L: l } of offers(W.s.tm)) {
      const no = S.coins < l.cost,
        b = el('button', 'one1' + (no ? _t(' brak') : ''), no ? _t`Brakuje ${l.cost - S.coins}` : _t('Płyń'));
      b.onclick = () => (no ? app.toast(_t`Masz ${S.coins} monet, a ta łódź kosztuje ${l.cost}.`) : toBoat('exgo', i));
      L.append(
        row(
          null,
          t.n,
          _t`Trudność: ${l.n}. ${l.isl} parceli i ${l.time / 60} minut, ${t.d}. Rzadkie sztuki: ${l.rare}.`,
          price(String(l.cost)),
          b,
        ),
      );
    }
  }
  L.append(el('h3', '', _t('Zabierasz')));
  const g = el('div', 'grid');
  for (const k of gear) {
    const d = el('div');
    d.append(pic('T:' + k), TOOLS[k].n, el('b', '', String(T[k] || 0)));
    g.append(d);
  }
  L.append(g);
  L.append(
    el(
      'p',
      '',
      (mine.length
        ? _t('Popłyną z tobą: ') + mine.map((a) => aniLow(a)).join(', ') + '. '
        : _t('Wsiądź na konia albo przyprowadź zwierzę juczne na linie, a popłynie z tobą. ')) +
        _t('Sprzęt zamówisz przy tablicy, w dziale Wyprawy. Przysmaki z magazynu też się przydadzą.'),
    ),
  );
}
$('flB').onclick = () => openSheet('flock');
/* ---------- klucz testowy: tylko w wydaniach testowych ---------- */
const keyUi = (t) => {
  const on = TEST.dziala();
  $('tkS').textContent =
    t || (on ? _t('Klucz działa w tej wersji. Masz nieskończone monety na swoich wyspach.') : _t`Klucz pasuje tylko do wersji ${VER}.`);
  $('tkI').hidden = on;
  $('tkG').textContent = on ? _t('Wyłącz klucz') : _t('Włącz');
  show('tkF', on);
  $('tkF').textContent = _t('Buduj od razu: ') + (TEST.odRazu() ? _t('tak') : _t('nie'));
};
$('tkF').onclick = () => {
  TEST.przelacz();
  keyUi(TEST.odRazu() ? _t('Budynki, rozbudowa, naprawy i ścieżki są gotowe od razu, bez materiałów. Plan nadal jest potrzebny.') : '');
};
$('tkB').onclick = () => openSheet('klucz');
$('tkG').onclick = async () => {
  if (TEST.dziala()) {
    TEST.wylacz();
    keyUi(_t('Wyłączone. Wrócił prawdziwy stan konta.'));
    return;
  }
  const ok = await TEST.odblokuj($('tkI').value);
  $('tkI').value = '';
  keyUi(ok ? '' : _t('Ten klucz nie pasuje do tej wersji gry.'));
};
TEST.wznow();
$('xt').onclick = () => openSheet('exp');
$('exB').onclick = () => {
  openSheet('exp');
};
$('sv').onclick = () => openSheet('save');
$('myI').onclick = () => openSheet('isl');
/* ---------- moje wyspy: do pięciu osobnych gospodarstw ---------- */
let delI = 0;
const ile = (n, a, b, c) => n + ' ' + (n === 1 ? a : n % 10 > 1 && n % 10 < 5 && (n % 100 < 12 || n % 100 > 14) ? b : c);
function sail(i, neu) {
  if (net.mode || net.trying || net.auto) {
    app.toast(net.mode === 'h' ? _t('Najpierw zamknij pokój.') : _t('Najpierw wróć na swoją wyspę.'));
    return;
  }
  if (W.isGame) {
    W.save();
    W.nosave = 1;
  }
  slot.set(i);
  load('gra', {});
  W.save();
  openSheet(null);
  app.toast(neu ? _t('Nowa wyspa gotowa. Zaczynasz od zera.') : _t`Grasz na wyspie: ${slot.name()}.`);
}
function isles() {
  if (W.isGame && W.auth) W.save();
  const l = slot.list(),
    L = $('isL');
  L.replaceChildren(
    ...l.map((s) => {
      const cur = s.i === slot.cur,
        e = el('div', 'isle' + (cur ? ' sel' : '')),
        n = el('input'),
        t = el(
          'p',
          '',
          _t`${s.coins.toLocaleString(LOC)} monet, ${ile(s.lands, _t('kawałek lądu'), _t('kawałki lądu'), _t('kawałków lądu'))}, ${ile(s.ani, _t('zwierzę'), _t('zwierzęta'), _t('zwierząt'))}`,
        ),
        b = el('div', 'two'),
        g = el('button', '', cur ? _t('Tu grasz') : _t('Graj')),
        d = el('button', '', delI === s.i ? _t('Na pewno usunąć?') : _t('Usuń'));
      n.value = s.name;
      n.maxLength = 20;
      n.ariaLabel = _t('Nazwa wyspy');
      n.oninput = () => slot.rename(s.i, n.value.trim() || _t('Wyspa ') + s.i);
      g.disabled = cur;
      g.onclick = () => sail(s.i);
      d.onclick = () => {
        if (delI !== s.i) {
          delI = s.i;
          isles();
          return;
        }
        slot.del(s.i);
        delI = 0;
        isles();
      };
      b.append(g);
      if (!cur) b.append(d);
      e.append(n, t, b);
      return e;
    }),
  );
  const f = slot.free();
  $('isN').disabled = !f || l.length >= MAXSLOT;
  $('isN').textContent = l.length >= MAXSLOT ? _t('Masz już pięć wysp') : _t`Załóż nową wyspę (${l.length} z ${MAXSLOT})`;
}
$('isN').onclick = () => {
  const f = slot.free();
  if (f) sail(f, 1);
};
$('svC').onclick = async () => {
  const t = $('svT');
  try {
    await navigator.clipboard.writeText(t.value);
    app.toast(_t('Zapis skopiowany. Wklej go na drugim urządzeniu.'));
  } catch (e) {
    t.focus();
    t.select();
    app.toast(_t('Zaznaczyłem zapis. Skopiuj go ręcznie.'));
  }
};
$('svJ').onclick = async () => {
  try {
    await navigator.clipboard.writeText(`Farmalot ${VER}\n` + SCH.journal().join('\n'));
    app.toast(_t('Dziennik skopiowany.'));
  } catch (e) {
    getSelection().selectAllChildren($('svD'));
    app.toast(_t('Zaznaczyłem dziennik. Skopiuj go ręcznie.'));
  }
};
$('svL').onclick = () => {
  let s = null;
  try {
    s = JSON.parse($('svT').value);
  } catch (e) {
    /* zły tekst */
  }
  if (!s || s.v !== 3 || !Array.isArray(s.cells) || !Array.isArray(s.ani)) {
    app.toast(_t('To nie wygląda na zapis z tej gry.'));
    return;
  }
  if (net.mode === 'g' || net.crew().length) {
    app.toast(_t('Zapis wczytasz, gdy grasz sam.'));
    return;
  }
  restore(s, _t('przed wczytaniem zapisu'));
};
function restore(s, why) {
  W.save();
  SCH.backup(slotKey(), JSON.stringify(W.dump(false)), why);
  W.nosave = 1;
  SCH.forget(slotKey());
  SCH.note(why);
  load('gra', { s, reset: 1 });
  W.save();
  openSheet(null);
  app.toast(_t('Gospodarstwo wczytane.'));
}
// lista kopii tej wyspy: gra robi je sama, a przywrócenie też zostawia kopię tego, co było
async function copies() {
  const l = (await SCH.copies(slotKey())).sort((a, b) => (b.hand || 0) - (a.hand || 0)), // ręczne na górze
    L = $('svK');
  $('svD').textContent = SCH.journal().slice(-12).reverse().join('\n') || _t('Jeszcze pusty.');
  L.replaceChildren(
    ...l.map((c) => {
      const e = el('div', 'isle'),
        b = el('div', 'two'),
        g = el('button', '', _t('Wczytaj')),
        n = {};
      for (const t of c.bld) n[t] = (n[t] || 0) + 1;
      const h = Object.entries(n)
        .map(([t, q]) => (BUILDS[t] ? BUILDS[t].n.toLowerCase() : t) + (q > 1 ? ' ×' + q : ''))
        .join(', ');
      let ok = 0;
      g.onclick = () => {
        if (!ok++) {
          g.textContent = _t('Na pewno?');
          return;
        }
        if (net.mode === 'g' || net.crew().length) return app.toast(_t('Kopię wczytasz, gdy grasz sam.'));
        restore(JSON.parse(c.t), _t('przed wczytaniem kopii'));
      };
      b.append(g);
      e.append(
        el(
          'strong',
          '',
          new Date(c.at).toLocaleString(LOC, { day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit' }) + ', ' + c.why,
        ),
        el(
          'p',
          '',
          _t`${c.coins.toLocaleString(LOC)} monet, ${ile(c.ani, _t('zwierzę'), _t('zwierzęta'), _t('zwierząt'))}, budynki: ${h || _t('brak')}`,
        ),
        b,
      );
      return e;
    }),
    ...(l.length ? [] : [el('p', 'mut', _t('Pierwsza kopia powstanie za chwilę, potem gra robi ją najwyżej co 10 minut.'))]),
  );
}

/* ---------- wspólna gra ---------- */
$('nick').oninput = () => {
  who.n = $('nick').value.slice(0, 14);
  keepMe();
};
$('cols').replaceChildren(
  ...COLORS.map((c, i) => {
    const b = el('button');
    b.style.background = c;
    b.ariaLabel = _t('Kolor ') + (i + 1);
    b.onclick = () => {
      who.c = i;
      keepMe();
      if (W.isGame) W.setColor(i);
      crewKey = '';
      crew();
    };
    return b;
  }),
);
function crew() {
  const open = net.open(),
    cr = net.crew(),
    k = [
      net.auto,
      !!net.keep,
      !!net.lk,
      JSON.stringify(mine.o),
      znane.l.map((r) => r.n + r.a).join(),
      net.msg,
      net.state,
      net.mode,
      app.joining,
      who.c,
      open.map((p) => p.peer + net.label(p)),
      cr.map((p) => p.peer + net.label(p) + (W.isGame ? !!W.ro[p.peer] + '' + W.docks.has(p.peer) : '')),
      slot.cur,
      OWN && net.room && net.room.connected(),
    ].join();
  if (k === crewKey) return;
  crewKey = k;
  [...$('cols').children].forEach((b, i) => b.setAttribute('aria-pressed', i === who.c));
  show('p2p', net.state === 'rooms' && !net.mode);
  show('roB', !OWN && !net.mode && !pH && net.state !== 'off');
  if (net.state === 'rooms' && $('roB').parentNode !== $('p2p')) $('p2p').firstElementChild.after($('roB'));
  roleUi();
  show('inR', !!(net.mode && net.room && net.room.p2p));
  if (net.mode && net.info) {
    const on = net.mode === 'h' ? mine.here() && app.sameRoom(mine.o.n, net.info.n) : !!(znane.get(net.info.n) || {}).a;
    $('inK').textContent =
      (net.mode === 'h' ? _t('Otwieraj ten pokój sam przy starcie gry: ') : _t('Dołączaj tu sam, gdy gospodarz gra: ')) +
      (on ? _t('tak') : _t('nie'));
    $('inK').setAttribute('aria-pressed', on);
  }
  show('ceGo', !OWN && (net.state !== 'rooms' || !!net.mode));
  if (net.state === 'rooms' && !net.mode) {
    $('rGo').textContent = (net.trying && !net.lk) || net.auto ? _t('Przerwij') : pH ? _t('Otwórz pokój') : _t('Dołącz');
    roomList();
  }
  if (net.info && net.mode)
    $('inT').textContent =
      _t`Pokój: ${net.info.n}${net.mode === 'h' ? (net.info.pass ? _t(', hasło: ') + net.info.pass : _t(', bez hasła')) + _t`, miejsc: ${net.info.max}` : ''}`;
  const line = (p, t, b) => {
    const e = el('div', 'peer'),
      u = el('u');
    u.style.background = COLORS[clamp(p.presence.c | 0, 0, 5)];
    e.append(u, el('span', '', t));
    if (b) e.append(b);
    return e;
  };
  const L = $('ceL');
  L.replaceChildren();
  const go = $('ceGo');
  go.disabled = !net.mode && (net.state !== 'ok' || app.joining);
  if (OWN) {
    const a = net.room ? net.room.addr() : [];
    $('ceS').textContent =
      !net.room || !net.room.connected()
        ? _t('Łączę z serwerem…')
        : cr.length
          ? _t('Razem z tobą są na wyspie:')
          : _t('Na razie nikogo więcej tu nie ma.');
    $('ceT').textContent = a.length ? _t('Znajomi w tej samej sieci wpisują w przeglądarce: ') + a.join(_t(' albo ')) : '';
    for (const p of cr) L.append(line(p, net.label(p)));
    return;
  }
  if (net.state === 'rooms') {
    $('ceT').textContent = _t(
      'Gra łączy przeglądarki bezpośrednio, więc gracze w pokoju widzą nawzajem swoje adresy IP. Pokój działa, dopóki gospodarz ma grę na wierzchu.',
    );
    if (!net.mode) {
      $('ceS').textContent = net.msg || '';
      return;
    }
  }
  if (net.state === 'wait') $('ceS').textContent = _t('Łączę z pokojem…');
  else if (net.state === 'off')
    $('ceS').textContent = _t(
      'Tu nie ma połączenia z innymi graczami. Otwórz grę w Claude, zalogowany na swoje konto, albo z własnego serwera.',
    );
  else if (app.joining) $('ceS').textContent = _t('Łączę z wyspą znajomego…');
  else if (net.mode) {
    $('ceS').textContent =
      net.mode === 'h'
        ? cr.length
          ? _t('Grają u ciebie:')
          : _t('Twoja wyspa jest otwarta. Czekam, aż ktoś dołączy.')
        : _t('Grasz u znajomego. Są tu:');
    for (const p of cr) {
      const h = p.peer === net.host,
        pr = W.isGame && !!W.ro[p.peer],
        d = W.isGame && W.docks.has(p.peer);
      let b = null;
      if (net.mode === 'h' && W.isGame) {
        b = el('button', 'one1', pr ? _t('Cofnij partnera') : _t('Zrób partnerem'));
        b.onclick = () => {
          W.grant(p.peer, String(p.presence.u || ''), !pr);
          crewKey = '';
        };
      }
      L.append(
        line(
          p,
          net.label(p) + (h ? _t(', gospodarz') : (d ? _t(', z własną wyspą') : '') + (pr ? _t(', partner') : d ? '' : _t(', pomocnik'))),
          b,
        ),
      );
    }
  } else {
    $('ceS').textContent = open.length
      ? _t('Otwarte wyspy:')
      : _t('Nikt nie ma teraz otwartej wyspy. Otwórz swoją, a znajomi zobaczą ją tutaj.');
    for (const p of open) {
      const b = el('button', 'one1', _t('Dołącz'));
      b.onclick = () => {
        app.joining = true;
        net.join(p.peer);
        crewKey = '';
        crew();
      };
      L.append(line(p, net.label(p), b));
    }
  }
  go.textContent =
    net.mode === 'h'
      ? net.room.p2p
        ? _t('Zamknij pokój')
        : _t('Zamknij wyspę dla innych')
      : net.mode === 'g'
        ? _t('Wróć na swoją wyspę')
        : _t('Otwórz swoją wyspę');
}
const ROLE = {
  r: _t('Pomagasz w pracach gospodarza. Nie wydajesz jego monet i nie budujesz.'),
  p: _t('Masz te same prawa co gospodarz, gdy się zgodzi. Do tego czasu jesteś pomocnikiem.'),
  d: '',
};
function roleUi() {
  for (const k of ['r', 'p', 'd']) $('ro_' + k).setAttribute('aria-pressed', net.role === k);
  $('roT').textContent =
    net.role === 'd'
      ? _t`Twoja „${slot.name()}” przypłynie do brzegu gospodarza. Masz na niej swoje monety i magazyn, a gdy wyjdziesz, odpłynie z tobą. Dokupione kawałki lądu zostają u ciebie.`
      : ROLE[net.role];
}
for (const k of ['r', 'p', 'd'])
  $('ro_' + k).onclick = () => {
    net.role = k;
    try {
      localStorage.setItem('farmalot-rola', k);
    } catch (e) {
      /* nic */
    }
    roleUi();
  };
try {
  const k = localStorage.getItem('farmalot-rola');
  if (ROLE[k] !== undefined) net.role = k;
} catch (e) {
  /* nic */
}
let pH = false,
  pAuto = mine.here(),
  rMax = 4,
  listed = false,
  lob = null,
  rooms = [];
function invite() {
  const h = location.hash.slice(1);
  if (!h.startsWith('pokoj=')) return '';
  try {
    return decodeURIComponent(h.slice(6)).slice(0, 24);
  } catch (e) {
    return '';
  }
}
const p2pUi = () => {
  $('pJ').setAttribute('aria-pressed', !pH);
  $('pH').setAttribute('aria-pressed', pH);
  show('pX', pH);
  $('rPl').textContent = pH ? _t('Hasło (podasz je znajomym)') : _t('Hasło, jeśli pokój je ma');
  $('rM').textContent = rMax;
  $('rA').textContent = _t('Otwieraj sam przy starcie gry: ') + (pAuto ? _t('tak') : _t('nie'));
  $('rA').setAttribute('aria-pressed', pAuto);
  $('rL').textContent = _t('Pokaż na liście pokoi: ') + (listed ? _t('tak') : _t('nie'));
  $('rGo').textContent = pH ? _t('Otwórz pokój') : _t('Dołącz');
  crewKey = '';
};
$('pJ').onclick = () => {
  pH = false;
  p2pUi();
};
$('rA').onclick = () => {
  pAuto = !pAuto;
  if (!pAuto && mine.here()) mine.set(null);
  p2pUi();
};
$('pH').onclick = () => {
  pH = true;
  const o = mine.here() && mine.o;
  if (o && !$('rN').value.trim()) {
    $('rN').value = o.n;
    $('rP').value = o.p || '';
    rMax = o.max || 4;
    listed = !!o.l;
  }
  p2pUi();
};
$('rMm').onclick = () => {
  rMax = Math.max(2, rMax - 1);
  p2pUi();
};
$('rMp').onclick = () => {
  rMax = Math.min((window.FARMALOT || {}).maksGraczy || 8, rMax + 1);
  p2pUi();
};
$('rL').onclick = () => {
  listed = !listed;
  p2pUi();
};
$('rGo').onclick = async () => {
  await net.calm();
  const n = $('rN').value.trim(),
    p = $('rP').value;
  if (!pH && W.isGame && W.auth) W.save();
  if (net.trying || net.auto) {
    net.forget();
    return net.quit('');
  }
  if (slug(n).length < 3) return app.toast(_t('Nazwa pokoju musi mieć co najmniej trzy litery.'));
  if (!who.n) {
    app.toast(_t('Najpierw wpisz swoje imię w grze.'));
    $('nick').focus();
    return;
  }
  if (pH) {
    if (id !== 'gra') load('gra');
    net.noHost = 0;
    if (pAuto) mine.set({ n, p, max: rMax, l: listed ? 1 : 0, s: slot.cur });
    else if (mine.here()) mine.set(null);
    net.openRoom(n, p, rMax, listed);
  } else net.joinRoom(n, p);
};
$('inK').onclick = () => {
  const i = net.info;
  if (!i) return;
  if (net.mode === 'h') {
    const on = !(mine.here() && app.sameRoom(mine.o.n, i.n));
    net.autoHost(on);
    pAuto = on;
    app.toast(on ? _t('Pokój otworzy się sam za każdym razem, gdy włączysz grę na tej wyspie.') : _t('Pokój będziesz otwierać ręcznie.'));
  } else {
    const on = !(znane.get(i.n) || {}).a;
    znane.auto(i.n, on);
    app.toast(on ? _t('Gdy gospodarz będzie grał, gra dołączy sama.') : _t('Do tego pokoju będziesz dołączać ręcznie.'));
  }
  crewKey = '';
  crew();
};
$('inC').onclick = async () => {
  const i = net.info || {},
    t = location.href.split('#')[0] + '#pokoj=' + encodeURIComponent(i.n || '');
  try {
    await navigator.clipboard.writeText(t);
    app.toast(i.pass ? _t('Link skopiowany. Hasło wyślij osobno.') : _t('Link skopiowany.'));
  } catch (e) {
    app.toast(t);
  }
};
// pokoje, w których już grałem: dołączenie jednym dotknięciem i samodołączanie
function knownList(L) {
  if (!znane.l.length) return;
  L.append(el('p', '', _t('Grałeś już tutaj:')));
  for (const r of znane.l) {
    const e = el('div', 'peer room'),
      t = el('span', '', r.n),
      j = el('button', 'one1', _t('Dołącz')),
      a = el('button', 'one1 aj', _t('Dołączaj sam: ') + (r.a ? _t('tak') : _t('nie'))),
      x = el('button', 'one1 aj', _t('Zapomnij'));
    if (r.who) t.append(el('small', '', _t('gospodarz: ') + r.who));
    a.setAttribute('aria-pressed', !!r.a);
    j.onclick = async () => {
      if ((net.trying && !net.lk) || net.auto) return;
      $('rN').value = r.n;
      $('rP').value = r.p || '';
      net.role = r.r || net.role;
      $('rGo').click();
    };
    a.onclick = () => {
      znane.auto(r.n, !r.a);
      if (r.a && net.skip) net.skip.delete(slug(r.n));
      crewKey = '';
      if (r.a) net.autoStart();
    };
    x.onclick = () => {
      znane.drop(r.n);
      crewKey = '';
    };
    e.append(t, j, a, x);
    L.append(e);
  }
}
function roomList() {
  const L = $('pL');
  L.replaceChildren();
  $('pK').replaceChildren();
  if (pH) return;
  knownList($('pK'));
  if (!lob) {
    const b = el('button', 'one1 wide', _t('Pokaż listę otwartych pokoi'));
    b.onclick = async () => {
      b.disabled = true;
      b.textContent = _t('Szukam pokoi…');
      lob = await lobby((l) => {
        rooms = l;
        crewKey = '';
      }).catch(() => null);
      crewKey = '';
    };
    L.append(b);
    return;
  }
  L.append(el('p', '', rooms.length ? _t('Otwarte pokoje:') : _t('Szukam. Na razie nikt nie ogłosił pokoju.')));
  for (const r of rooms) {
    const e = el('div', 'peer'),
      b = el('button', 'one1', _t('Wybierz')),
      u = el('u');
    u.style.background = r.lock ? '#b8244f' : '#5aa548';
    b.onclick = () => {
      $('rN').value = r.n;
      if (r.lock) $('rP').focus();
      else $('rGo').click();
    };
    e.append(u, el('span', '', _t`${r.n}, ${r.now} z ${r.max}${r.lock ? _t(', na hasło') : ''}`), b);
    L.append(e);
  }
}

$('ceGo').onclick = () => {
  if (net.mode) net.forget();
  if (net.mode === 'h') net.noHost = 1;
  else if (net.mode === 'g' && net.info) net.skipRoom(net.info.n);
  if (net.mode) net.leave(net.mode === 'h' ? _t('Wyspa zamknięta dla innych.') : _t('Wracasz na swoją wyspę.'));
  else {
    if (id !== 'gra') load('gra');
    net.start(W);
  }
  crewKey = '';
  crew();
};

const turn = (s) => {
  goal.yaw = Math.round((goal.yaw - Math.PI / 4) / (Math.PI / 2)) * (Math.PI / 2) + Math.PI / 4 + (s * Math.PI) / 2;
};
$('turn').onclick = () => turn(-1);
// język wykrywa się sam z ustawień przeglądarki; przycisk przełącza polski i angielski i wczytuje grę od nowa z tego samego zapisu
$('lng').textContent = EN ? 'English → zmień na polski' : 'Polski → switch to English';
$('lng').onclick = () => {
  if (net.mode) return app.toast(_t('Najpierw wyjdź z pokoju.'));
  if (W.isGame && W.auth) W.save();
  setLang(EN ? 'pl' : 'en');
};
$('hour').onclick = nextHour;
$('gfx').onclick = () => {
  cfg.hq = !cfg.hq;
  $('gfx').textContent = _t('Grafika: ') + (cfg.hq ? _t('ulepszona') : _t('prosta'));
  load(id, { keep: 1 });
  if (cfg.hq) {
    lv = TOUCH ? 1 : 0;
    rest = 2;
    try {
      localStorage.removeItem(LVKEY);
    } catch (e) {
      /* nic */
    }
  }
  setDpr();
};
$('fps').onclick = () => {
  meter = !meter;
  $('fps').textContent = _t('Licznik klatek: ') + (meter ? _t('włączony') : _t('wyłączony'));
  if (!meter) $('mtr').textContent = '';
};
// ostrość i efekty: gra sama schodzi niżej, gdy telefon nie wyrabia, ale wyżej wraca tylko na życzenie
const LVN = [_t('najładniejsza'), _t('ładna'), _t('średnia'), _t('szybka'), _t('bardzo szybka'), _t('oszczędna'), _t('najszybsza')],
  lvText = () => {
    $('lvB').textContent = _t`Jakość: ${LVN[lv]} (${lv + 1} z ${LV.length})`;
    show('gpB', SOFT || slowGpu);
  };
try {
  grass.mode = localStorage.getItem('farmalot-trawa') === '0' ? 0 : 1;
} catch (e) {
  /* nic */
}
const grT = () => ($('grB').textContent = _t('Trawa: ') + (grass.mode ? _t('gęsta') : _t('rzadka')));
grT();
$('grB').onclick = () => {
  grass.mode ^= 1;
  grT();
  try {
    localStorage.setItem('farmalot-trawa', String(grass.mode));
  } catch (e) {
    /* nic */
  }
};
$('lvB').onclick = () => {
  lv = (lv + LV.length - 1) % LV.length;
  keepLv();
  rest = 2;
  setDpr();
  lvText();
};
$('pmB').onclick = () => PT.start();
$('pmX').onclick = () => PT.stop();
$('pmF').onclick = () => PT.save();
$('pmU').onclick = () => PT.share();
$('pmC').onclick = () => PT.copy();
let sure = 0;
$('again').onclick = () => {
  if (OWN && net.crew().length) {
    app.toast(_t('Zrobisz to, gdy zostaniesz na serwerze sam.'));
    return;
  }
  if (net.mode === 'g') {
    app.toast(_t('Najpierw wróć na swoją wyspę.'));
    return;
  }
  if (!sure) {
    sure = 1;
    $('again').textContent = _t('Na pewno? Skasuje wszystko');
    setTimeout(() => {
      sure = 0;
      $('again').textContent = _t('Zacznij od nowa');
    }, 3500);
    return;
  }
  if (net.mode && !OWN) net.leave('');
  wipe();
  sure = 0;
  $('again').textContent = _t('Zacznij od nowa');
  load('gra', { reset: 1 });
  openSheet(null);
};
p2pUi();
addEventListener('hashchange', () => {
  if (invite() && net.state === 'rooms' && !net.mode) {
    $('rN').value = invite();
    openSheet('crew');
  }
});
addEventListener('resize', () => {
  const y = goal.yaw;
  fit();
  goal.yaw = y;
  lit();
  for (const m of marks) m.hw = 0;
});
for (const n of ['pagehide', 'visibilitychange']) addEventListener(n, () => W && W.isGame && W.save());
/* ---------- ta sama wyspa w dwóch kartach: gra i zapisuje tylko ta otwarta później ---------- */
const two = () => {
  if (OWN || !W || !W.isGame || !SCH.stale()) return;
  if (document.hidden) return;
  $('dwa').hidden = false;
};
$('dwG').onclick = () => location.reload();
addEventListener('storage', two);
addEventListener('pageshow', two);
// powrót do starej karty: od razu wczytuje najnowszy stan
document.addEventListener('visibilitychange', () => {
  if (!document.hidden && !OWN && W && W.isGame && SCH.stale()) location.reload();
});
let failN = 0;
// strażnik oddał budynki, których zabrakło w stanie gry: stawiam je też na żywej wyspie
const domki = (l) => l.map((t) => (BUILDS[t.t || t] || { n: _t('Budynek') }).n.toLowerCase()).join(', ');
SCH.status.back = (k, l) => {
  if (!W || !W.isGame || !W.auth || k !== slotKey()) return;
  for (const b of l) {
    // w tym miejscu może stać plac budowy z tego samego budynku: wtedy staje się znów gotowy
    const q = W.s.bld.find((q) => q.t === b.t && q.x === b.x && q.z === b.z);
    if (q) {
      Object.assign(q, { s: 4, w: 0, m: {} });
      delete q.f;
    } else W.s.bld.push({ ...b, i: W.s.nid++ });
  }
  W.tx('b');
  app.toast(_t`Zniknął budynek (${domki(l)}), więc gra postawiła go z powrotem. Powód jest w dzienniku: menu, Zapis i kopie.`);
};
SCH.status.late = () => {
  if (W) W.nosave = 1;
  location.reload();
};
SCH.status.fail = () => failN++ % 10 === 0 && app.toast(_t('Nie udało się zapisać gry. Skopiuj zapis w menu, żeby go nie stracić.'));
if (navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(() => {});
if (window.claude && window.claude.hot && window.claude.hot.snapshot)
  window.claude.hot.snapshot(() => {
    if (W && W.isGame) W.save();
    return { id };
  });

/* ---------- jakość: siedem poziomów, gra sama schodzi niżej, gdy brakuje klatek ---------- */
// low: cień z jednej próbki, lite: bez światła latarni; dwa ostatnie poziomy są dla komputerów bez działającej karty graficznej
const LV = [
    { d: 1.8, sh: 2048, se: 2, ms: 4, post: 1 },
    { d: 1.5, sh: 1536, se: 2, ms: 4, post: 1 },
    { d: 1.25, sh: 1024, se: 2, ms: 2, post: 1 },
    { d: 1.25, sh: 1024, se: 3, post: 0 },
    { d: 1, sh: 1024, se: 4, post: 0, low: 1 },
    { d: 0.75, sh: 1024, se: 6, post: 0, low: 1, lite: 1 },
    { d: 0.5, sh: 1024, se: 8, post: 0, low: 1, lite: 1 },
  ],
  TOUCH = matchMedia('(pointer:coarse)').matches;
let lv = kept ?? (SOFT ? 5 : TOUCH ? 1 : 0),
  Q = LV[lv],
  frame = 0,
  meter = false,
  fps = 60;
function keepLv() {
  try {
    localStorage.setItem(LVKEY, JSON.stringify({ l: lv, s: +SOFT, t: Date.now() }));
  } catch (e) {
    /* nic */
  }
}
function setDpr() {
  Q = LV[lv];
  const ty = Q.low ? THREE.BasicShadowMap : THREE.PCFShadowMap;
  if (r.shadowMap.type !== ty) {
    r.shadowMap.type = ty;
    scene.traverse((q) => q.material && [].concat(q.material).forEach((m) => (m.needsUpdate = true)));
  }
  for (const l of lamps) l.visible = !Q.lite;
  dpr = Math.min(cfg.hq ? Q.d : 1.5, devicePixelRatio || 1);
  if (Q.ms) post.samples(Q.ms);
  if (sun.shadow.mapSize.x !== Q.sh) {
    sun.shadow.mapSize.set(Q.sh, Q.sh);
    if (sun.shadow.map) {
      sun.shadow.map.dispose();
      sun.shadow.map = null;
    }
  }
  size();
  shade();
  r.shadowMap.needsUpdate = true;
}
let lampT = 0;
const cutV = new THREE.Vector3();

/* ---------- pętla ---------- */
let wl = [],
  wlT = 0,
  wlx = 0; // brzeg liczę dla najbliższych wysp
function step(dt) {
  U.time.value += dt;
  if (ht < 1) {
    ht = Math.min(1, ht + dt / 1.4);
    H = ht < 1 ? mixHour(H0, HOURS[hour], smooth(ht)) : HOURS[hour];
    lit();
  }
  drive(dt);
  if (W.isGame) TEST.monety(W);
  W.update(dt);
  if (W.isGame) {
    sky(dt);
    weather(dt);
    net.tick(dt, W);
  }
  fx.tick(dt);
  if (openN === 'crew') crew();
  if (openN === 'shop') sum();
  if (follow) {
    const m = W.me.G.position;
    goal.x = m.x;
    goal.z = m.z;
  }
  const k = cfg.calm ? 1 : 1 - Math.exp(-dt * 7);
  view.x = lerp(view.x, goal.x, k);
  view.z = lerp(view.z, goal.z, k);
  view.yaw = lerp(view.yaw, goal.yaw, k);
  view.zoom = lerp(view.zoom, goal.zoom, k);
  aim();
  runCut(W, cam, dir, base / view.zoom / 2, dt, cutV);
  if (W.isGame) sunAim(null, dt);
  shade();
  lampT -= dt;
  if (lampT < 0) {
    lampT = 0.4;
    for (let i = 0; i < 4; i++) {
      const p = W.lamps[i];
      p ? lamps[i].position.set(p[0], p[1], p[2]) : lamps[i].position.set(0, -60, 0);
    }
  }
  runGrass(scene, view.x, view.z, view.zoom, lv, W.isGame && view.x < 200 && !!OV.gr);
  water.mesh.position.x = Math.round(view.x / 20) * 20;
  water.mesh.position.z = Math.round(view.z / 20) * 20;
  if (W.land.length <= MAXB) wl = W.land;
  else if ((wlT -= dt) < 0 || wl.length > MAXB || Math.abs(view.x - wlx) > 20) {
    wlT = 0.25;
    wlx = view.x;
    const q = (l) => Math.max(Math.abs(l.x - view.x) - l.w / 2, 0) + Math.max(Math.abs(l.z - view.z) - l.d / 2, 0);
    wl = [...W.land].sort((a, b) => q(a) - q(b)).slice(0, MAXB);
  }
  water.u.N.value = Math.min(MAXB, wl.length);
  const B = water.u.B.value,
    K = water.u.K.value;
  for (let i = 0; i < MAXB; i++) {
    const l = wl[i];
    if (l) {
      B[i].set(l.x, l.z, l.w / 2, l.d / 2);
      K[i] = l.k;
    }
  }
}
function draw() {
  hud();
  arrows();
  if (++frame % Q.se === 0) r.shadowMap.needsUpdate = cfg.hq && !!OV.sh;
  cfg.hq && Q.post && OV.post ? post.render(scene, cam, H.bloom, mid()) : (r.setRenderTarget(null), r.render(scene, cam));
  guide(W.isGame && (W.trkAt() && W.trkV ? W.trkV : W.goal && W.goal.at));
  for (const m of marks) {
    if (m.off && m.off()) {
      if (!m.hid) {
        m.hid = 1;
        m.e.style.display = 'none';
      }
      continue;
    }
    if (m.hid) {
      m.hid = 0;
      m.e.style.display = '';
    }
    let [x, y] = px(m.get());
    if (m.tag) {
      m.hw ||= m.e.offsetWidth / 2 + 8;
      x = clamp(x, m.hw, w - m.hw);
      y = clamp(y, topPx + 40, h - botPx - 30);
      m.e.classList.toggle('no', W.isGame && W.v.coins < m.price);
    }
    if (m.ring) m.e.style.setProperty('--p', Math.round(m.ring() * 100));
    m.e.style.transform = `translate(${x.toFixed(1)}px,${y.toFixed(1)}px) translate(-50%,${m.tag || m.ring ? '-50%' : '-100%'})`;
  }
  tips();
  for (let i = pops.length; i--;) {
    const p = pops[i];
    p.t += 0.013;
    if (p.t > 1) {
      p.e.remove();
      pops.splice(i, 1);
      continue;
    }
    const [x, y] = px(p.p);
    p.e.style.transform = `translate(${x}px,${y - p.t * 46}px) translate(-50%,-100%)`;
    p.e.style.opacity = Math.min(1, (1 - p.t) * 2.5);
  }
}
let lt = 0,
  bg = performance.now();
setInterval(() => {
  const t = performance.now(),
    d = Math.min(1.5, (t - bg) / 1000);
  bg = t;
  if (document.hidden && net.mode === 'h' && !window.__manual) for (let q = d; q > 0; q -= 0.05) step(Math.min(0.05, q));
}, 200); // gospodarz w tle nadal liczy świat dla gości
/* ---------- test wydajności (js/okna/pomiar.js) ---------- */
const OV = { sh: 1, post: 1, gr: 1, ui: UI, shadowDue: () => cfg.hq && !!OV.sh && (frame + 1) % Q.se === 0 }; // co test chwilowo wyłącza
const PT = pomiar({
  $,
  el,
  r,
  step,
  draw,
  OV,
  open: openSheet,
  toast: (t) => app.toast(t),
  world: () => W,
  plan: () => RY.per * Math.max(1, Math.round(16.67 / RY.per - 0.2)),
  res: (k) => {
    const d = dpr;
    dpr = d * k;
    size();
    dpr = d;
  },
  info: () => {
    const c = r.getContext(),
      e = c.getExtension('WEBGL_debug_renderer_info');
    return {
      ver: VER,
      hq: cfg.hq,
      post: cfg.hq && !!Q.post,
      lvl: lv,
      per: RY.per,
      text: `${cfg.hq ? 'grafika ulepszona, poziom ' + (lv + 1) : 'grafika prosta'}, obraz ${r.domElement.width}×${r.domElement.height}`,
      world: `Zwierząt ${W.s.ani.length}, kratek ${W.C.size}, budynków ${W.s.bld.length}, wysp ${W.land.length}, graczy ${W.O.size + 1}, godzina ${W.ck.text}, pokój ${net.live ? 'tak' : 'nie'}`,
      phone: `${SOFT ? 'BEZ KARTY GRAFICZNEJ, maluje procesor. ' : ''}WebGPU: ${gpuName()}, powiększenie ${devicePixelRatio}. Karta ${e ? c.getParameter(e.UNMASKED_RENDERER_WEBGL) : 'nieznana'}, rdzeni ${navigator.hardwareConcurrency || '?'}, ${navigator.userAgent}`,
    };
  },
});
let win = 0,
  cnt = 0,
  rest = 2;
let errN = 0;
addEventListener('error', (e) => {
  // zamiast cichej awarii: krótki opis, który można mi przesłać
  if (!e.message || errN++ > 2) return;
  const f = (e.filename || '').split('/').pop().split('?')[0];
  app.toast(_t`Błąd gry ${VER}: ${e.message} (${f}:${e.lineno}). Zrób zrzut ekranu i odśwież stronę.`);
});
// Rytm klatek. Ekran 120 Hz woła 120 razy na sekundę, a gra rysuje co drugie wołanie (na 60 i 90 Hz każde).
// Termin następnej klatki liczę od planu, a nie od ostatniej: po jednej spóźnionej gra wraca do rytmu, zamiast gubić kolejne pół klatki.
const RY = { d: new Float32Array(20), n: 0, l: 0, per: 16.7, due: 0 };
function beat(t) {
  const d = t - RY.l;
  RY.l = t;
  RY.d[RY.n++ % 20] = d;
  if (RY.n % 20 === 0) RY.per = clamp(RY.d.slice().sort()[5], 4, 34);
  const S = RY.per * Math.max(1, Math.round(16.67 / RY.per - 0.2));
  if (t < RY.due - RY.per * 0.4) return false;
  RY.due = t - RY.due < RY.per * 0.5 ? t + S : Math.max(RY.due + S, t + S * 0.4);
  return true;
}
function loop(t) {
  requestAnimationFrame(loop);
  if (PT.on) PT.raf(t);
  if (!beat(t)) return;
  const raw = (t - lt) / 1000;
  lt = t;
  if (raw > 0.5) return;
  if (PT.on) return PT.frame(t, raw);
  step(Math.min(0.05, raw));
  draw();
  win += raw;
  cnt++;
  if (win > 1.5) {
    const ms = (win / cnt) * 1000;
    fps = Math.round(1000 / ms);
    if (rest > 0) rest--;
    else if (cfg.hq && ms > 22 && lv < LV.length - 1) {
      lv = Math.min(LV.length - 1, lv + (ms > 60 ? 3 : ms > 38 ? 2 : 1)); // im gorzej, tym większy krok
      setDpr();
      rest = 1;
      keepLv();
      if (lv >= 4 && !TOUCH && !slowGpu) {
        slowGpu = true; // komputer z działającą kartą nie schodzi tak nisko
        gpuTip(false);
      }
    }
    win = cnt = 0;
    if (meter && W.isGame) $('mtr').textContent = _t`${fps} kl./s, poziom ${cfg.hq ? lv + 1 : _t('prosty')}`;
  }
}
setDpr();
if (OWN) for (const n of ['myI', 'ceGo']) show(n, false);
/* ---------- podpowiedź, gdy przeglądarka maluje grę procesorem zamiast kartą graficzną ---------- */
function gpuTip(ask) {
  if (!ask) {
    try {
      if (Date.now() - +(localStorage.getItem('farmalot-karta') || 0) < 6048e5) return; // raz na tydzień wystarczy
    } catch (e) {
      /* nic */
    }
    if (openN) return;
    try {
      localStorage.setItem('farmalot-karta', String(Date.now()));
    } catch (e) {
      /* nic */
    }
  }
  const p = browser();
  $('kgH').textContent = SOFT ? _t('Karta graficzna nie pracuje') : _t('Gra chodzi wolno');
  $('kgT').textContent = SOFT
    ? _t('Przeglądarka nie używa karty graficznej i cały obraz maluje procesor. Dlatego gra tnie, nawet na dobrym komputerze.')
    : _t(
        'Gra idzie wolno nawet przy słabszym obrazie. Najczęściej znaczy to, że przeglądarka nie używa karty graficznej i obraz maluje procesor.',
      );
  $('kg1').textContent = p
    ? _t`Wpisz w pasku adresu ${p}://settings/system, włącz akcelerację graficzną (sprzętową) i uruchom przeglądarkę ponownie.`
    : _t('W ustawieniach przeglądarki włącz akcelerację sprzętową i uruchom ją ponownie.');
  $('kg3').textContent = p
    ? _t`Sprawdź na stronie ${p}://gpu: przy WebGL powinno być „Hardware accelerated”.`
    : _t('Wejdź do gry jeszcze raz. Obraz powinien być ostrzejszy i płynny.');
  show('kgC', !!p);
  openSheet('karta');
}
$('gpB').onclick = () => gpuTip(true);
$('kgC').onclick = () =>
  navigator.clipboard.writeText(browser() + '://settings/system').then(
    () => app.toast(_t('Skopiowane. Wklej w pasku adresu.')),
    () => app.toast(_t('Nie udało się skopiować. Przepisz adres ręcznie.')),
  );
// zapis na życzenie: od razu na dysk i dodatkowo jako kopia, do której można wrócić
let saved = '';
async function saveNow() {
  if (!W.isGame) return;
  const now = () => new Date().toLocaleTimeString(LOC, { hour: '2-digit', minute: '2-digit' });
  if (OWN) {
    W.save();
    return app.toast(net.mode === 'h' ? _t('Gra zapisana na serwerze.') : _t('Wspólną wyspę zapisuje ten, kto ją prowadzi.'));
  }
  if (!W.auth) {
    W.save();
    return app.toast(
      W.docks.has(W.myId)
        ? _t('Twoja wyspa zapisana. Wyspę gospodarza zapisuje jego gra.')
        : _t('Grasz u znajomego: jego wyspę zapisuje jego gra.'),
    );
  }
  if (SCH.stale(slotKey())) return app.toast(_t('Ta wyspa jest otwarta w innej karcie. Żeby nic nie zginęło, zapisuje tylko tamta.'));
  const r = W.s.rev;
  W.save();
  if (W.s.rev === r) return app.toast(_t('Nie udało się zapisać gry. Skopiuj zapis w menu, żeby go nie stracić.'));
  await SCH.backup(slotKey(), JSON.stringify(W.dump(false)), _t('zapis ręczny'), 1);
  saved = _t`Zapisano ręcznie o ${now()}.`;
  $('saT').textContent = saved + ' ' + _t('Gospodarstwo zapisuje się samo w tej przeglądarce.');
  app.toast(_t('Gra zapisana. Do tego stanu wrócisz w menu: Zapis i kopie.'));
  if (openN === 'save') openSheet('save');
}
$('saN').onclick = $('svN').onclick = saveNow;
if (OWN) $('saT').textContent = _t('Wspólna wyspa zapisuje się sama na serwerze.');
async function boot() {
  let s = null;
  if (OWN)
    try {
      const q = await fetch('/zapis.json', { cache: 'no-store' });
      if (q.ok) s = await q.json();
    } catch (e) {
      /* świeży świat */
    }
  const healed = OWN ? [] : await SCH.heal();
  if (!OWN) {
    SCH.note(`start gry ${VER}`);
    await Promise.race([SCH.rescue(slotKey()), new Promise((q) => setTimeout(q, 3000))]);
  }
  load('gra', s && s.v === 3 ? { s } : {});
  if (healed.includes(slotKey())) app.toast(_t('Telefon zamknął grę przed zapisem na dysk. Wczytałem ostatni pewny stan.'));
  if (W.s.oddane) {
    app.toast(_t`W zapisie brakowało budynku (${domki(W.s.oddane)}). Gra postawiła go z powrotem.`);
    delete W.s.oddane;
  }
  step(0.016);
  draw();
  $('load').remove();
  net.init().then(() => {
    const n = invite();
    if (net.state === 'rooms' && net.keep && (!n || slug(n) === slug(net.keep.n))) return net.resume();
    if (n && net.state === 'rooms') {
      $('rN').value = n;
      openSheet('crew');
      app.toast(_t('Zaproszenie do pokoju „') + n + _t('”. Wpisz imię i hasło, jeśli jest.'));
    } else net.autoStart();
  });
  if (OWN && !who.n) openSheet('crew');
  if (window.__manual)
    window.__k = {
      SCH,
      insp,
      U,
      sky: () => {
        ckT = 0;
        ckK = '';
        sky(1);
      },
      face,
      step,
      draw,
      load,
      tap,
      app,
      net,
      S,
      r,
      scene,
      setLv: (n) => {
        lv = n;
        setDpr();
      },
      get lv() {
        return lv;
      },
      px,
      hud,
      press,
      release,
      second,
      openSheet,
      icons,
      ICON,
      goal: () => goal,
      get W() {
        return W;
      },
      setHour: (n) => {
        hour = n;
        setHour(true);
      },
    };
  else {
    if (SOFT) setTimeout(() => gpuTip(false), 4000);
    requestAnimationFrame((t) => {
      lt = t;
      requestAnimationFrame(loop);
    });
  }
}
/* ---------- nowa wersja na stronie: przeglądarka trzyma stare pliki do 10 minut, więc pytam o numer z pominięciem pamięci ---------- */
let told = '';
async function fresh(start) {
  if (OWN || !/^https?:/.test(location.protocol) || !(/\.github\.io$/.test(location.hostname) || window.__fresh)) return;
  let v = '';
  try {
    const q = await fetch('wersja.txt?' + Date.now(), { cache: 'no-store' });
    if (q.ok) v = (await q.text()).trim();
  } catch (e) {
    return;
  }
  if (!/^\d+(\.\d+)+$/.test(v) || v === VER) return;
  const go = () => {
      if (W && W.isGame) W.save();
      location.replace(location.pathname + '?v=' + v + location.hash);
    },
    tried = new URLSearchParams(location.search).get('v') === v;
  if (start && !tried) return go();
  if (told === v || tried) return;
  told = v;
  app.toast(net.mode ? _t`Jest nowa wersja ${v}. Po grze odśwież stronę.` : _t`Jest nowa wersja ${v}. Odśwież stronę, zapis zostanie.`);
}
fresh(true);
setInterval(() => !document.hidden && fresh(), 300000);
let hidAt = 0;
document.addEventListener('visibilitychange', () => {
  if (document.hidden) {
    hidAt = Date.now();
    return;
  }
  fresh();
  if (hidAt && Date.now() - hidAt > 25000) net.wake();
});
boot();
