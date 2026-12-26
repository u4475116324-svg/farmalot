// Pokój na własnym serwerze: te same wywołania co pokój strony w Claude, tylko przez WebSocket.
export function wsRoom(url) {
  const peers = new Map(),
    on = {},
    cbs = [],
    pres = {};
  let ws = null,
    id = null,
    snap = [],
    ok = false,
    tm = 0,
    addr = [];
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
    out = (o) => {
      if (ws && ws.readyState === 1 && ws.bufferedAmount < 400000) ws.send(JSON.stringify(o));
    };
  const push = () => {
    if (tm) return;
    tm = setTimeout(() => {
      tm = 0;
      out({ k: 'p', d: pres });
    }, 33);
  };
  const open = () => {
    ws = new WebSocket(url);
    ws.onopen = () => out({ k: 'hi', id });
    ws.onclose = () => {
      ok = false;
      for (const p of [...peers.keys()]) if (p !== id) peers.delete(p);
      fire();
      setTimeout(open, 1500);
    };
    ws.onmessage = (e) => {
      let m;
      try {
        m = JSON.parse(e.data);
      } catch (_) {
        return;
      }
      if (m.k === 'hi') {
        id = m.id;
        addr = m.addr || [];
        ok = true;
        peers.clear();
        for (const [p, d] of Object.entries(m.peers)) peers.set(p, mk(p, d));
        peers.set(id, mk(id, { ...pres }));
        fire();
        push();
      } else if (m.k === 'p') {
        peers.set(m.id, mk(m.id, m.d));
        fire();
      } else if (m.k === 'bye') {
        peers.delete(m.id);
        fire();
      } else if (m.k === 'e')
        for (const f of on[m.t] || []) f({ topic: m.t, data: m.d, peer: m.id, isMe: false, sameTab: false, kind: 'viewer', guest: false });
    };
  };
  open();
  return {
    own: true,
    addr: () => addr,
    connected: () => ok,
    peers: () => snap,
    async emit(t, d) {
      out({ k: 'e', t, d });
    },
    on(t, f) {
      (on[t] ||= []).push(f);
      return () => {};
    },
    async presence(p) {
      for (const [k, v] of Object.entries(p))
        if (v === null) delete pres[k];
        else pres[k] = v;
      if (id) {
        peers.set(id, mk(id, { ...pres }));
        fire();
      }
      push();
    },
    onPeers(f) {
      cbs.push(f);
      return () => {};
    },
  };
}
