# Fikuś w Krainie Gwiazd

Platformówka 3D dla dzieci (4-8 lat). Przeglądarka + pad Xbox, zero backendu, zero zewnętrznych zasobów, działa offline.

- `npm start` – podgląd na http://localhost:8124 (klawiatura: strzałki/WASD, spacja = A, X = B, Esc = Menu)
- `npm test` – bot przechodzi każdy poziom na prawdziwej fizyce: 3 gwiazdy i meta, bez power-upów
- `npm i && npm run test:browser` – test w Chrome z wirtualnym padem, zrzuty w `test/shots/`
- `./deploy.sh` – wgranie na Pi (`DRY=1 ./deploy.sh` tylko pokazuje, co by poszło)
- `?debug=1` – licznik FPS i skróty: `[` `]` poziomy, `0` mapa, `P` moc, `G` meta, `U` odblokuj wszystko; `?debug=1&level=3-2` od razu poziom

## Budowa
`sim.js`, `player.js`, `enemies.js`, `powerups.js`, `level.js` to czysta logika bez Three.js (ten sam kod gra i testuje się w Node).
`view.js`, `models.js`, `themes.js`, `geo.js`, `fx.js` rysują, `engine.js` pilnuje rozdzielczości 720p–4K, `camera.js` prowadzi kamerę.

## Nowy poziom
Dopisz obiekt w `public/js/levels/w<N>.js` (opis formatu na górze `public/js/level.js`) i bramę `drzwi` w `hub.js`, potem `npm test`.
Stałe skoku są w `public/js/const.js`: wysokość 3,1 m, zasięg 6,3 m; testy wymagają odstępów do 72% zasięgu.
