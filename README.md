# Farmalot

Prototyp gry o uprawie, hodowli i budowaniu gospodarstwa na wyspach. Widok izometryczny, gra solo albo wspólnie, na telefonie i komputerze. Działa w przeglądarce, bez instalacji.

**Zagraj:** https://u4475116324-svg.github.io/farmalot/

**Language:** the game detects your browser language (Polish or English). You can switch it in the menu: Settings, Language.

## Gra ze znajomymi przez internet

1. Kliknij ikonę dwóch osób u góry i wpisz swoje imię.
2. Gospodarz wybiera **Załóż pokój**, podaje nazwę, hasło (może być puste) i liczbę miejsc.
3. **Skopiuj zaproszenie** daje link do pokoju. Hasło wyślij osobno.
4. Pozostali otwierają link, wpisują hasło i klikają **Dołącz**.
5. Po odświeżeniu strony gospodarz sam otwiera pokój ponownie, a goście sami do niego wracają (czekają do 15 minut). Nazwa i hasło pokoju są wtedy zapamiętane w tej przeglądarce.
6. **Pokój otwierany sam:** gospodarz może włączyć „Otwieraj ten pokój sam przy starcie gry”. Od tej pory wystarczy, że włączy grę na tej wyspie. „Zamknij pokój” działa do następnego uruchomienia gry.
7. **Dołączanie samo:** gra pamięta pokoje, w których już grałeś. Przy każdym możesz włączyć „Dołączaj sam”. Gdy włączysz grę, a gospodarz gra, dołączysz od razu. Gdy grasz już u siebie, gra zapyta i odliczy 12 sekund. Sprawdza to w tle mniej więcej co 40 sekund, tylko gdy gra jest na wierzchu.

Pokój działa, dopóki gospodarz ma grę otwartą i na wierzchu. Gospodarzem najlepiej niech będzie ktoś na komputerze, bo telefon usypia grę po zgaszeniu ekranu.

### Role i wyspy graczy

- **Pomocnik** pracuje w gospodarstwie, ale nie sprzedaje, nie zamawia i nie buduje.
- **Partner** ma prawa gospodarza. Gospodarz musi się zgodzić, może też cofnąć zgodę w oknie znajomych.
- **Z moją wyspą:** główny kawałek wyspy gościa przypływa do brzegu gospodarza (miejsca są na cztery wyspy). Gość ma na niej własne monety, magazyn, zwierzęta i Skup. Zasada: na czyjej wyspie stoisz, tego magazynu używasz. Gdy gość wychodzi, wyspa odpływa, a jej stan zapisuje się w jego przeglądarce.
- Goście pojawiają się w porcie.
- Każdy może mieć do pięciu osobnych wysp: menu, **Moje wyspy**.
- Gra sama robi kopie zapasowe wyspy: menu, **Zapis i kopie**. Można do nich wrócić jednym przyciskiem. Możesz też zapisać grę sam: **Zapisz grę teraz** w menu albo Ctrl+S. Trzy ostatnie ręczne zapisy nie znikają i są na górze listy.
- **Gdy gra tnie na komputerze:** najczęściej przeglądarka nie używa karty graficznej. Gra sama to rozpoznaje, schodzi na lżejszy obraz (jest siedem poziomów) i pokazuje, co włączyć. Okno wraca z menu: **Ustawienia → Gra tnie?**.

### Jak to jest połączone

- Przeglądarki łączą się bezpośrednio (WebRTC, biblioteka [Trystero](https://github.com/dmotz/trystero)). GitHub wysyła tylko pliki gry.
- Do poznania się graczy służą publiczne przekaźniki Nostr. Dane gry przez nie nie idą, a hasło pokoju szyfruje nawet to pierwsze powitanie.
- Gracze w jednym pokoju widzą nawzajem swoje adresy IP.
- W części sieci komórkowych bezpośrednie połączenie się nie uda. Pomaga Wi-Fi albo serwer TURN wpisany w `config.js`.

## Sterowanie

- Gałka po lewej chodzi, duży przycisk po prawej wykonuje to, co ma napisane. **Skok** przenosi przez płot, można też stanąć na murku.
- **Dotknij** grządki, przedmiotu, zwierzęcia albo maszyny, żeby ją wybrać: postać sama podejdzie. Gdy w miejscu jest kilka rzeczy, pokaże się lista. Po dotknięciu zwierzęcia u góry pojawia się belka z lupą: dotknięcie belki otwiera jego okno.
- **Zbliżenie:** przycisk ×1 nad gałką przełącza ×1, ×2 i ×3. Działa też rozsuwanie dwoma palcami i kółko myszy.
- **Góra ekranu:** trzy kropki to menu, słońce albo księżyc to pora dnia (dotknij, żeby zobaczyć godzinę), chorągiewka to bieżący cel.
- Na komputerze: WASD, E działanie, F drugie działanie, spacja skok, B budowanie.

## Zwierzęta i maszyny w skrócie

- **Zagroda** powstaje sama, gdy zamkniesz krąg z płotu, murku, żywopłotu, furtek i bram. Podpis nad nią mówi, czego brakuje.
- **Młode** pojawiają się, gdy w zagrodzie, kurniku, oborze albo stajni jest dorosła para, karma, woda i miejsce.
- **Pastwisko:** od wiosny do jesieni zwierzęta na trawie karmią się same, są zdrowsze i dają do 15% więcej. Trawa się zużywa: jedno duże zwierzę potrzebuje około 14 m². Gdy jest ich za dużo, ziemia łysieje i trzeba przenieść stado albo je dokarmiać, aż trawa odrośnie. Podpis nad zagrodą pokazuje, ile jej zostało. Od późnej jesieni do wczesnej wiosny potrzebna jest karma.
- **Karma:** kosą kosisz siano, nadaje się też zboże i część warzyw. Wodę lejesz konewką do poidła.
- **Stan zwierzęcia** (dotknij je, potem lupę na belce): najedzenie, napojenie, pielęgnacja, zaufanie, waga i szacowana wartość. Zadbane daje więcej mleka i wełny i drożej się sprzedaje.
- **Zaniedbane zwierzę** (długo bez wody albo karmy) słabnie, a po kilku minutach pada. Wcześniej gra ostrzega. Zdrowie wraca po nakarmieniu i napojeniu.
- **Sprzedaż zwierzęcia:** przyprowadź je na linie albo przynieś do Skupu.
- **Wabienie:** otwórz torbę i dotknij przysmaku, żeby wziąć go do ręki. Mała ikona obok przycisków włącza i wyłącza wabienie (na komputerze klawisz **Q**). Zwierzęta idą za tobą, także przez furtkę, i co chwilę zjadają porcję. Im wyższa klasa plonu, tym dalej działa, tym więcej sztuk idzie i tym szybciej rośnie zaufanie. Dzikie przychodzą, gdy ruszasz się powoli.
- **Konie** szkolisz, jeżdżąc na ujeżdżalni.
- **Jazda:** pojazd jedzie tam, gdzie wychylisz gałkę, i skręca tylko w ruchu, po łuku. Gałka do tyłu hamuje, a potem cofa. Każdy pojazd rozpędza się i hamuje inaczej, a z przyczepą wolniej.
- **Zderzenia:** pojazdy i ich przyczepy nie przejeżdżają przez inne pojazdy, baloty, palety ani ściany.
- **Potrącenia:** zwierzęta uciekają spod kół, ale przy szybkiej jeździe nie zawsze zdążą. Potrącone traci zdrowie i zaufanie, a małe albo słabe może zginąć. Psy i koty zawsze wychodzą z tego żywe.
- **Maszyny:** ciągnik ciągnie pług, siewnik i przyczepę; kombajn kosi pszenicę i kukurydzę do big bagów.
- **Prasa do siana** za ciągnikiem kosi trawę i zostawia baloty po 16 siana.
- **Ładowarka** ma widły i łyżkę, zmieniasz je małym przyciskiem. Widły podnoszą baloty, palety i big bagi: na przyczepę, do magazynu, do koryta albo na ziemię. Łyżka sama zbiera obornik i hałdy, w które wjedziesz, a potem wysypuje je na ziemię, na wózek, do skrzyni albo rozrzuca obornik po grządkach.
- **Wywrotka:** przyczepa z wysokimi burtami na 200 sztuk jednego plonu luzem. Zasypiesz ją z kombajnu, łyżką albo z torby, a wysypiesz do silosa, na hałdę albo w Skupie.
- **Silos** stawiasz przy nabrzeżu. Mieści 2000 plonów. W jego oknie wzywasz statek, który zabiera ładunek rękawem prosto do ładowni i płaci o 20% więcej niż Skup.
- **Palety:** skrzynie i materiały ze statku można podnieść razem z paletą. Puste palety kupisz przy tablicy albo zrobisz w warsztacie. Zawsze leżą w świecie w stosach do 10 sztuk: w rękach niesiesz jedną, ładowarka albo taczka bierze cały stos. Dotknij palety i wybierz w jej oknie, co ma na niej leżeć (do 60 sztuk).
- **Poziomy budynków:** podejdź do wejścia i otwórz okno budynku. Poziom 2 kosztuje 4 razy tyle materiałów co budowa, poziom 3 dziesięć razy tyle. Materiał postaw na paletach przy ścianie. Wyższy poziom daje więcej miejsca albo lepszą pracę, a do obory, stajni, magazynu i szklarni wjadą maszyny (na pierwszym poziomie tylko taczka).
- **Stan budynku:** budynki od poziomu 2 niszczy deszcz i śnieg. Poniżej 75% przecieka dach: zwierzęta mokną, słabną i szybciej się starzeją, a towar traci jakość, tym mocniej, im większe dziury i ulewa. Poniżej 50% w środku jest jak na dworze. Poniżej 25% budynek nie działa, ale nigdy się nie rozpada i nic z niego nie ginie. Naprawiasz młotkiem przy ścianie.
- **Dziki początek:** nowa wyspa to las, skały, port, tablica i Skup. W skrzyniach dostajesz narzędzia, plan domu i studni, 20 płotków z furtką, koryto i poidło, a w klatkach czekają dwie kury i kogut. Dom i studnię stawiasz sam, gdzie chcesz.
- **Drzewa:** ścięte drzewo wali się w stronę od ciebie, sypią się liście i gałązki, a pień rąbiesz siekierą albo tniesz piłą na kawałki.
- **Ścieżki:** w trybie budowania wybierz nawierzchnię, naciśnij „Odtąd”, przejdź dalej i naciśnij „Dotąd”. „Obróć” zmienia szerokość od 1 do 3 kratek. Plan układasz z materiału w torbie albo z palety obok. Po ścieżce idzie się i jeździ szybciej.
- **Ziemia:** pierwsza działka kosztuje 10 monet, następne coraz więcej (logarytmicznie). Rodzaj okazuje się dopiero po zakupie, najczęściej to łąka albo las.
- **Stawianie:** na telefonie przesuwasz budynek palcem po ekranie i stawiasz przyciskiem. Na komputerze wskazujesz kursorem, lewy przycisk myszy stawia, R obraca, prawy kończy. Budynki i urządzenia można stawiać też na zaoranej ziemi. Jeśli coś na niej rośnie, gra ostrzega i stawia dopiero po drugim naciśnięciu.
- **Auto:** przycisk sam zbiera z kratek dookoła gracza, po jednej naraz i tak samo szybko jak ręcznie, także w ruchu. Plony i obornik da się zbierać gołymi rękami (wolniej), reszta wymaga narzędzia. Na pustych grządkach sieje wybrane nasiona. Przy placu budowy Auto donosi materiały z torby i palet obok i buduje do końca, przy planie ścieżki ją układa, a z młotkiem przy zniszczonej ścianie naprawia. Klawisz C na komputerze.
- **Podgląd:** gdy celujesz w stos worków albo paletę, pasek u góry mówi, co na nim leży, od góry. W magazynie bez celu widać spis całości.
- **Prześwit:** gdy gracz stoi za budynkiem, ściany i dach znikają w kręgu wokół niego.
- **Zarastanie:** zaorana ziemia bez uprawy po dobie zaczyna zarastać, a po dwóch jest z niej znowu trawa. W deszczu szybciej, zimą i w szklarni wcale. Siew albo nawóz zatrzymuje zarastanie.
- **Trawa** rozchodzi się pod nogami i kołami. Gdzie często ktoś chodzi, wydeptuje się ślad, który zarasta po kilku dobach. Gęstość wyłączysz w menu.
- **Burzenie:** w oknie budynku (dotknij go) na dole jest „Zburz budynek”, a w trybie budowania przycisk „Zburz”. Wraca plan i połowa materiałów, ułożona na miejscu. Silosu z zawartością nie da się zburzyć.
- **Silos:** po wybraniu planu zielone pole przy nabrzeżu pokazuje, gdzie się zmieści. Gdy nie ma miejsca, czerwone pole i napis mówią, co przeszkadza.
- **Strażnik budynków:** gra trzyma osobną listę gotowych budynków. Gdy któregoś zabraknie w zapisie, a nikt go nie zburzył, stawia go z powrotem, a dziennik (menu, Zapis i kopie) notuje, kiedy zniknął.
- **Celowanie:** przycisk „Inny cel” przełącza rzeczy i zwierzęta obok ciebie. Na liście stada żółty celownik zaznacza zwierzę: strzałka prowadzi do niego, a z bliska przycisk działa właśnie na nie.
- **Worki:** w torbie wybierz **Zapakuj do worka** i dotknij rzeczy. Do 20 sztuk ląduje w worku z obrazkiem, a worki układają się w stertę. Cztery wejdą na taczkę, szesnaście na przyczepę.
- **Psucie się:** towar leżący na dworze traci jakość, a potem znika. Pomidory wytrzymują około doby, zboże i siano kilka dób, drewno bardzo długo, a kamień i szkło się nie psują. Worek i big bag chronią trochę, hałda wcale. Pod dachem (wiata, magazyn, każdy budynek) nic się nie psuje. Torba, skrzynia, taczka i przyczepka do quada też są bezpieczne.
- **Obornik** na dworze rozpada się w dobę lub dwie, w ulewie w kilka–kilkanaście godzin, i trochę użyźnia pastwisko. Pod dachem wytrzymuje kilkanaście dób, więc na nawóz zbieraj go pod wiatą.
- **Kiszonka:** z folią w torbie prasa sama owija baloty, zwykły balot owiniesz też ręcznie. Owinięty nie psuje się na dworze, a po dobie ma w środku kiszonkę: lepszą karmę dla krów, koni, kóz, owiec i alpak.
- **Rękami** podniesiesz balot i wskoczysz z nim na przyczepę.

## Badanie zwierząt

Dotknij zwierzęcia, a potem belki z lupą u góry, albo wybierz je z listy **Stado**. Lista ma wyszukiwarkę (imię, gatunek, kolor, klasa), filtry i sortowanie, także po zmierzonych cechach. Zwierzęciu można **nadać imię** (gospodarz albo partner), a obrazek w oknie da się powiększyć ×3 i obracać.

- **Na oko** widać stan, dietę, wartość i rodzinę, a cechy tylko w przybliżeniu. **Oko hodowcy** (5 stopni) rośnie z każdym badaniem i zawęża widełki.
- **Lupa hodowcy** (40 monet) mierzy dokładnie: siłę, szybkość, odporność, wydajność, płodność, długość życia i budowę. Działa z bliska, także na złapane dzikie zwierzę, i pobiera próbkę.
- **Gabinet hodowcy** (budynek) za 15 monet pokazuje obie wersje każdego genu (od matki i od ojca), ich kody, kolory w zapisie #RRGGBB, siłę w procentach i ukryte cechy. W środku jest lista zwierząt czekających na badanie. Dla dwóch zbadanych zwierząt zakładka **Para** liczy dwa tysiące możliwych młodych: szanse na klasy, wzory, rzadkie kolory i cechy.

## Torba, skrzynie i magazyn

- **Torba** (koszyk u góry) mieści 40 sztuk. Pełna nie przyjmie więcej, a przeładowana cię spowalnia. **Taczka** obok ciebie dodaje 40, a **przyczepka do quada** 120. Gdy odejdziesz, zostaje na nich to, co tam położysz (także łyżką), i nadmiar ponad twój udźwig. Przycisk „Weź do torby” zabiera rzeczy z powrotem. Każda dodatkowa osoba na tej samej wyspie zwiększa limit o połowę. Dziesięć nasion liczy się jak jedna sztuka, narzędzia nic nie ważą.
- **Skrzynia** (120 sztuk) jest przy tablicy zamówień. Dotknięcie rzeczy przekłada ją w drugą stronę: po 1, po 10 albo całość.
- **Magazyn** to pusta hala, bez okna z zapasami. Towar leży w niej w workach, na paletach i w balotach. „Ułóż worek” pakuje zapas z torby i stawia go na stosie. Stosy mają tu 6, 8 albo 10 worków, zależnie od poziomu, a na dworze 5. Zapasy ze starszych wersji same zamieniają się w worki.
- **Worki** można przepychać nogami i maszyną. Niepełne worki z tym samym towarem, które się stykają, łączą się w jeden. Na kratce mieści się jeden stos, bierze się z góry. Z workiem w rękach palec albo kursor wybiera kratkę, na dalszą się rzuca. Worek zepchnięty z kratki sam się wyrównuje.
- **Drabina** (warsztat: 6 drewna, albo ze statku): nosisz ją w rękach i stawiasz przed sobą. Skokiem wchodzi się tylko na wysokość jednego worka.
- **Dołóż do swoich** odkłada to, co już leży w środku. **Odłóż zapasy** zostawia przy tobie kilka smakołyków, 12 nasion i materiały na zaczętą budowę. **Weź na budowę** daje dokładnie to, czego brakuje.
- **Taśma** wrzuca plony prosto do skrzyni.

## Prąd i woda

- **Prąd:** wiatraczek daje do 4 (wiatr się zmienia, w deszczu mocniej wieje), panel słoneczny do 3 w południe bez chmur. Akumulator zbiera nadwyżkę i oddaje ją, gdy brakuje. Ramię bierze 1,5, przetwórnia 3, pompa 2.
- **Woda:** pompa stojąca do 6 kratek od studni albo stawu tłoczy ją do rur. Bez prądu działa z siłą 40%, co wystarcza na jeden zraszacz. Studnia ma 6 na wszystkie swoje pompy, staw 14. Zraszacz nie potrzebuje prądu i bierze 2, poidło 0,5 i napełnia się samo. Zbiornik mieści 400, wyrównuje ciśnienie i łapie deszcz.
- **Kable i rury** leżą pod ziemią i nie zajmują miejsca. Widać je w budowaniu i przy oglądaniu urządzenia. „Wykop” (w budowaniu, na kratce z kablem lub rurą) wyjmuje odcinek i oddaje materiał. Urządzenia stojące obok siebie łączą się same.
- **Napięcie i ciśnienie** to stosunek tego, co jest, do tego, czego trzeba. Długie odcinki trochę zjadają. Poniżej 85% wszystko w sieci zwalnia, a zraszacz sięga bliżej. Poniżej 35% staje. Osobne sieci sobie nie przeszkadzają.

## Przetwórstwo

- **Stanowiska:** młynek, prasa, maselnica, krosno, beczka i piec. Kupuje się je przy tablicy albo robi w warsztacie. Podejdź, wybierz przepis i liczbę porcji.
- **Ręcznie albo na prąd:** przy młynku, prasie, maselnicy i krośnie trzeba stać i pracować. We dwoje idzie dwa razy szybciej. Podłączone do prądu pracują same, a gotowe czeka na odbiór. Beczka i piec potrzebują tylko czasu, piec dodatkowo kawałka drewna na każde rozpalenie.
- **Łańcuchy:** pszenica → mąka → chleb, wełna → tkanina → sweter, a szarlotka i pizza składają się z wyrobów kilku stanowisk. Klasa wyrobu to średnia klasa składników.
- **Jedzenie:** wyroby do jedzenia bierze się w torbie do ręki i zjada małą ikoną. Najedzony pracuje i chodzi szybciej, a na wyprawie wracają mu siły.
- **Przetwórnia elektryczna** na taśmie robi to, co wychodzi z jednego składnika: mąkę, soki, sos, cukier, masło, tkaninę, kapustę i popcorn.
- Przepisy, ceny i czasy są w `js/dane/przepisy.js`, modele stanowisk w `js/grafika/stanowiska.js`, a pozy gracza w `js/grafika/ruchy.js`.

## Ziemia i błoto

- **Wilgoć:** deszcz moczy ziemię, potem schnie ona kilka godzin gry, latem szybciej. Zimą jest zamarznięta i twarda, wiosną po roztopach mokra. Bagno mięknie najmocniej, piach i skała prawie wcale, a wyjeżdżone miejsca bardziej niż trawa.
- **Maszyny:** kombajn i ładowarka grzęzną pierwsze, quad rzadko, ciągnik prawie nigdy (z pełną przyczepą trochę łatwiej). Pasek u góry ostrzega, zanim maszyna się zakopie.
- **Ratunek:** ciągnik z liną, odkopanie kół (9 sekund) albo 3 sztuki żwiru pod koła. Gdy ziemia wyschnie, maszyna wyjedzie sama. Na linie można też holować sprawną maszynę, razem z siedzącym w niej graczem.
- **Utwardzanie:** ścieżka żwirowa, z desek albo kamienna. Można ułożyć pas o szerokości 1–3 kratek albo cały plac do 14×14.
- **Uprawy:** wilgotna ziemia dłużej trzyma wodę, latem grządki schną szybciej, a w rozmokłej ziemi rośliny rosną o jedną piątą wolniej (w szklarni nie).

## Dzień, noc i pory roku

- Doba trwa pół godziny, każda pora roku 2 doby. W tym samym tempie rosną rośliny, niosą się kury, wraca mleko i wełna, a zwierzęta głodnieją. Godzinę pokaże ikona słońca albo księżyca u góry ekranu. W menu można ustawić, że zawsze jest jasno. Czas płynie tylko wtedy, gdy gra działa.
- **Pogoda:** zdarza się deszcz, a zimą śnieg. Dotknij ikony słońca lub chmury u góry, żeby zobaczyć godzinę i prognozę. Deszcz podlewa grządki i pomaga trawie, ale psuje towar na dworze, siano skoszone w deszczu jest gorsze, a kury chowają się do kurnika.
- **Noc:** drób idzie spać do kurnika, konie do stajni, a reszta do obory. Rano wychodzą same. Muszą mieć wolną drogę do wejścia: płot albo zamknięta furtka je zatrzyma. Kurnik nie ma drzwi, wrota obory i stajni otwierają się same, można je też zamknąć na stałe.
- **Wypoczynek:** sen w budynku wraca najszybciej, na dworze wolniej. Wypoczęte zwierzę daje więcej mleka, wełny i jaj.
- **Zima:** nie ma trawy ani siana, grządki rosną tylko w szklarni, a zwierzęta na dworze marzną i szybciej głodnieją. Te z budynkiem siedzą w środku i jedzą ze żłobu.
- **Jesienią** trawy jest mniej, a wiosną rodzi się najwięcej młodych.
- **Pasze:** gotowe zamówisz przy tablicy, własne zmieszasz w warsztacie z plonów. Pasza działa na młode tak jak jej składniki.
- **Łóżko** w domu pozwala od 18:00 przespać noc.

## Wyprawy

- **Łódź** stoi na końcu portu. Codziennie ma trzy kierunki: łatwy (8 parceli), średni (14) i trudny (20). Kraina to jeden ląd z losowych, stykających się parceli i znika, gdy wyjdzie z niej ostatnia osoba. Reszta graczy może dołączyć za darmo.
- **Płynie z tobą** wierzchowiec i zwierzęta, które prowadzisz na linie. Sprzęt zamówisz przy tablicy, w dziale **Wyprawy**.
- **Każdy gatunek łapie się inaczej.** Konie, kucyki i alpaki męczysz lassem. Owce zagoń w skalny zakątek albo do brzegu, wtedy szybko tracą siły. Krowy są silne i lepiej łapać je we dwoje. Na ptaki, koty i psy działa sieć, na większość także pułapka z przynętą. Wabienie i powolne podchodzenie też działa.
- **Celowanie:** naciśnij **Lasso** albo **Sieć**, ustaw celownik lewą gałką i naciśnij **Rzuć**. Na komputerze celujesz myszą, rzucasz kliknięciem, a **Esc** albo prawy przycisk anuluje. Zielony celownik oznacza trafienie, jeśli zwierzę nie skręci. Lina leci chwilę, więc w biegnące zwierzę celuj przed nie. W siodle koń sam goni zwierzę, na które celujesz.
- **Pętla:** po trafieniu masz niecałe 2 sekundy, żeby ją zaciągnąć: **Zaciągnij!** albo odbiegnij w tył. Po pudle zwijasz linę 1–2 sekundy. Z każdym złapaniem rośnie wprawa (5 stopni): pętla łapie z większej odległości i szybciej ją zwijasz. Stojące zwierzę trafisz prawie zawsze, więc podchodź powoli, a biegnące goń konno.
- **Lasso** trzymaj napięte, ale nie daj się wyprzedzić, bo się zsunie. Silne zwierzę ciągnie cię za sobą, w siodle mniej. Druga osoba z lassem mocno przyspiesza sprawę.
- **Czas:** łódź czeka 6, 9 albo 12 minut, zależnie od trudności. Gdy odpłynie, wracają wszyscy. Kto był daleko od łodzi, traci świeżo złapane zwierzęta z liny i z rąk. Klatki i własne zwierzęta wracają zawsze.
- **Siły gracza:** bieg, rzuty i trzymanie lassa męczą. Odpoczywasz w bezruchu, najszybciej przy ognisku, albo zjadasz jabłko, marchew lub pomidora. Bez sił idziesz wolniej i lasso wypada z rąk. W siodle męczy się głównie wierzchowiec.
- **Złapane zwierzę zbiera siły.** Najszybciej ptaki i konie, najwolniej owce i krowy. Potem szarpie się i może uciec. Uspokaja je przysmak, a w klatce nie ucieknie.
- Na wyprawie nie buduje się i nie orze.
- **Powrót:** przy łodzi (przycisk **Wracaj** albo dotknięcie łodzi), a z każdego innego miejsca przez **Wróć** przy zegarze wyprawy lub menu. Świeżo złapane zwierzęta z liny i z rąk zabierzesz tylko od łodzi.
- **Lasso i koń:** z zarzuconym lassem możesz wsiąść na konia i trzymać dalej. Na wyprawie koń, z którego zejdziesz, chodzi za tobą. Linę zakładasz stojąc na ziemi, a potem wsiadasz z liną w ręce.
- **Ile poprowadzisz:** krowa i koń liczą się za 3, kucyk, alpaka i świnia za 2, owca, koza i młode za 1. W ręce utrzymasz 3.
- **Siodło** (zwykłe albo robocze, dział Wyprawy) zakładasz na konia, kucyka, krowę albo alpakę i przypinasz do niego liny. Zwykłe na koniu daje 4–5, robocze 7–10, krowa ciągnie trochę mocniej, kucyk i alpaka dużo słabiej. Dokładną liczbę dają geny siły, widać ją na karcie zwierzęcia. Obciążone zwierzę idzie wolniej. Większe stado prowadźcie w kilka osób.
- **Klatki juczne** wkładasz na grzbiet konia, kucyka, krowy, alpaki albo kozy. W porcie wypuszczasz zwierzęta z klatek.
- **Geny wierzchowca** dają siłę, szybkość, wytrzymałość i ciepło, a rzadkie wzory dodatkowe cechy, np. prążki kamuflaż, a złote umaszczenie szczęście do rzutów. Opis jest na karcie zwierzęcia.
- Zapis gry nie pamięta trwającej wyprawy: po odświeżeniu strony gospodarza twoje zwierzęta wracają do portu, a dzikie przepadają.

## Geny, umaszczenia i numery zwierząt

- **Każde zwierzę ma własny zestaw 20 genów** (po jednym od matki i ojca): kolor, wzór, grzywa, długość futra, wielkość, budowa, nogi, białe znaczenia, długość życia, płodność, wydajność i odporność. Cechy ukryte nie są widoczne, ale mogą wyjść u młodych. Karta zwierzęcia je wymienia.
- **Wzory:** łaty, cętki, rozetki, prążki, pas, podpalania, nakrapianie, żyrafie łaty, marmurek i inne. Różowe, miętowe, tęczowe i inne bajkowe kolory mają tylko kucyki i alpaki.
- **Klasa od 1 do 10** mówi, jak rzadki jest cały zestaw genów. Karta podaje też szansę, np. „1 na 14”. Progi: 1 na 3, 6, 20, 100, tysiąc, 25 tysięcy, 2 miliony, 630 milionów i bilion. Wyższe klasy da się osiągnąć tylko hodowlą przez wiele pokoleń, a im wyższa cecha, tym rzadziej mutacja ją poprawia. **Stado** (menu albo torba) pokazuje wszystkie twoje zwierzęta.
- **Wycena** ma trzy części: gatunek, geny (rzadkość) i praca hodowcy (pokolenie, szkolenie, opieka). Wiek i zły stan ją obniżają.
- **Wiek:** rok zwierzęcia to cztery pory roku, czyli 4 godziny gry. Każde ma własną długość życia zapisaną w genach, dobra opieka ją wydłuża, zaniedbanie skraca.
- **Rośliny też mają geny:** kolor, wielkość, smak, plenność, tempo wzrostu i odporność na suszę. Gdy obok siebie rosną dwie różne rośliny tego samego gatunku, z nasion często wychodzi mieszaniec. Lepsze nasiona leżą w torbie osobno jako **odmiany** (do ośmiu na gatunek). Chcesz zachować czystą odmianę, siej ją z dala od innych.
- **Klasa plonu od 1 do 10** zależy od opieki (podlewanie i nawóz) oraz smaku odmiany. Samą opieką dojdziesz do klasy 5, dalej potrzebna jest dobra odmiana. Lepszy plon jest droższy i lepszy jako karma.
- **Karma rodziców wpływa na młode.** Przy korycie i w budynku wybierasz, co sypiesz. Mieszanki pół na pół działają najmocniej:

| Mieszanka | Skutek u młodych |
| --- | --- |
| pszenica + kukurydza | większy rozmiar |
| siano + pomidor | mniejszy rozmiar |
| siano + kapusta | dłuższe futro |
| jabłko + marchew | dłuższe życie |
| pszenica + marchew | wyższa wydajność |
| siano + burak | większa odporność |
| jabłko + pomidor | większa płodność |
| kapusta + burak | szansa na nowy wzór |
| kukurydza + marchew | szansa na złote umaszczenie |
| burak + pomidor | szansa na bajkowy kolor (kucyki i alpaki) |

- **Numer zwierzęcia** (`FA-…`) to skrót z jego genów, płci, daty urodzenia i numerów rodziców, podpisany kluczem hodowcy z jego przeglądarki. Zmiana genów psuje podpis i gra to pokazuje. Podpis nie wykrywa kopii całego zapisu gry: do tego potrzebny będzie wspólny rejestr.

## Własny serwer w domu

Pobierz repo (**Code → Download ZIP**), zainstaluj [Node.js](https://nodejs.org) i uruchom `start.bat` (Windows) albo `start.sh` (Linux, Mac). Znajomi w tej samej sieci wpisują adres, który pokaże się w oknie. Wspólna wyspa zapisuje się w `zapis.json`. Serwer nie ma haseł, więc nie wystawiaj go wprost do internetu.

## Dla programisty

Jak ułożony jest kod, jak robi się wydanie i jak uruchomić testy: [docs/BUDOWA.md](docs/BUDOWA.md). Kod nie wymaga budowania, do pracy lokalnie wystarczy `node serwer.js`.
