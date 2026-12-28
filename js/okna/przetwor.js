// Okno stanowiska: przepisy, składniki i to, co jest w środku.
import { GOODS } from '../dane/data.js';
import { PARTS } from '../dane/parts.js';
import { RECIPES, STATIONS } from '../dane/przepisy.js';
import { canMake, needText } from '../gra/przetwory.js';
import { _t } from '../jezyk/t.js';

const big = (t) => t[0].toUpperCase() + t.slice(1);
export function przetwor({ $, el, row, pic, icons, world, close }) {
  let at = null,
    was = '';
  const self = (cell) => {
    if (cell) {
      at = cell;
      was = '';
    }
    const W = world(),
      p = W.isGame && at && W.station(...at);
    if (!p) return close();
    const m = W.me.G.position;
    if (Math.hypot(m.x - at[0] - 0.5, m.z - at[1] - 0.5) > 4) return close();
    const S = STATIONS[p.t],
      l = Object.entries(RECIPES).filter((e) => e[1].st === p.t),
      goods = W.v.goods,
      busy = p.bn > 0 || p.rd > 0,
      key = JSON.stringify([at, p.rk, p.bn, p.rd, Math.floor((p.pr || 0) * 20), goods, S.wood && (W.v.mat.wood || 0)]);
    if (key === was) return;
    was = key;
    icons(l.map((e) => 'G:' + e[0]));
    $('przH').textContent = PARTS[p.t].n;
    const out = [],
      say = (t, c) => out.push(el('p', c || '', t));
    if (busy) {
      const r = RECIPES[p.rk];
      say(
        [
          p.bn > 0
            ? S.wait
              ? _t`W środku: ${GOODS[p.rk].n} ${p.bn * r.n}, gotowe w ${Math.floor((p.pr || 0) * 100)}%.`
              : _t`W środku: porcje do zrobienia ${p.bn}, ${GOODS[p.rk].n}.`
            : '',
          p.rd > 0 ? _t`Gotowe: ${GOODS[p.rk].n} ${p.rd}.` : '',
        ]
          .filter(Boolean)
          .join(' '),
      );
      const o = el('div', 'opts');
      if (p.rd > 0) {
        const b = el('button', '', _t('Odbierz'));
        b.onclick = () => {
          W.send('fetch', ...at);
          close();
        };
        o.append(b);
      }
      if (p.bn > 0) {
        const b = el('button', '', _t('Wyjmij składniki'));
        b.onclick = () => W.send('unbrew', ...at);
        o.append(b);
      }
      out.push(o);
    } else say(PARTS[p.t].d);
    for (const [k, r] of l) {
      const max = Math.min(canMake(goods, k), S.cap - (p.bn || 0)),
        lock = busy && (S.wait || p.rk !== k),
        no = S.wood && !(W.v.mat.wood > 0),
        box = el('div', 'step2');
      for (const n of max > 1 ? [1, max] : [1]) {
        const b = el('button', 'one1', _t`Zrób ${n * r.n}`);
        b.disabled = !(max > 0) || lock || !!no;
        b.onclick = () => {
          close();
          W.brewNow(...at, k, n);
        };
        box.append(b);
      }
      const v = GOODS[k].v * r.n,
        c = Object.entries(r.i).reduce((s, [g, n]) => s + GOODS[g].v * n, 0);
      out.push(
        row(
          pic('G:' + k),
          `${big(GOODS[k].n)}${goods[k] ? _t`, masz ${goods[k]}` : ''}`,
          _t`Warte ${v}, składniki ${c}.`,
          el('em', '', needText(r, goods).join(', ')),
          box,
        ),
      );
    }
    if (S.wood) say(_t`Jedno rozpalenie zużywa kawałek drewna, bez względu na liczbę porcji. Masz ${W.v.mat.wood || 0}.`, 'mut');
    if (!S.wait) say(_t('Doprowadź kabel z prądem, a będzie pracować samo.'), 'mut');
    $('przL').replaceChildren(...out);
  };
  return self;
}
