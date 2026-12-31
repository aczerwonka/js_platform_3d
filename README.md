# Fikuś w Krainie Gwiazd

Platformówka 3D dla dzieci (4-8 lat). Przeglądarka + pad Xbox, zero backendu, zero zewnętrznych zasobów, działa offline.

- Zagraj: https://aczerwonka.github.io/js_platform_3d/ – publikuje się sama po każdym pushu na `main` (`.github/workflows/pages.yml`); sprawdzenie: `node test/pages.js` (z dysku) albo `ADRES=https://aczerwonka.github.io/js_platform_3d/ node test/pages.js`
- `npm start` – podgląd na http://localhost:8124 (klawiatura: strzałki/WASD, spacja = A, X = B, Esc = Menu)
- `npm test` – klasyczna: bot przechodzi każdy poziom; nowa: odkrywca sprawdza na prawdziwej fizyce, że do każdej gwiazdy i monety da się dojść
- `npm i && npx playwright install chromium && npm run test:browser` – przeglądarka z wirtualnym padem, zrzuty w `test/shots/` (części do puszczania równolegle opisuje początek `test/browser.js`)
- `node test/v2.js laka w1` – jedna część (`swiat`, `pokoj`, `w1`, `w2`, `szef`); `node test/v2-plaszczyzny.js` – szuka migoczących płaszczyzn; `node test/v2-zywioly.js` – żywioły
- serwerek z Apache: raz `sudo serwer/instaluj.sh`, potem po każdej zmianie `serwer/wgraj.sh`; inna gra: `serwer/wgraj.sh katalog nazwa`; sprawdzenie: `ADRES=http://192.168.1.84/ node test/portal.js`
- `./deploy.sh` – wgranie na Pi (`DRY=1 ./deploy.sh` tylko pokazuje, co by poszło)
- `node test/wydajnosc.js laka` – koszt klatki na telefonie (karta graficzna, procesor, liczba rysowań); z `WZOR=katalog innej wersji` mierzy obie na przemian i porównuje obraz piksel w piksel, więc widać, czy optymalizacja nic nie zepsuła
- `?debug=1` – licznik FPS i skróty: `[` `]` poziomy, `0` mapa, `P` moc, `G` meta, `U` odblokuj wszystko; `?debug=1&level=3-2` od razu poziom

## Dwie wersje
Ekran tytułowy pozwala wybrać **Wielką Przygodę** (nowa, `public/js/v2/`) albo **Klasyczną**; z menu wraca się przez „Zmień wersję gry”. `?wersja=1` otwiera od razu klasyczną. Zapisy są osobne, ustawienia wspólne.
Nowa: 6 otwartych krain (`v2/krainy/*.js`), 93 gwiazdy, 6 szefów, wspinanie, słupy, pływanie, zjeżdżalnie, odbicie od ściany, potrójny skok, rzut czapką (B) i przejmowanie żaby lub pszczoły. Prawa gałka obraca kamerę.
Każda kraina ma swój żywioł i dwie długie wyprawy (`v2/krainy/wyprawy.js`, pisane „piórem” z `v2/trasa.js`): wiatr, armaty, lód i bobsleje, zamieniające się klocki, księżycowa grawitacja, podnosząca się lawa i gejzery.
Szefowie (`v2/bossy.js` – ataki, `v2/bossview.js` – modele): rura z koroną prowadzi na arenę, po serii ataków szef się męczy i wtedy 4 razy trzeba skoczyć mu na głowę albo trafić go czapką. `node test/v2-bossy.js` – bot pokonuje wszystkich.
Obraz nowej wersji (`v2/gfx/`): `faktury.js` – 13 faktur (barwa, wysokość, szorstkość, zagłębienia) malowanych przy starcie przez kartę graficzną, `materialy.js` – światło fizyczne, relief z przesunięciem, kałuże, miękkie cienie PCSS, cienie chmur, światło z promieni wpięte w materiały, mgła, wiatr w liściach, `niebo.js` – pogoda krain, chmury, woda z odbiciem, lawa, `rosliny.js` – drzewa, `trawnik.js` – trawa z osobnych źdźbeł, `rzezba.js` i `fikus.js` – gładki model Fikusia, `post.js` – HDR, cienie w kątach i stykowe, wygładzanie w czasie (TAA), poświata. Gdy brakuje klatek, najpierw znikają efekty (jakość 2 → 1 → 0), potem spada rozdzielczość. `Q=1 node test/zrzut.js plaza:szef lod:3` robi zrzuty miejsc w wybranej jakości.
`promienie.js` – programowy raytracing: świat wokół bohatera jako siatka kostek 0,75 m, w której shader śledzi promienie (światło odbite, blask lawy, odbicia), wygładzane między klatkami; `czasteczki.js` – cząsteczki, po każdej zmianie warto zrobić też `RUCH=1 node test/zrzut.js laka:start` (smugi w ruchu). Pauza → ✨ Grafika wyłącza raytracing, smugi światła i cząsteczki. Raytracing sam się wyłącza, gdy brakuje klatek, chyba że gracz włączy go ponownie ręcznie.
Oszczędzanie karty graficznej: świat rysuje najpierw samą głębię (`depthMaterial`), więc każdy piksel cieniuje się raz; prześwit przed bohaterem to osobny wariant shadera włączany tylko w razie potrzeby (`see` w `view.js`); niebo rysuje się po świecie; rośliny i trawnik są w kawałkach znikających poza kadrem; na telefonie najwyżej ok. 60–90 klatek na sekundę.
`v2/build.js` – klocki do budowy krain, `v2/player.js` – ruch, `v2/world.js` – zasady, `v2/view.js` + `styles.js` + `props.js` – obraz. Debug: `?debug=1&kraina=plaza`.

## Budowa
`sim.js`, `player.js`, `enemies.js`, `powerups.js`, `level.js` to czysta logika bez Three.js (ten sam kod gra i testuje się w Node).
`view.js`, `models.js`, `themes.js`, `geo.js`, `fx.js` rysują, `engine.js` pilnuje rozdzielczości 720p–4K, `camera.js` prowadzi kamerę.

## Nowy poziom
Dopisz obiekt w `public/js/levels/w<N>.js` (opis formatu na górze `public/js/level.js`) i bramę `drzwi` w `hub.js`, potem `npm test`.
Stałe skoku są w `public/js/const.js`: wysokość 3,1 m, zasięg 6,3 m; testy wymagają odstępów do 72% zasięgu.

Telefon: `ui/wirtualny.js` rysuje pada na ekranie (gałka, A, B, ☰, przeciąganie obraca kamerę). Pokazuje się sam na ekranach dotykowych bez pada; Pauza → 📱 Pad na ekranie włącza go i wyłącza. Test: `node test/dotyk.js 1|2`.

Autokonfiguracja: `js/grafika.js` ma cztery poziomy jakości (Niska, Średnia, Wysoka, Najwyższa; start od Wysokiej, na telefonie od Średniej). Po awarii karty graficznej gra sama schodzi niżej (najpierw bez raytracingu), na końcu do wersji klasycznej; gdy przeglądarka chwilowo blokuje 3D, czeka i rusza sama. Ręcznie: Pauza → Grafika → Jakość. Awarie zapisują się w dzienniku Apache: `grep grafika- /var/log/apache2/other_vhosts_access.log`. Test: `node test/awaria.js`.
