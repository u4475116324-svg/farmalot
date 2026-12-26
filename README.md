# Farmalot

Prototyp gry o uprawie, hodowli i budowaniu gospodarstwa na wyspach. Widok izometryczny, gra solo albo wspólnie, na telefonie i komputerze. Działa w przeglądarce, bez instalacji.

**Zagraj:** https://u4475116324-svg.github.io/farmalot/

## Gra ze znajomymi przez internet

1. Kliknij ikonę dwóch osób u góry i wpisz swoje imię.
2. Gospodarz wybiera **Załóż pokój**, podaje nazwę, hasło (może być puste) i liczbę miejsc.
3. **Skopiuj zaproszenie** daje link do pokoju. Hasło wyślij osobno.
4. Pozostali otwierają link, wpisują hasło i klikają **Dołącz**.
5. Po odświeżeniu strony gospodarz sam otwiera pokój ponownie, a goście sami do niego wracają (czekają do 15 minut). Wyłączysz to w oknie pokoju. Nazwa i hasło pokoju są wtedy zapamiętane w tej przeglądarce.

Pokój działa, dopóki gospodarz ma grę otwartą i na wierzchu. Gospodarzem najlepiej niech będzie ktoś na komputerze, bo telefon usypia grę po zgaszeniu ekranu.

### Role i wyspy graczy

- **Pomocnik** pracuje w gospodarstwie, ale nie sprzedaje, nie zamawia i nie buduje.
- **Partner** ma prawa gospodarza. Gospodarz musi się zgodzić, może też cofnąć zgodę w oknie znajomych.
- **Z moją wyspą:** główny kawałek wyspy gościa przypływa do brzegu gospodarza (miejsca są na cztery wyspy). Gość ma na niej własne monety, magazyn, zwierzęta i Skup. Zasada: na czyjej wyspie stoisz, tego magazynu używasz. Gdy gość wychodzi, wyspa odpływa, a jej stan zapisuje się w jego przeglądarce.
- Goście pojawiają się w porcie.
- Każdy może mieć do pięciu osobnych wysp: menu, **Moje wyspy**.

### Jak to jest połączone

- Przeglądarki łączą się bezpośrednio (WebRTC, biblioteka [Trystero](https://github.com/dmotz/trystero)). GitHub wysyła tylko pliki gry.
- Do poznania się graczy służą publiczne przekaźniki Nostr. Dane gry przez nie nie idą, a hasło pokoju szyfruje nawet to pierwsze powitanie.
- Gracze w jednym pokoju widzą nawzajem swoje adresy IP.
- W części sieci komórkowych bezpośrednie połączenie się nie uda. Pomaga Wi-Fi albo serwer TURN wpisany w `config.js`.

## Sterowanie

- Gałka po lewej chodzi, duży przycisk po prawej wykonuje to, co ma napisane. **Skok** przenosi przez płot, można też stanąć na murku.
- **Dotknij** grządki, przedmiotu, zwierzęcia albo maszyny, żeby ją wybrać: postać sama podejdzie. Gdy w miejscu jest kilka rzeczy, pokaże się lista. Drugie dotknięcie zwierzęcia otwiera jego kartę.
- Na komputerze: WASD, E działanie, F drugie działanie, spacja skok, B budowanie.

## Zwierzęta i maszyny w skrócie

- **Zagroda** powstaje sama, gdy zamkniesz krąg z płotu, murku, żywopłotu, furtek i bram. Podpis nad nią mówi, czego brakuje.
- **Młode** pojawiają się, gdy w zagrodzie, kurniku, oborze albo stajni jest dorosła para, karma, woda i miejsce.
- **Karma:** kosą kosisz siano, nadaje się też zboże i część warzyw. Wodę lejesz konewką do poidła.
- **Stan zwierzęcia** (dotknij je dwa razy): najedzenie, napojenie, pielęgnacja, zaufanie, waga i szacowana wartość. Zadbane daje więcej mleka i wełny i drożej się sprzedaje.
- **Zaniedbane zwierzę** (długo bez wody albo karmy) słabnie, a po kilku minutach pada. Wcześniej gra ostrzega. Zdrowie wraca po nakarmieniu i napojeniu.
- **Sprzedaż zwierzęcia:** przyprowadź je na linie albo przynieś do Skupu.
- **Konie** szkolisz, jeżdżąc na ujeżdżalni.
- **Maszyny:** ciągnik ciągnie pług, siewnik i przyczepę; kombajn kosi pszenicę i kukurydzę do big bagów; ładowarka wozi big bagi i zgarnia obornik.

## Własny serwer w domu

Pobierz repo (**Code → Download ZIP**), zainstaluj [Node.js](https://nodejs.org) i uruchom `start.bat` (Windows) albo `start.sh` (Linux, Mac). Znajomi w tej samej sieci wpisują adres, który pokaże się w oknie. Wspólna wyspa zapisuje się w `zapis.json`. Serwer nie ma haseł, więc nie wystawiaj go wprost do internetu.

## Pliki

| Plik | Co zawiera |
| --- | --- |
| `config.js` | ustawienia: limit graczy, TURN, wspólny identyfikator gry |
| `js/farm.js` | zagrody, potrzeby i rozmnażanie zwierząt, jazda konna, pojazdy, big bagi |
| `js/dock.js` | własne wyspy graczy, cumowanie, role i osobne magazyny |
| `js/herd.js` | rysowanie zwierząt partiami, żeby duże stado nie spowalniało gry |
| `js/vehicles.js` | modele i parametry maszyn |
| `js/data.js` | liczby: narzędzia, czasy pracy, rośliny, zwierzęta, budynki |
| `js/game.js` | świat i zasady; liczy je tylko gospodarz |
| `js/net.js` | synchronizacja gospodarza i gości |
| `js/room-p2p.js`, `js/room-ws.js` | pokoje przez internet i przez własny serwer |
| `js/models.js`, `js/buildings.js`, `js/parts.js` | modele z klocków |
| `js/main.js`, `index.html` | sterowanie, kamera, ekran |
| `lib/` | three.js i Trystero z licencjami |

Kod nie wymaga budowania. Do pracy lokalnie wystarczy `node serwer.js`.
