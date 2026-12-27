#!/usr/bin/env python3
"""Sprawdza tłumaczenia: czy każdy tekst z _t(...) ma wpis w js/jezyk/en.js i czy w kodzie nie ma polskich napisów bez _t."""
import json, pathlib, re, sys

R = pathlib.Path(__file__).resolve().parent.parent / 'js'
en = {}
for l in (R / 'jezyk/en.js').read_text(encoding='utf-8').split('\n'):
    m = re.match(r'  ("(?:[^"\\]|\\.)*"): ("(?:[^"\\]|\\.)*"),$', l)
    if m:
        en[json.loads(m[1])] = json.loads(m[2])
bad = 0


def tpl(s, i):
    """klucz szablonu zaczynającego się po znaku ` na pozycji i"""
    k, n = '', 0
    while s[i] != '`':
        if s[i] == '\\':
            k += {'n': '\n'}.get(s[i + 1], s[i + 1])
            i += 2
        elif s.startswith('${', i):
            d, i = 1, i + 2
            while d:
                if s[i] == '`':
                    i = tpl(s, i + 1)[1]
                d += {'{': 1, '}': -1}.get(s[i], 0)
                i += 1
            k += '{%d}' % n
            n += 1
        else:
            k += s[i]
            i += 1
    return k, i


used = set()
for p in sorted(R.rglob('*.js')):
    if p.parent.name == 'jezyk' or p.name == 'scenes.js':
        continue
    s = p.read_text(encoding='utf-8')
    for m in re.finditer(r"_t\(\s*'((?:[^'\\]|\\.)*)',?\s*\)", s):
        used.add((m[1].replace("\\'", "'").replace('\\n', '\n'), f'{p.name}:{s[:m.start()].count(chr(10)) + 1}'))
    for m in re.finditer(r'_t`', s):
        used.add((tpl(s, m.end())[0], f'{p.name}:{s[:m.start()].count(chr(10)) + 1}'))
    # podejrzane: polskie litery w napisie, przed którym nie ma _t( (nazwy używane tylko w kodzie są w porządku)
    for m in re.finditer(r"^\s*'((?:[^'\\\n]|\\.)*[ąćęłńóśźż](?:[^'\\\n]|\\.)*)'", s, re.M):
        if not s[: m.start()].rstrip().endswith('_t('):
            print(f'bez _t?  {p.name}:{s[:m.start()].count(chr(10)) + 2}  {m[1][:90]}')
for k, w in sorted(used, key=lambda q: q[1]):
    if k not in en:
        print(f'brak tłumaczenia  {w}  {k[:110]!r}')
        bad = 1
for k, v in en.items():
    if sorted(set(re.findall(r'\{\d+\}', k))) != sorted(set(re.findall(r'\{\d+\}', v))):
        print('inne wstawki:', k)
        bad = 1
print(f'{len(used)} miejsc, {len(en)} tłumaczeń')
sys.exit(bad)
