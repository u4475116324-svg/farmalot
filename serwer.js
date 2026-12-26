// Farmalot: mały serwer do gry na własnym urządzeniu. Nie wymaga żadnych dodatkowych pakietów, tylko Node.js 18 lub nowszy.
// Uruchomienie: node serwer.js [port]
'use strict';
const http = require('http'),
  fs = require('fs'),
  path = require('path'),
  os = require('os'),
  crypto = require('crypto');
const PORT = Number(process.argv[2] || process.env.PORT || 8080),
  DIR = __dirname,
  SAVE = path.join(DIR, 'zapis.json'),
  COPY = path.join(DIR, 'zapis-kopia.json'),
  MAX = 3e6,
  SEATS = 12;

const addresses = () =>
  Object.values(os.networkInterfaces())
    .flat()
    .filter((a) => a && !a.internal && (a.family === 'IPv4' || a.family === 4) && !a.address.startsWith('169.254.'))
    .map((a) => `http://${a.address}:${PORT}`);
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.txt': 'text/plain; charset=utf-8' };
const page = () => fs.readFileSync(path.join(DIR, 'index.html'), 'utf8').replace('<head>', '<head><script>window.KEPA_SERWER=1</script>');
const file = (url) => {
  if (!/^\/(?:config\.js|lib\/[\w.-]+|js\/(?:[\w-]+\/)?[\w.-]+)$/.test(url) || url.includes('..')) return null;
  const f = path.join(DIR, url.slice(1));
  return TYPES[path.extname(f)] && fs.existsSync(f) ? f : null;
};

const server = http.createServer((q, r) => {
  const url = q.url.split('?')[0],
    send = (c, t, b) => {
      r.writeHead(c, { 'Content-Type': t, 'Cache-Control': 'no-store' });
      r.end(b);
    };
  try {
    if (q.method === 'GET' && (url === '/' || url === '/index.html')) return send(200, 'text/html; charset=utf-8', page());
    const f = q.method === 'GET' && file(url);
    if (f) return send(200, TYPES[path.extname(f)], fs.readFileSync(f));
    if (q.method === 'GET' && url === '/zapis.json')
      return fs.existsSync(SAVE) ? send(200, 'application/json; charset=utf-8', fs.readFileSync(SAVE)) : send(404, 'text/plain', 'brak');
    if (q.method === 'POST' && url === '/zapis') {
      if (q.headers.origin && new URL(q.headers.origin).host !== q.headers.host) return send(403, 'text/plain', 'obca strona');
      const a = [];
      let n = 0;
      q.on('data', (d) => {
        n += d.length;
        if (n > MAX) q.destroy();
        else a.push(d);
      });
      q.on('end', () => {
        try {
          const t = Buffer.concat(a).toString('utf8'),
            s = JSON.parse(t);
          if (s.v !== 3 || !Array.isArray(s.cells)) throw new Error('zły zapis');
          fs.writeFileSync(SAVE + '.tmp', t);
          if (fs.existsSync(SAVE) && (!fs.existsSync(COPY) || Date.now() - fs.statSync(COPY).mtimeMs > 6e5)) fs.copyFileSync(SAVE, COPY);
          fs.renameSync(SAVE + '.tmp', SAVE);
          send(204, 'text/plain', '');
        } catch (e) {
          send(400, 'text/plain', 'zły zapis');
        }
      });
      return;
    }
    send(404, 'text/plain; charset=utf-8', 'Nie ma takiej strony.');
  } catch (e) {
    send(500, 'text/plain; charset=utf-8', 'Błąd serwera: ' + e.message);
  }
});

/* ---------- pokój graczy przez WebSocket (RFC 6455, bez bibliotek) ---------- */
const room = new Map(); // id -> { sock, d }
function frame(text) {
  const b = Buffer.from(text),
    n = b.length;
  let h;
  if (n < 126) h = Buffer.from([0x81, n]);
  else if (n < 65536) {
    h = Buffer.alloc(4);
    h[0] = 0x81;
    h[1] = 126;
    h.writeUInt16BE(n, 2);
  } else {
    h = Buffer.alloc(10);
    h[0] = 0x81;
    h[1] = 127;
    h.writeBigUInt64BE(BigInt(n), 2);
  }
  return Buffer.concat([h, b]);
}
const tell = (o, but) => {
  const f = frame(JSON.stringify(o));
  for (const [id, p] of room) if (id !== but && p.sock.writableLength < 4e6) p.sock.write(f);
};
server.on('upgrade', (q, sock) => {
  let foreign = false;
  try {
    foreign = !!q.headers.origin && new URL(q.headers.origin).host !== q.headers.host;
  } catch (e) {
    foreign = true;
  }
  const key = q.headers['sec-websocket-key'];
  if (q.url !== '/ws' || !key || foreign || room.size >= SEATS) {
    sock.destroy();
    return;
  }
  sock.write(
    'HTTP/1.1 101 Switching Protocols\r\nUpgrade: websocket\r\nConnection: Upgrade\r\nSec-WebSocket-Accept: ' +
      crypto
        .createHash('sha1')
        .update(key + '258EAFA5-E914-47DA-95CA-C5AB0DC85B11')
        .digest('base64') +
      '\r\n\r\n',
  );
  sock.setNoDelay(true);
  let id = null,
    buf = Buffer.alloc(0),
    parts = [],
    seen = Date.now(),
    gone = false;
  const bye = () => {
    if (gone) return;
    gone = true;
    clearInterval(tick);
    if (id && room.get(id) && room.get(id).sock === sock) {
      room.delete(id);
      tell({ k: 'bye', id });
      console.log(`Gracz wyszedł. Zostało: ${room.size}`);
    }
    sock.destroy();
  };
  const tick = setInterval(() => {
    if (Date.now() - seen > 25000) return bye();
    sock.write(Buffer.from([0x89, 0]));
  }, 8000);
  const got = (t) => {
    let m;
    try {
      m = JSON.parse(t);
    } catch (e) {
      return;
    }
    if (m.k === 'hi' && !id) {
      const w = typeof m.id === 'string' && /^[a-z0-9]{6,20}$/.test(m.id) && !room.has(m.id) ? m.id : crypto.randomBytes(6).toString('hex');
      id = w;
      const peers = {};
      for (const [k, p] of room) peers[k] = p.d;
      room.set(id, { sock, d: {} });
      sock.write(frame(JSON.stringify({ k: 'hi', id, peers, addr: addresses() })));
      console.log(`Gracz dołączył. Razem: ${room.size}`);
      return;
    }
    if (!id) return;
    if (m.k === 'p' && m.d && typeof m.d === 'object') {
      room.get(id).d = m.d;
      tell({ k: 'p', id, d: m.d }, id);
    } else if (m.k === 'e' && typeof m.t === 'string') tell({ k: 'e', id, t: m.t.slice(0, 40), d: m.d }, id);
  };
  sock.on('data', (d) => {
    seen = Date.now();
    buf = buf.length ? Buffer.concat([buf, d]) : d;
    while (buf.length >= 2) {
      const op = buf[0] & 15,
        fin = buf[0] & 128,
        mask = buf[1] & 128;
      let n = buf[1] & 127,
        o = 2;
      if (n === 126) {
        if (buf.length < 4) return;
        n = buf.readUInt16BE(2);
        o = 4;
      } else if (n === 127) {
        if (buf.length < 10) return;
        n = Number(buf.readBigUInt64BE(2));
        o = 10;
      }
      if (!mask || n > MAX) return bye();
      if (buf.length < o + 4 + n) return;
      const k = buf.subarray(o, o + 4),
        b = Buffer.from(buf.subarray(o + 4, o + 4 + n));
      for (let i = 0; i < n; i++) b[i] ^= k[i & 3];
      buf = buf.subarray(o + 4 + n);
      if (op === 8) return bye();
      if (op === 9) {
        sock.write(Buffer.concat([Buffer.from([0x8a, Math.min(125, n)]), b.subarray(0, 125)]));
        continue;
      }
      if (op === 10) continue;
      parts.push(b);
      if (fin) {
        const t = Buffer.concat(parts).toString('utf8');
        parts = [];
        got(t);
      }
    }
  });
  sock.on('close', bye);
  sock.on('error', bye);
});
server.on('error', (e) => {
  console.error(
    e.code === 'EADDRINUSE' ? `Port ${PORT} jest zajęty. Uruchom z innym numerem, np.: node serwer.js 8090` : 'Błąd: ' + e.message,
  );
  process.exit(1);
});
server.listen(PORT, () => {
  console.log(`\n  Farmalot działa.\n\n  Na tym urządzeniu:            http://localhost:${PORT}`);
  for (const a of addresses()) console.log('  Dla znajomych w tej sieci:    ' + a);
  console.log('\n  Zapis gry: zapis.json obok tego pliku. Zakończenie: Ctrl+C\n');
});
