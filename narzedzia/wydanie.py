#!/usr/bin/env python3
"""Przygotowuje wydanie gry: numer wersji wszędzie, importmap i klucz testowy.

  python3 narzedzia/wydanie.py 0.12.0               wydanie testowe, losuje NOWY klucz tylko dla tej wersji
  python3 narzedzia/wydanie.py 0.12.0 --bez-klucza  zmienia numery, klucza nie rusza
  python3 narzedzia/wydanie.py 1.0.0 --komercyjne   wydanie komercyjne: BEZ klucza, okno klucza znika z gry

Klucz wypisuje się tylko na ekranie. Do repozytorium trafia sam skrót SHA-256. Nie wklejaj klucza do commitów.
"""
import hashlib, json, pathlib, re, secrets, sys

ROOT = pathlib.Path(__file__).resolve().parent.parent
ZNAKI = '23456789ABCDEFGHJKLMNPQRSTUVWXYZ'


def podmien(plik, pary):
    p = ROOT / plik
    s = p.read_text()
    for wzor, nowe in pary:
        s, n = re.subn(wzor, lambda m: nowe, s, flags=re.S)
        if not n:
            sys.exit(f'{plik}: nie znaleziono {wzor}')
    p.write_text(s)


def main():
    args = [a for a in sys.argv[1:] if not a.startswith('--')]
    if len(args) != 1 or not re.fullmatch(r'\d+\.\d+\.\d+', args[0]):
        sys.exit(__doc__)
    v, komercyjne = args[0], '--komercyjne' in sys.argv
    mapa = {'three': './lib/three.module.min.js?v=170', './lib/trystero.js': f'./lib/trystero.js?v={v}'}
    for f in sorted((ROOT / 'js').rglob('*.js')):
        sciezka = f.relative_to(ROOT).as_posix()
        if sciezka != 'js/main.js':
            mapa['./' + sciezka] = f'./{sciezka}?v={v}'
    podmien('index.html', [
        (r'<script type="importmap">.*?</script>', '<script type="importmap">' + json.dumps({'imports': mapa}, separators=(',', ':')) + '</script>'),
        (r'src="js/main\.js[^"]*"', f'src="js/main.js?v={v}"'),
        (r'src="config\.js[^"]*"', f'src="config.js?v={v}"'),
        (r'<small>[\d.]+, menu', f'<small>{v}, menu'),
        (r'prototyp [\d.]+<', f'prototyp {v}<'),
    ])
    podmien('js/main.js', [(r"const VER = '[\d.]+'", f"const VER = '{v}'")])
    (ROOT / 'wersja.txt').write_text(v + '\n')
    if komercyjne or '--bez-klucza' not in sys.argv:
        klucz = '' if komercyjne else ''.join(secrets.choice(ZNAKI) for _ in range(16))
        skrot = hashlib.sha256(klucz.encode()).hexdigest() if klucz else ''
        podmien('js/testowe/klucz.js', [(r"export const SKROT = '[0-9a-f]*';|export const SKROT =\s*'[0-9a-f]*';", f"export const SKROT = '{skrot}';")])
        print('klucz testowy:', '-'.join(klucz[i:i + 4] for i in range(0, 16, 4)) if klucz else 'BRAK (wydanie komercyjne)')
    print('wersja', v)


main()
