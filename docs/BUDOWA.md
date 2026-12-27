# Budowa projektu

Gra to zwykłe moduły JavaScript i Three.js. Nie ma kroku budowania: to, co leży w repo, działa na GitHub Pages.

## Foldery

| Folder | Co zawiera |
| --- | --- |
| `index.html`, `config.js` | ekran gry i ustawienia strony (limit graczy, TURN) |
| `js/main.js` | start, sterowanie, kamera, okna i przyciski |
| `js/dane/` | `data.js` liczby i cenniki, `parts.js` części do stawiania i sklep |
| `js/genetyka/` | `genes.js` geny zwierząt, `plants.js` geny roślin, `badanie.js` cechy, geny i prognoza młodych, `cert.js` numery i podpisy, `odds.js` tabele szans (liczy je `narzedzia/szanse.mjs`) |
| `js/gra/` | zasady i świat gry, patrz niżej |
| `js/grafika/` | `engine.js` światło i materiały, `models.js`, `buildings.js`, `fauna.js`, `vehicles.js` modele, `linka.js` fizyka liny, `scenes.js` podstawa sceny |
| `js/okna/` | większe okna wydzielone z `main.js`: `zwierze.js` badanie zwierzęcia, `stado.js` lista z filtrami dla stada i gabinetu |
| `js/jezyk/` | `t.js`: wykrywanie języka, `_t('tekst')` i `_t\`masz ${n}\``, zdania gospodarza w języku gościa (`pack`, `unpack`); `en.js`: angielski. Nowy tekst: weź w `_t`, dopisz do `en.js`, uruchom `narzedzia/jezyk.py` |
| `js/siec/` | `net.js` gospodarz i goście, `room-p2p.js` pokoje przez internet, `znajome.js` zapamiętane pokoje, dołączanie i otwieranie samo (`autoStart`), `room-ws.js` własny serwer |
| `js/testowe/` | rzeczy tylko dla testów, dziś sam klucz testowy |
| `lib/` | Three.js i Trystero z licencjami |
| `narzedzia/` | wydania i liczenie szans |
| `testy/` | testy w przeglądarce |

## Świat gry (`js/gra/`)

`game.js` to klasa `Game`: teren, siatka i krok gry. Reszta dokłada do niej metody z osobnych plików.

| Plik | Temat |
| --- | --- |
| `polecenia.js` | wszystko, o co prosi gracz (`c_*`); wykonuje tylko gospodarz |
| `gracz.js` | ruch, praca rękami i podpowiedź na dużym przycisku |
| `zwierzeta.js`, `farm.js`, `shelter.js`, `herd.js` | ruch zwierząt; potrzeby, zagrody, rozmnażanie i pojazdy; budynki na noc; rysowanie stada |
| `pastwisko.js` | stan trawy (`s.gr`, kwadraty 4×4 m), zjadanie i odrastanie |
| `potracenia.js` | ucieczka przed pojazdami i potrącenia |
| `ladunki.js` | big bagi, baloty, palety, hałdy; widły i łyżka, taczka, przyczepka, prasa |
| `silos.js` | wywrotka, silos, hurtowy załadunek statku (`s.blk`) |
| `zderzenia.js` | zderzenia pojazdów i przyczep; bryły w `BOX` (`vehicles.js`) |
| `teren.js` | ziemia działek: sąsiednie parcele bez krawędzi, mieszanie kolorów (`toneAt`), układana od nowa po dokupieniu |
| `../grafika/trawa.js` | gęsta trawa: płaskie obrazki kępek przodem do kamery, jedna partia liczona na karcie graficznej |
| `slady.js` | trawa odchylana przez graczy, zwierzęta i pojazdy, wydeptywanie (`wear`, w zapisie `s.tr`) |
| `drzewa.js` | powalanie drzew, leżące pnie (`s.logs`) i rąbanie |
| `auto.js` | przycisk Auto: zbiera ze wszystkich kratek dookoła gracza (`runAuto`, `autoDone`), skleja napisy z jednej rundy |
| `przeswit.js` | krąg prześwitu w budynku zasłaniającym gracza (`runCut`, wycinanie w `cutOf` w engine.js) |
| `sciezki.js` | plan ścieżki, układanie, przyspieszenie (`roadAt`) |
| `instalacje.js` | sieci prądu i wody: kable i rury pod ziemią (`s.nt`: x, z, bity), napięcie i ciśnienie (`simNet`), dane urządzeń w `EL`, podgląd (`viewNet`); wiatr i słońce liczy `time.js` |
| `grunt.js` | wilgoć i błoto (`mudAt`, `soakAt` w `time.js`), grzęźnięcie (`grip`, `v.mk`), żwir i odkopywanie, lina ciągnika (`v.ln`, `viewTow`) |
| `poziomy.js` | poziomy budynków, niszczenie i naprawy (`b.lv`, `b.du`, `b.up`), `roofAt`/`wetAt`: czy i jak bardzo tu pada; korzyści w `LIST` |
| `worki.js` | worki, puste palety (`e`: ile w stosie, `empties()` kładzie nowe), stosy, psucie się na dworze (`SPOIL`), folia i kiszonka |
| `stosy.js` | przepychanie worków, łączenie niepełnych, równe stosy (`rowSpot`, `b.o`), drabina (`ty:"lad"`), stanie na ładunkach (`supLoads`, `loadStops`) |
| `skladowanie.js` | magazyn fizyczny (`c_putsack`, `emptyStores`), leżące worki rysowane jedną partią (`viewSacks`) |
| `magazyn.js` | skrzynie, silos, ciężar torby i przekładanie rzeczy |
| `badania.js` | lupa, gabinet i oko hodowcy |
| `lina.js` | prowadzenie na linie, siodła, przypinanie zwierząt |
| `mechanizmy.js` | taśmy, ramiona, młyn, statek handlowy |
| `budowanie.js`, `zadania.js` | tryb budowania; zadania |
| `dock.js` | wyspy graczy, cumowanie, role |
| `wild.js`, `rzut.js` | wyprawy; celowanie i rzut lassem albo siecią |
| `time.js` | doba, pory roku i pogoda (liczona z zegara, więc nie trzeba jej wysyłać); `TEMPO` spowalnia albo przyspiesza całą przyrodę |
| `zapis.js` | zapis i zmiany od gospodarza |
| `wspolne.js` | małe funkcje wspólne |

## Wydanie

```
python3 narzedzia/wydanie.py 0.13.0
```

Ustawia numer wersji wszędzie i losuje **nowy klucz testowy**, ważny tylko w tej wersji. Klucz wypisuje się na ekranie i nie może trafić do repo: tu leży tylko jego skrót.

### Wersja komercyjna

```
python3 narzedzia/wydanie.py 1.0.0 --komercyjne
```

Przed takim wydaniem sprawdź:

- [ ] wydanie zrobione z `--komercyjne`, więc `SKROT` w `js/testowe/klucz.js` jest pusty i w menu nie ma przycisku **Klucz testowy**
- [ ] żaden nowy klucz nie został wygenerowany
- [ ] najlepiej usuń cały folder `js/testowe/` i jego użycia w `js/main.js` (szukaj `TEST.`)

## Zapis

Wyspy zapisuje i czyta tylko `js/gra/schowek.js`. `f` w każdym obiekcie świata to podpis właściciela wyspy i obiekty z podpisem nie trafiają do zapisu gospodarza, więc nie wolno tam trzymać niczego innego (karma w budynku leży w `b.kr`, patrz `crib`). Pilnuje też listy gotowych budynków (`mend`, `forget`): świadome wczytanie innego stanu musi wołać `forget`, inaczej strażnik dostawi budynki ze starego. `guardHouses` w zapis.js sprawdza listę także w trakcie gry i wpisuje do dziennika chwilę i ostatnie polecenia, gdy budynek zniknie. Nie używaj `localStorage` do wysp nigdzie indziej.

- Zapisuje wyłącznie karta, w której wyspę otwarto ostatnio. Stara karta pokazuje komunikat i nic nie nadpisuje.
- Każdy zapis ma numer `rev` i drugą kopię (`…-kopia`). Przy wczytaniu wygrywa wyższy numer, a przegrany stan trafia do kopii.
- `localStorage` trafia na dysk z opóźnieniem, po dłuższej grze kilkuminutowym. Dlatego każdy zapis idzie też do IndexedDB (półka `teraz`, tryb strict), a `heal()` przed startem gry bierze nowszy z obu. Pilnuje tego `testy/pewny_zapis.py`.
- Kopie są w IndexedDB, do 20 na wyspę, najwyżej co 10 minut oraz przed usunięciem i przywróceniem. Lista jest w menu **Zapis i kopie**.

Pilnuje tego `testy/zapis_wczytanie.py`.

## Wydajność

Cel to 60 klatek na telefonie, czyli najwyżej kilka milisekund pracy procesora na klatkę. Zasady, które to trzymają:

- **Mało rysowań.** Całe zwierzę to jedno rysowanie na gatunek i płeć (`herd.js`): położenia części ciała leżą w teksturze wysyłanej raz na klatkę. Pusty budynek to sklejona bryła (`whole` w `buildings.js`), a osobne ściany pokazują się dopiero, gdy ktoś jest w środku.
- **Osobny materiał dla partii.** `InstancedMesh` dostaje `inst(materiał)` i `instDepth`. Ten sam materiał w partiach i pojedynczo kazałby three.js co klatkę dobierać program.
- **Bez śmieci w pętli.** `key(x, z)` i `un(klucz)` zwracają gotowe napisy i pary. W kodzie wołanym co klatkę nie twórz list, obiektów ani sklejanych napisów bez potrzeby.
- **Strona maluje się tylko po zmianie.** Napisy i widoczność przycisków ustawiaj przez `txt` i `show`, które pomijają powtórki. Każdy przycisk ma własną warstwę (`will-change`), bo wspólna warstwa na cały ekran dawała przycinkę przy każdej zmianie napisu.
- **Ciężkie rzeczy rzadko.** Uprawy przeliczają się po zmianie albo co 1,5 s, zapis co 20 s w wolnej chwili (i zawsze przy wyjściu), drogi zwierząt po jednym budynku na klatkę.

W menu **Test wydajności** (`js/okna/pomiar.js`) przez 90 sekund wyłącza po kolei części gry, zapisuje każdą klatkę i daje plik z logiem. Etap, w którym przycinki znikają, wskazuje winnego. `testy/wydajnosc.py` pilnuje liczby rysowań.

## Testy

`testy/uruchom.sh` uruchamia wszystkie, `testy/uruchom.sh lapanie` jeden. Wypisują przebieg do przeczytania; błąd gry widać jako `ERR`.

Formatowanie kodu: `npx prettier --write "js/**/*.js"`.
