#!/bin/sh
# Uruchamia testy w Chrome bez okna. Potrzebne: python3 z playwright, node z pakietem ws, Google Chrome.
#   testy/uruchom.sh              wszystkie
#   testy/uruchom.sh lapanie      wybrany
cd "$(dirname "$0")" || exit 1
mkdir -p obrazy
python3 -m http.server 8099 -d .. >/dev/null 2>&1 & WWW=$!
node pomoc/przekaznik.js >/dev/null 2>&1 & NET=$!
trap 'kill $WWW $NET 2>/dev/null' EXIT
sleep 1
for t in ${@:-*.py}; do t=${t%.py}; echo "== $t"; timeout 300 python3 "$t.py" 2>&1 | cut -c1-240; done
