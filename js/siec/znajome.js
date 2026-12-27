// Pokoje, które gra pamięta: gdzie już grałem (z samodołączaniem) i mój pokój otwierany sam przy starcie.
// Wszystko leży tylko w tej przeglądarce. Metody Net poniżej trafiają do klasy Net (patrz net.js).
import { slug } from './room-p2p.js';
import { slot } from '../gra/dock.js';
import { _t } from '../jezyk/t.js';

const LIST = 'farmalot-znajome',
  HOST = 'farmalot-autopokoj',
  MAX = 12;
const read = (k, d) => {
    try {
      return JSON.parse(localStorage.getItem(k)) || d;
    } catch (e) {
      return d;
    }
  },
  write = (k, v) => {
    try {
      v ? localStorage.setItem(k, JSON.stringify(v)) : localStorage.removeItem(k);
    } catch (e) {
      /* prywatne okno: zapamięta tylko do zamknięcia */
    }
  };
const tidy = (l) => (Array.isArray(l) ? l : []).filter((r) => r && typeof r.n === 'string' && slug(r.n).length >= 3).slice(0, MAX);

export const known = {
  l: tidy(read(LIST, [])),
  get: (n) => known.l.find((r) => slug(r.n) === slug(n)),
  // zapamiętuje pokój po udanym dołączeniu, najświeższy na początku
  add(n, p, r, who) {
    const o = known.get(n) || { a: 0 };
    Object.assign(o, { n, p: p || '', r, t: Date.now() }, who ? { who } : {});
    known.l = tidy([o, ...known.l.filter((q) => q !== o)]);
    write(LIST, known.l);
    return o;
  },
  auto(n, on) {
    const o = known.get(n);
    if (o) o.a = on ? 1 : 0;
    write(LIST, known.l);
  },
  drop(n) {
    known.l = known.l.filter((r) => slug(r.n) !== slug(n));
    write(LIST, known.l);
  },
};
export const mine = {
  o: read(HOST, null),
  set(o) {
    mine.o = o;
    write(HOST, o);
  },
  // pokój należy do jednej wyspy: na innej nie otworzy się sam
  here: () => !!mine.o && !!mine.o.n && (mine.o.s || 1) === slot.cur,
};

const nap = (ms) => new Promise((r) => setTimeout(r, ms));
export class AutoRooms {
  autoList() {
    return known.l.filter((r) => r.a && !(this.skip && this.skip.has(slug(r.n))));
  }
  // start gry i powrót na swoją wyspę: najpierw zagląda do znajomych, a gdy nikt nie gra, otwiera własny pokój
  async autoStart() {
    if (this.state !== 'rooms' || this.mode || this.trying || this.auto || this.lk) return;
    const id = (this.lk = Date.now() + Math.random()),
      host = () => mine.here() && !this.noHost;
    if (!this.autoList().length && !host()) return (this.lk = 0);
    for (let round = 0; this.lk === id && !this.mode; round++) {
      if (!document.hidden)
        for (const k of this.autoList()) {
          await this.peek(k, round ? 9 : 12);
          if (this.lk !== id || this.mode) break;
        }
      if (this.lk !== id || this.mode) break;
      if (host()) {
        const k = mine.o;
        await this.dp;
        if (this.lk !== id || this.mode) break;
        this.lk = 0;
        this.app.toast(_t`Otwieram twój pokój „${k.n}”. Znajomi mogą dołączać.`);
        return this.openRoom(k.n, k.p || '', k.max || 4, !!k.l);
      }
      if (!this.autoList().length) break;
      await nap(40000);
    }
    if (this.lk === id) this.lk = 0;
    this.app.netUi();
  }
  // zagląda do jednego pokoju i dołącza, jeśli gospodarz gra
  async peek(k, sec) {
    this.role = k.r || 'r';
    await this.joinRoom(k.n, k.p, 2, sec);
  }
  // przerywa zaglądanie, bo gracz sam coś wybrał
  async calm() {
    if (!this.lk) return;
    this.lk = 0;
    if (this.trying) this.quit('');
    await this.dp;
  }
  // teraz nie: do końca tej gry nie dołącza sam do tego pokoju
  skipRoom(n) {
    (this.skip ||= new Set()).add(slug(n));
  }
}
