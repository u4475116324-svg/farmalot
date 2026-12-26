# Farmalot

Prototyp gry o uprawie, hodowli i budowaniu gospodarstwa na wyspach. Widok izometryczny, gra solo albo wspólnie, na telefonie i komputerze. Działa w przeglądarce, bez instalacji.

**Zagraj:** https://u4475116324-svg.github.io/farmalot/

## Gra ze znajomymi przez internet

1. Kliknij ikonę dwóch osób u góry i wpisz swoje imię.
2. Gospodarz wybiera **Załóż pokój**, podaje nazwę, hasło (może być puste) i liczbę miejsc.
3. **Skopiuj zaproszenie** daje link do pokoju. Hasło wyślij osobno.
4. Pozostali otwierają link, wpisują hasło i klikają **Dołącz**.

Pokój działa, dopóki gospodarz ma grę otwartą i na wierzchu. Gospodarzem najlepiej niech będzie ktoś na komputerze, bo telefon usypia grę po zgaszeniu ekranu.

### Jak to jest połączone

- Przeglądarki łączą się bezpośrednio (WebRTC, biblioteka [Trystero](https://github.com/dmotz/trystero)). GitHub wysyła tylko pliki gry.
- Do poznania się graczy służą publiczne przekaźniki Nostr. Dane gry przez nie nie idą, a hasło pokoju szyfruje nawet to pierwsze powitanie.
- Gracze w jednym pokoju widzą nawzajem swoje adresy IP.
- W części sieci komórkowych bezpośrednie połączenie się nie uda. Pomaga Wi-Fi albo serwer TURN wpisany w `config.js`.

## Własny serwer w domu

Pobierz repo (**Code → Download ZIP**), zainstaluj [Node.js](https://nodejs.org) i uruchom `start.bat` (Windows) albo `start.sh` (Linux, Mac). Znajomi w tej samej sieci wpisują adres, który pokaże się w oknie. Wspólna wyspa zapisuje się w `zapis.json`. Serwer nie ma haseł, więc nie wystawiaj go wprost do internetu.

## Pliki

| Plik | Co zawiera |
| --- | --- |
| `config.js` | ustawienia: limit graczy, TURN, wspólny identyfikator gry |
| `js/data.js` | liczby: narzędzia, czasy pracy, rośliny, zwierzęta, budynki |
| `js/game.js` | świat i zasady; liczy je tylko gospodarz |
| `js/net.js` | synchronizacja gospodarza i gości |
| `js/room-p2p.js`, `js/room-ws.js` | pokoje przez internet i przez własny serwer |
| `js/models.js`, `js/buildings.js`, `js/parts.js` | modele z klocków |
| `js/main.js`, `index.html` | sterowanie, kamera, ekran |
| `lib/` | three.js i Trystero z licencjami |

Kod nie wymaga budowania. Do pracy lokalnie wystarczy `node serwer.js`.
