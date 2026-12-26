// Pokoje przez internet bez serwera: przeglądarki łączą się bezpośrednio (WebRTC, biblioteka Trystero).
// Publiczne przekaźniki służą tylko do poznania się graczy; dane gry przez nie nie przechodzą.
const CFG = () => window.FARMALOT || {};
export const slug = (t) =>
  String(t)
    .toLowerCase()
    .replace(/ł/g, 'l')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 32);
export const canP2p = () =>
  !!CFG().pokoje && typeof RTCPeerConnection === 'function' && window.isSecureContext && /^https?:$/.test(location.protocol);

const opts = (extra) => ({
  appId: CFG().idGry || 'farmalot',
  turnConfig: CFG().turn || [],
  identity: 'none',
  ...(CFG().relays ? { relayConfig: { urls: CFG().relays, redundancy: CFG().relays.length } } : { relayConfig: { redundancy: 6 } }),
  ...extra,
});

export async function p2pRoom(name, { pass, max, host, onFail }) {
  const { joinRoom } = await import('../../lib/trystero.js'),
    raw = joinRoom(opts({ ...(pass ? { password: pass } : {}), maxUsers: max || CFG().maksGraczy || 8 }), 'pokoj-' + slug(name));
  const peers = new Map(),
    rel = new Map(),
    on = {},
    cbs = [];
  let pres = {},
    id = null,
    snap = [],
    tm = 0,
    dead = false,
    sent = 0,
    beat = 0;
  raw.onError((e) => {
    if (!dead) onFail && onFail(e.code);
  });
  id = (await raw.getSelf()).peerId;
  const P = raw.makeAction('p'),
    E = raw.makeAction('e'),
    R = raw.makeAction('r');
  const mk = (p, d) =>
    Object.freeze({
      peer: p,
      by: null,
      isMe: p === id,
      sameTab: p === id,
      kind: 'viewer',
      guest: false,
      presence: Object.freeze(d || {}),
      updatedAt: Date.now(),
    });
  const fire = () => {
      snap = Object.freeze([...peers.values()]);
      for (const f of cbs) f({ peers: snap, joined: [], left: [], updated: [] });
    },
    put = (p, d) => {
      peers.set(p, mk(p, d));
      fire();
    };
  const seen = () => Object.keys(raw.getPeers()),
    send = (a, d, target) => {
      sent += JSON.stringify(d).length * (target ? 1 : Math.max(1, seen().length));
      a.send(d, target ? { target } : undefined).catch(() => {});
    };
  const push = () => {
    if (tm || dead) return;
    tm = setTimeout(() => {
      tm = 0;
      beat = Date.now();
      if (!dead && seen().length) send(P, { ...pres, vis: seen() });
    }, 33);
  };
  P.onMessage((d, c) => {
    if (d && typeof d === 'object') {
      rel.delete(c.peerId);
      put(c.peerId, d);
    }
  });
  E.onMessage((m, c) => {
    if (m)
      for (const f of on[m.t] || [])
        f({ topic: m.t, data: m.d, peer: c.peerId, isMe: false, sameTab: false, kind: 'viewer', guest: false });
  });
  R.onMessage((l, c) => {
    const h = peers.get(c.peerId);
    if (!h || h.presence.m !== 'h' || !Array.isArray(l)) return;
    const now = Date.now();
    for (const [p, d] of l)
      if (typeof p === 'string' && p !== id && !raw.getPeers()[p]) {
        rel.set(p, now);
        peers.set(p, mk(p, d));
      }
    fire();
  });
  raw.onPeerJoin((c) => {
    if (!peers.has(c.peerId)) put(c.peerId, {});
    send(P, { ...pres, vis: seen() }, c.peerId);
  });
  raw.onPeerLeave((c) => {
    peers.delete(c.peerId);
    fire();
  });
  put(id, {});
  // dwóch gości czasem nie może połączyć się ze sobą, choć obaj widzą gospodarza: wtedy gospodarz podaje ich pozycje dalej
  const tick = setInterval(() => {
    const now = Date.now();
    if (now - beat > 2500) push();
    for (const [p, v] of peers)
      if (p !== id && now - v.updatedAt > 8000) {
        peers.delete(p);
        fire();
      } // cisza przez 8 s: gracz zniknął
    for (const [p, t] of rel)
      if (now - t > 4000) {
        rel.delete(p);
        if (!raw.getPeers()[p]) {
          peers.delete(p);
          fire();
        }
      }
    if (!host) return;
    const g = seen().filter((p) => peers.has(p));
    for (const a of g) {
      const vis = peers.get(a).presence.vis;
      if (!Array.isArray(vis)) continue;
      const l = g
        .filter((b) => b !== a && !vis.includes(b))
        .map((b) => {
          const { q, vis: v, ...d } = peers.get(b).presence;
          return [b, d];
        });
      if (l.length) send(R, l, a);
    }
  }, 140);
  return {
    p2p: true,
    name,
    connected: () => !dead,
    peers: () => snap,
    bytes: () => sent,
    async emit(t, d) {
      send(E, { t, d }, d && d.to);
    },
    on(t, f) {
      (on[t] ||= []).push(f);
      return () => {};
    },
    async presence(p) {
      pres = { ...pres };
      for (const [k, v] of Object.entries(p))
        if (v === null) delete pres[k];
        else pres[k] = v;
      put(id, pres);
      push();
    },
    onPeers(f) {
      cbs.push(f);
      return () => {};
    },
    async leave() {
      if (dead) return;
      dead = true;
      clearInterval(tick);
      clearTimeout(tm);
      await raw.leave().catch(() => {});
    },
  };
}

// lista pokoi: gospodarze, którzy się na to zgodzili, ogłaszają tu nazwę i liczbę graczy
let lob = null;
export async function lobby(onList) {
  if (lob) {
    lob.f = onList;
    onList(lob.list());
    return lob;
  }
  const { joinRoom } = await import('../../lib/trystero.js'),
    raw = joinRoom(opts({}), 'lista-pokoi'),
    A = raw.makeAction('l'),
    m = new Map();
  let mine = null;
  const list = () => [...m.values()].filter((r) => Date.now() - r.at < 15000),
    tell = (t) => mine && A.send(mine, t ? { target: t } : undefined).catch(() => {});
  A.onMessage((d, c) => {
    if (!d || typeof d.n !== 'string') m.delete(c.peerId);
    else
      m.set(c.peerId, {
        n: d.n.slice(0, 24),
        lock: !!d.lock,
        now: d.now | 0,
        max: d.max | 0,
        who: String(d.who || '').slice(0, 14),
        at: Date.now(),
      });
    lob && lob.f(list());
  });
  raw.onPeerJoin((c) => tell(c.peerId));
  raw.onPeerLeave((c) => {
    m.delete(c.peerId);
    lob && lob.f(list());
  });
  const t = setInterval(() => {
    tell();
    lob && lob.f(list());
  }, 5000);
  lob = {
    f: onList,
    list,
    show(r) {
      mine = r;
      if (r) tell();
      else A.send({}).catch(() => {});
    },
    async close() {
      clearInterval(t);
      lob = null;
      await raw.leave().catch(() => {});
    },
  };
  return lob;
}
