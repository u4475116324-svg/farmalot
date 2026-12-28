// Wspólna gra przez pokój strony. Gospodarz liczy świat; goście wpisują polecenia we własną obecność, więc żadne nie ginie.
import { wsRoom } from './room-ws.js';
import { canP2p, p2pRoom, lobby } from './room-p2p.js';
import { known, mine, AutoRooms } from './znajome.js';
import { slot } from '../gra/dock.js';
import { _t, sent } from '../jezyk/t.js';

const ST = [
    'coins',
    'inv',
    'mat',
    'goods',
    'seeds',
    'tools',
    'plans',
    'own',
    'q',
    'st',
    'order',
    'gq',
    'tm',
    'ex',
    'gr',
    'blk',
    'logs',
    'lt',
    'nt',
    'rz',
  ],
  PART = 2300;
const num = (v, d = 0) => (Number.isFinite(+v) ? +v : d);

export class Net {
  constructor(app) {
    this.app = app;
    this.room = null;
    this.state = 'wait';
    this.mode = null;
    this.live = false;
    this.me = null;
    this.host = null;
    this.q = [];
    this.n = 0;
    this.ack = {};
    this.t = 0;
    this.tw = 0;
    this.ts = 0;
    this.roll = 0;
    this.again = [];
    this.jobs = new Map();
    this.parts = null;
    this.auto = 0;
    this.role = 'r';
    this.asked = new Set();
    this.ups = new Map();
    this.upl = null;
    this.keep = null;
    try {
      const k = JSON.parse(localStorage.getItem('farmalot-pokoj'));
      if (k && k.n) this.keep = k;
    } catch (e) {
      /* brak */
    }
  }
  /* ---------- powrót do pokoju po odświeżeniu, zerwaniu albo uśpieniu telefonu ---------- */
  put(k) {
    this.keep = k;
    try {
      k ? localStorage.setItem('farmalot-pokoj', JSON.stringify(k)) : localStorage.removeItem('farmalot-pokoj');
    } catch (e) {
      /* nic */
    }
  }
  forget() {
    this.auto = 0;
    this.put(null);
  }
  stay(on) {
    this.put(
      on && this.info && this.mode
        ? { m: this.mode, n: this.info.n, p: this.info.pass || '', max: this.info.max || 4, r: this.role, l: this.info.l ? 1 : 0 }
        : null,
    );
  }
  async resume() {
    const k = this.keep;
    if (!k || this.mode || this.trying || this.auto) return;
    if (k.m === 'h') {
      this.app.toast(_t`Otwieram ponownie pokój „${k.n}”…`);
      return this.openRoom(k.n, k.p, k.max, !!k.l);
    }
    this.role = k.r || 'r';
    return this.seek(_t`Wracam do pokoju „${k.n}”…`);
  }
  async seek(t) {
    // gość czeka na gospodarza do 15 minut, a w tym czasie jest na swojej wyspie
    if (this.auto) return;
    const id = (this.auto = Date.now()),
      end = id + 900000;
    this.app.toast(t);
    while (this.auto === id && this.keep && Date.now() < end) {
      const k = this.keep;
      await this.joinRoom(k.n, k.p, 1);
      if (this.mode || this.auto !== id) break;
      await new Promise((r) => setTimeout(r, 3000));
    }
    if (this.auto === id) {
      this.auto = 0;
      if (!this.mode) {
        this.msg = _t('Gospodarz się nie pojawił.');
        this.app.netUi();
        this.autoStart();
      }
    }
  }
  async wake() {
    if (this.mode !== 'h' || !this.room || !this.room.p2p || this.guests().length || !this.keep) return;
    const k = this.keep;
    this.mode = null;
    this.live = false;
    if (this.ad) {
      this.ad();
      this.ad = null;
    }
    await this.drop();
    this.openRoom(k.n, k.p, k.max, !!k.l);
  } // telefon spał: stawiam pokój od nowa
  async init() {
    try {
      const c = window.claude;
      this.room = window.KEPA_SERWER
        ? wsRoom((location.protocol === 'https:' ? 'wss://' : 'ws://') + location.host + '/ws')
        : c && c.use
          ? await c.use('room')
          : null;
    } catch (e) {
      this.room = null;
    }
    if (!this.room) {
      this.state = canP2p() ? 'rooms' : 'off';
      this.app.netUi();
      return;
    }
    this.attach();
  }
  attach() {
    const R = this.room,
      dead = () => {
        if (this.room !== R) return;
        this.state = 'off';
        if (this.mode) this.leave(_t('Połączenie przerwane.'));
        this.app.netUi();
      };
    R.onPeers((c) => {
      if (this.room !== R) return;
      const m = c.peers.find((p) => p.isMe && p.sameTab);
      if (m) this.me = m.peer;
      this.app.netUi();
    }, dead);
    R.on('w', (m) => this.hear(m), dead);
    R.on('s', (m) => this.snap(m), dead);
    const m = R.peers().find((p) => p.isMe && p.sameTab);
    if (m) this.me = m.peer;
    this.state = R.p2p ? 'rooms' : 'ok';
    this.hello();
    this.app.netUi();
  }
  /* ---------- pokoje przez internet ---------- */
  fail(code) {
    const T = {
      'decrypt-failed': _t('Złe hasło do pokoju.'),
      'room-full': _t('Pokój jest pełny.'),
      'peer-connect-failed': _t('Nie udało się połączyć wprost. Zwykle winna jest sieć komórkowa: spróbuj przez Wi-Fi.'),
    };
    if (this.mode === 'h' || !this.trying || !T[code]) return;
    if (code === 'peer-connect-failed') {
      if (this.lk) return;
      this.msg = T[code];
      this.app.netUi();
    } else {
      if (code === 'decrypt-failed') this.forget();
      this.quit(this.lk ? '' : T[code]); // przy zaglądaniu w tle bez komunikatów
    }
  }
  drop() {
    const r = this.room;
    this.room = null;
    this.me = null;
    if (r && r.leave)
      this.dp = new Promise((q) => setTimeout(q, 350))
        .then(() => r.leave())
        .catch(() => {})
        .then(() => new Promise((q) => setTimeout(q, 400)));
    return this.dp;
  }
  quit(why) {
    this.trying = 0;
    this.app.joining = false;
    this.mode = null;
    this.live = false;
    this.msg = why;
    this.drop();
    this.app.netUi();
    if (why) this.app.toast(why);
  }
  async openRoom(name, pass, max, listed) {
    this.trying = 1;
    this.msg = _t('Zakładam pokój…');
    this.app.netUi();
    await this.dp;
    try {
      this.room = await p2pRoom(name, { pass, max, host: true, onFail: (c) => this.fail(c) });
    } catch (e) {
      return this.quit(_t('Nie udało się założyć pokoju. Sprawdź internet.'));
    }
    this.attach();
    for (let i = 0; i < 14 && this.room; i++) {
      await new Promise((r) => setTimeout(r, 200));
      if (this.open().length) return this.quit(_t('Pokój o tej nazwie już istnieje. Wybierz inną albo dołącz.'));
    }
    if (!this.room) return;
    this.trying = 0;
    this.msg = '';
    this.start(this.app.world());
    this.info = { n: name, pass, max, l: listed };
    this.stay(true);
    if (mine.o && this.app.sameRoom(mine.o.n, name)) this.autoHost(true); // nowe hasło albo liczba miejsc
    if (listed) {
      const l = await lobby(() => {});
      this.ad = () =>
        l.show(this.mode === 'h' ? { n: name, lock: !!pass, now: this.guests().length + 1, max, who: this.app.name() } : null);
      this.ad();
    }
    this.app.netUi();
  }
  // mój pokój otwierany sam przy starcie gry
  autoHost(on) {
    const i = this.info;
    mine.set(on && i ? { n: i.n, p: i.pass || '', max: i.max || 4, l: i.l ? 1 : 0, s: slot.cur } : null);
  }
  // quiet: 1 czekam na gospodarza po zerwaniu, 2 zaglądam w tle i nic o tym nie mówię
  async joinRoom(name, pass, quiet, sec = 25) {
    this.trying = 1;
    this.app.joining = quiet !== 2;
    this.msg = quiet === 2 ? '' : quiet ? _t`Czekam na gospodarza pokoju „${name}”…` : _t('Szukam pokoju…');
    this.app.netUi();
    await this.dp;
    if (!this.trying) return;
    try {
      this.room = await p2pRoom(name, { pass, onFail: (c) => this.fail(c) });
    } catch (e) {
      return this.quit(quiet ? '' : _t('Nie udało się połączyć. Sprawdź internet.'));
    }
    this.attach();
    const R = this.room;
    for (let i = 0; i < sec * 5; i++) {
      await new Promise((r) => setTimeout(r, 200));
      if (this.room !== R || !this.trying) return;
      const h = this.open()[0];
      if (h) {
        if (quiet === 2) {
          const ok = await this.app.autoAsk(name, this.label(h));
          if (this.room !== R || !this.trying) return;
          if (!ok) {
            this.skipRoom(name);
            return this.quit('');
          }
          this.app.joining = true;
          this.lk = 0;
        }
        this.trying = 0;
        this.msg = '';
        known.add(name, pass, this.role, this.label(h));
        this.info = { n: name, pass };
        this.join(h.peer);
        this.stay(true);
        return;
      }
    }
    if (quiet === 2) return this.quit('');
    if (quiet) {
      this.quit('');
      this.msg = _t`Czekam na gospodarza pokoju „${name}”…`;
      this.app.netUi();
      return;
    }
    this.quit(_t('Nie znalazłem takiego pokoju. Sprawdź nazwę i hasło. Gospodarz musi mieć grę na wierzchu.'));
  }
  hello() {
    if (this.room)
      this.room
        .presence({ n: this.app.name(), c: this.app.color(), m: this.mode, g: this.mode === 'g' ? this.host : null })
        .catch(() => {});
  }
  peers() {
    return this.room ? this.room.peers().filter((p) => p.kind === 'viewer' && !(p.isMe && p.sameTab)) : [];
  }
  label(p) {
    return String(p.presence.n || _t('Gracz')).slice(0, 14);
  }
  open() {
    return this.peers().filter((p) => p.presence.m === 'h');
  } // wyspy, do których można dołączyć
  guests() {
    return this.peers().filter((p) => p.presence.m === 'g' && p.presence.g === this.me);
  }
  crew() {
    return this.mode === 'h'
      ? this.guests()
      : this.mode === 'g'
        ? this.peers().filter((p) => p.peer === this.host || (p.presence.m === 'g' && p.presence.g === this.host))
        : [];
  }

  start(W) {
    if (!this.room || !this.me) return;
    this.mode = 'h';
    this.live = sent.on = true;
    const old = W.myId;
    W.myId = this.me;
    for (const a of W.s.ani) {
      for (const k of ['held', 'ride', 'fo']) if (a[k] === old) a[k] = this.me;
      if (a.rope && a.rope.p === old) a.rope.p = this.me;
    }
    for (const v of W.s.veh) if (v.dr === old) v.dr = this.me;
    for (const b of W.s.bags) if (b.on === 'p' + old) b.on = 'p' + this.me;
    this.ack = {};
    this.jobs.clear();
    this.hello();
    this.app.netUi();
  }
  join(peer) {
    this.mode = 'g';
    this.host = peer;
    this.live = true;
    this.q = [];
    this.n = 0;
    this.parts = null;
    this.wait = 0;
    this.room
      .presence({
        n: this.app.name(),
        c: this.app.color(),
        m: 'g',
        g: peer,
        need: 1,
        r: this.role,
        u: this.app.uid,
        q: [],
        P: null,
        a: null,
        k: null,
      })
      .catch(() => {});
    this.app.netUi();
  }
  leave(why) {
    const g = this.mode === 'g';
    if (g) {
      const W = this.app.world();
      if (W && W.isGame && !W.auth && !this.app.joining) W.save();
    }
    this.upl = null;
    sent.on = false;
    this.asked.clear();
    this.ups.clear();
    this.mode = null;
    this.live = false;
    this.host = null;
    this.parts = null;
    if (!g && this.room && this.room.p2p) this.emit('w', { bye: 1 });
    if (this.room) this.room.presence({ m: null, g: null, need: null, r: null, q: null, P: null, a: null, k: null }).catch(() => {});
    if (this.ad) {
      this.ad();
      this.ad = null;
    }
    if (this.room && this.room.p2p) this.drop();
    this.app.netUi();
    if (g) this.app.back(why);
    else if (why) this.app.toast(why);
  }
  push(name, a) {
    this.q.push([++this.n, name, ...a]);
    if (this.q.length > 24) this.q.shift();
    this.room.presence({ q: this.q }).catch(() => {});
  }

  emit(t, d) {
    this.room.emit(t, d).catch(() => {});
  }
  hear(m) {
    const d = m.data;
    if (this.mode !== 'g' || m.peer !== this.host || !d) return;
    if (d.bye) {
      this.forget();
      this.leave(_t('Gospodarz zamknął pokój. Wracasz na swoją wyspę.'));
      setTimeout(() => this.autoStart(), 5000);
      return;
    }
    if (this.app.joining) return;
    const W = this.app.world();
    if (!W || W.auth) return;
    try {
      W.merge(d);
    } catch (e) {
      console.error(e);
    }
  }
  snap(m) {
    // kawałki całego świata dla nowego gościa
    const d = m.data;
    if (this.mode === 'h' && d && d.up && d.to === this.me) return this.upIn(m.peer, d);
    if (this.mode !== 'g' || m.peer !== this.host || !d || d.to !== this.me || !this.app.joining) return;
    if (!this.parts || this.parts.id !== d.id) this.parts = { id: d.id, n: num(d.n), a: [] };
    this.parts.a[d.i] = String(d.d);
    const got = this.parts.a.filter((x) => x !== undefined).length;
    this.app.progress(got / this.parts.n);
    if (got === this.parts.n) {
      let s = null;
      try {
        s = JSON.parse(this.parts.a.join(''));
      } catch (e) {
        this.parts = null;
        return;
      }
      this.room.presence({ need: null }).catch(() => {});
      this.app.enter(s, this.me);
    }
  }
  // gość z własną wyspą przesyła ją gospodarzowi w kawałkach, aż ten potwierdzi
  upload(part) {
    const t = JSON.stringify(part),
      a = [];
    for (let i = 0; i < t.length; i += PART) a.push(t.slice(i, i + PART));
    this.upl = { id: Date.now() % 1e9, a, i: 0, l: 0 };
  }
  upOut(W) {
    const U = this.upl;
    if (!U) return;
    if (W.docks.has(this.me) || W.dockNo) {
      this.upl = null;
      return;
    }
    for (let r = 0; r < 2; r++) {
      this.emit('s', { to: this.host, up: U.id, i: U.i, n: U.a.length, d: U.a[U.i] });
      if (++U.i >= U.a.length) {
        U.i = 0;
        if (++U.l > 12) {
          this.upl = null;
          this.app.toast(_t('Nie udało się przesłać wyspy. Grasz jako pomocnik.'));
        }
        break;
      }
    }
  }
  upIn(peer, d) {
    const W = this.app.world(),
      n = Math.min(400, num(d.n) | 0),
      i = d.i | 0;
    if (!W || !W.auth || W.docks.has(peer) || i < 0 || i >= n) return;
    const p = this.guests().find((q) => q.peer === peer);
    if (!p || p.presence.r !== 'd') return;
    let U = this.ups.get(peer);
    if (!U || U.id !== d.up) this.ups.set(peer, (U = { id: d.up, n, a: [], done: 0 }));
    if (U.done) return;
    U.a[i] = String(d.d);
    let got = 0;
    for (let j = 0; j < U.n; j++) if (U.a[j] !== undefined) got++;
    if (got < U.n) return;
    U.done = 1;
    let e = '';
    try {
      e = W.dock(peer, this.label(p), num(p.presence.c) | 0, String(p.presence.u || ''), JSON.parse(U.a.join('')));
    } catch (x) {
      console.error(x);
      e = _t('Nie udało się przyjąć twojej wyspy.');
    }
    U.a = [];
    if (e) W.say('dno', peer, e);
  }
  // własny serwer ma jeden wspólny świat: pierwszy gracz go prowadzi, następni dołączają, a gdy prowadzący wyjdzie, przejmuje go ktoś z reszty
  own(dt, W) {
    if (!this.room || !this.room.own || !this.room.connected() || this.app.joining || !this.me) {
      this.ow = 0;
      return;
    }
    this.ow = (this.ow || 0) + dt;
    if (this.ow < 0.7) return;
    const h = this.open().sort((a, b) => (a.peer < b.peer ? -1 : 1))[0];
    if (this.mode === 'h') {
      if (h && h.peer < this.me) {
        this.mode = null;
        this.live = false;
        this.app.joining = true;
        this.join(h.peer);
      }
      return;
    }
    if (this.mode === 'g') return;
    if (h) {
      this.app.joining = true;
      this.join(h.peer);
    } else if (!this.heir || !this.peers().some((p) => p.presence.w && p.peer < this.me)) {
      if (!W.auth) this.app.takeover();
      this.start(this.app.world());
      this.heir = 0;
      this.room.presence({ w: null });
    }
  }
  tick(dt, W) {
    this.own(dt, W);
    if (!this.live || !this.room) return;
    this.t -= dt;
    this.tw -= dt;
    const conn = this.room.connected();
    if (this.mode === 'g') {
      const h = this.peers().find((p) => p.peer === this.host);
      if (!h || h.presence.m !== 'h') {
        this.gone = (this.gone || 0) + dt;
        if (this.gone > (this.app.joining ? 12 : this.room.own ? 1.5 : this.room.p2p ? 2 : 5)) {
          this.gone = 0;
          if (this.room.own) {
            this.mode = null;
            this.live = false;
            this.host = null;
            this.app.joining = false;
            this.ow = 0;
            this.heir = 1;
            this.room.presence({ m: null, g: null, need: null, q: null, w: W.auth ? null : 1 });
            return;
          }
          {
            const k = this.room.p2p && !h && this.keep;
            if (h && this.room.p2p) this.forget();
            this.leave(k ? '' : _t('Gospodarz zamknął wyspę. Wracasz na swoją.'));
            if (k) this.seek(_t('Zniknął gospodarz. Wrócisz do niego sam, gdy znów otworzy grę.'));
          }
        }
        return;
      }
      this.gone = 0;
      if (this.app.joining) return;
      const a = h.presence.k && num(h.presence.k[this.me]);
      if (a) this.q = this.q.filter((e) => e[0] > a);
      if (h !== this.lastH) {
        this.lastH = h;
        if (Array.isArray(h.presence.a)) W.moves(h.presence.a);
      }
      if (this.upl && conn && (this.ut = (this.ut || 0) + dt) > 0.12) {
        this.ut = 0;
        this.upOut(W);
      }
    }
    if (W && !W.auth === (this.mode === 'g'))
      W.others(
        this.crew()
          .filter((p) => Array.isArray(p.presence.P))
          .map((p) => {
            const P = p.presence.P;
            return {
              id: p.peer,
              n: this.label(p),
              c: Math.min(5, Math.max(0, num(p.presence.c) | 0)),
              P: [
                num(P[0]) / 20,
                num(P[1]) / 20,
                num(P[2]) / 20,
                num(P[3]) / 10,
                num(P[4]),
                num(P[5]) / 100,
                P[6],
                Math.min(5, Math.max(0, num(P[7]) / 50)),
              ],
            };
          }),
      );
    if (this.mode === 'h') this.serve(W);
    if (this.ad && (this.adT = (this.adT || 0) + dt) > 4) {
      this.adT = 0;
      this.ad();
    }
    if (this.t <= 0 && conn) {
      this.t = this.mode === 'h' && this.guests().length > 4 ? 0.12 : 0.09;
      const m = W.me,
        g = m.G.position,
        o = {
          P: [
            Math.round(g.x * 20),
            Math.round(g.z * 20),
            Math.round(m.G.rotation.y * 20),
            Math.round((m.v || 0) * 10),
            m.act | 0,
            Math.round(W.prog * 100),
            m.tool,
            Math.round(g.y * 50),
          ],
        };
      if (this.mode === 'h') {
        o.a = this.moved(W);
        o.k = this.ack;
      } else o.q = this.q;
      this.room.presence(o).catch(() => {});
    }
    if (this.mode === 'h' && this.tw <= 0 && conn) {
      this.tw = 0.16;
      this.flush(W);
    }
  }
  moved(W) {
    // wysyłam tylko zwierzęta, które się ruszają, a stojące po kolei, po trzy naraz
    const S = (this.sent ||= new Map()),
      l = W.s.ani,
      out = [],
      n = l.length;
    this.rr = ((this.rr || 0) + 3) % Math.max(1, n);
    l.forEach((a, j) => {
      const v = [
          a.i,
          Math.round(a.x * 20),
          Math.round(a.z * 20),
          Math.round(a.r * 20),
          (a.eat ? 1 : 0) |
            (a.zz ? 2 : 0) |
            (a.nt > 0 ? 4 : 0) |
            (a.zt > 0 ? 8 : 0) |
            (a.sn === undefined ? 0 : (1 + Math.round(a.sn * 14)) << 4),
        ],
        k = v.join(),
        o = S.get(a.i);
      if (!o || o.k !== k) S.set(a.i, { k, n: 5 });
      else if (o.n > 0) o.n--;
      else if ((j - this.rr + n) % n > 2) return;
      out.push(v);
    });
    if (S.size > n * 2 + 20) S.clear();
    return out;
  }
  serve(W) {
    // polecenia gości
    const G = this.guests();
    for (const id of W.docks.keys()) if (!G.some((p) => p.peer === id)) W.undock(id);
    for (const id in W.ro) if (!G.some((p) => p.peer === id)) delete W.ro[id];
    for (const p of G)
      if (p.presence.r === 'p' && !p.presence.need && !this.asked.has(p.peer)) {
        this.asked.add(p.peer);
        const u = String(p.presence.u || '');
        if (u && (W.s.part || []).includes(u)) W.grant(p.peer, u, 1);
        else this.app.ask(p.peer, u, this.label(p));
      }
    for (const p of this.guests()) {
      const q = p.presence.q;
      if (!Array.isArray(q) || p.presence.need) continue;
      let a = this.ack[p.peer] || 0;
      for (const e of q)
        if (Array.isArray(e) && num(e[0]) > a) {
          a = num(e[0]);
          if (typeof e[1] === 'string' && W.O.has(p.peer)) W.exec(p.peer, e[1], e.slice(2));
        }
      this.ack[p.peer] = a;
    }
    for (const k in this.ack) if (!this.guests().some((p) => p.peer === k)) delete this.ack[k];
  }
  flush(W) {
    for (const p of this.guests())
      if (p.presence.need && !this.jobs.has(p.peer)) {
        const t = JSON.stringify(W.dump(true)),
          a = [];
        for (let i = 0; i < t.length; i += PART) a.push(t.slice(i, i + PART));
        this.jobs.set(p.peer, { id: Date.now() % 1e9, a, i: 0, l: 0 });
        this.ack[p.peer] = 0;
      }
    for (const [k, j] of this.jobs) {
      const p = this.guests().find((q) => q.peer === k);
      if (!p || !p.presence.need) {
        this.jobs.delete(k);
        if (p) this.app.toast(this.label(p) + _t(' dołącza do gry.'));
        continue;
      }
      for (let r = 0; r < 2; r++) {
        this.emit('s', { to: k, id: j.id, i: j.i, n: j.a.length, d: j.a[j.i] });
        j.i++;
        if (j.i >= j.a.length) {
          j.i = 0;
          if (++j.l > 6) this.jobs.delete(k);
          break;
        }
      }
    }
    if (!this.guests().length) {
      W.dc.clear();
      W.ch = {};
      W.out.length = 0;
      return;
    }
    const now = W.t,
      d = {},
      ks = [...W.dc];
    W.dc.clear();
    if (ks.length) this.again.push([now + 1.5, ks]);
    while (this.again.length && this.again[0][0] < now) ks.push(...this.again.shift()[1]); // każda zmiana leci dwa razy
    this.roll += 0.16;
    if (this.roll > 0.6 && ks.length < 20) {
      this.roll = 0;
      const all = [...W.C.keys()];
      this.ri = (this.ri || 0) % Math.max(1, all.length);
      ks.push(...all.slice(this.ri, this.ri + 24));
      this.ri += 24;
    }
    const full = now - this.ts > 4;
    if (full) this.ts = now;
    const c = W.ch;
    W.ch = {};
    if (c.s || full) {
      d.s = {};
      for (const k of ST) d.s[k] = W.s[k];
    }
    if (c.b || full) d.b = W.s.bld;
    if (c.i || full)
      d.i = W.s.items.map((e) => ({ i: e.i, k: e.k, ...(e.n > 1 ? { n: e.n } : {}), x: +e.x.toFixed(2), z: +e.z.toFixed(2) }));
    if (c.p || full) d.p = W.s.pal;
    if (c.a || full) d.a = W.s.ani.map((a) => W.aniData(a, 1));
    if (c.v || full) d.v = W.vehData(1);
    if (c.g || full) d.g = W.bagData(1);
    if (c.h) d.h = [W.ship.st, +W.ship.t.toFixed(3), W.ship.q];
    if (W.out.length) d.f = W.out.splice(0, 12);
    if (c.p) W.syncPals();
    {
      // geny i numery się nie zmieniają: idą raz, a potem po kilka na zapas
      const G = (this.gs ||= new Map()),
        l = W.s.ani,
        e = [];
      if (this.gw !== W) {
        this.gw = W;
        G.clear();
      }
      for (const a of l)
        if (a.d && G.get(a.i) !== (a.u || '-') && e.length < 24) {
          G.set(a.i, a.u || '-');
          e.push([a.i, a.d, a.u]);
        }
      if (full && l.length)
        for (let i = 0; i < 6; i++) {
          const a = l[(this.gi = ((this.gi || 0) + 1) % l.length)];
          if (a.d) e.push([a.i, a.d, a.u]);
        }
      if (e.length) this.emit('w', { e });
    }
    const uni = [...new Set(ks)].map((k) => {
      const [x, z] = k.split(',').map(Number);
      return [x, z, W.cell(x, z)];
    });
    let cur = [],
      len = 0;
    const send = (o) => {
      if (Object.keys(o).length) this.emit('w', o);
    };
    if (c.d || full) send({ d: W.dockData(), ro: W.ro });
    for (const e of uni) {
      const l = JSON.stringify(e).length + 1;
      if (len + l > 3000) {
        send({ c: cur });
        cur = [];
        len = 0;
      }
      cur.push(e);
      len += l;
    }
    if (cur.length) send({ c: cur });
    let o = {},
      L = 0;
    for (const k of ['s', 'b', 'i', 'p', 'h', 'f', 'v', 'g', 'a'])
      if (d[k]) {
        const l = JSON.stringify(d[k]).length;
        if (k === 'a' && l > 3000) {
          this.big(d.a);
          continue;
        }
        if (L + l > 3000) {
          send(o);
          o = {};
          L = 0;
        }
        o[k] = d[k];
        L += l;
      }
    send(o);
  }
  big(a) {
    this.ab = (this.ab || 0) + 1;
    for (let i = 0; i < a.length; i += 20) this.emit('w', { a2: [this.ab, i, a.length, a.slice(i, i + 20)] });
  }
}
{
  const { constructor: _, ...d } = Object.getOwnPropertyDescriptors(AutoRooms.prototype);
  Object.defineProperties(Net.prototype, d);
}
