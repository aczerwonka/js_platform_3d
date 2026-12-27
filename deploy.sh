#!/bin/bash
# Wgrywa grę na Raspberry Pi: ./deploy.sh [root@adres]     Sprawdzenie bez wgrywania: DRY=1 ./deploy.sh
# Dotyka wyłącznie /var/www/gry/gry/platformowka3d. Kafelek na stronie startowej pojawia się sam (game.json),
# więc index.html, nginx i pozostałe gry zostają nietknięte.
set -euo pipefail
cd "$(dirname "$0")"
HOST="${1:-root@192.168.1.210}"; IP="${HOST#*@}"; NAME=platformowka3d; D=/var/www/gry/gry; URL="http://$IP/gry/$NAME/"
node test/sim.js >/dev/null && echo "testy poziomów OK"
TMP=$(mktemp -d); trap 'rm -rf "$TMP"' EXIT
cp -R public/. "$TMP/"; find "$TMP" -name .DS_Store -delete
(cd "$TMP" && find . -type f | sed 's#^\./##' | sort) > "$TMP.list"; trap 'rm -rf "$TMP" "$TMP.list"' EXIT
find "$TMP" -type f \( -name '*.js' -o -name '*.css' -o -name '*.html' \) -exec gzip -9 -k -n -f {} \;   # nginx ma gzip_static: malina nic nie liczy
echo "plików: $(wc -l < "$TMP.list" | tr -d ' '), do pobrania przez przeglądarkę: $(find "$TMP" -name '*.gz' -exec cat {} + | wc -c | awk '{printf "%d KB", $1/1024}')"
[ -z "${DRY:-}" ] || { cat "$TMP.list"; echo "DRY: nic nie wgrano"; exit 0; }
# najpierw do katalogu tymczasowego, potem podmiana, więc gra nigdy nie jest w połowie wgrana
ssh "$HOST" "set -e; test -d $D; rm -rf $D/.$NAME.new; mkdir $D/.$NAME.new"
COPYFILE_DISABLE=1 tar -C "$TMP" --no-xattrs -cf - . | ssh "$HOST" "tar -xf - --no-same-owner -C $D/.$NAME.new"
ssh "$HOST" "set -e; cd $D; chmod -R u=rwX,go=rX .$NAME.new; rm -rf .$NAME.old; [ ! -d $NAME ] || mv $NAME .$NAME.old; mv .$NAME.new $NAME; rm -rf .$NAME.old"
bad=0
while read -r f; do
  read -r code type < <(curl -s -o /dev/null -H 'Accept-Encoding: gzip' -w '%{http_code} %{content_type}\n' "$URL$f")
  [ "$code" = 200 ] || { echo "ŹLE $code $f"; bad=1; }
  case "$f" in *.js) case "$type" in application/javascript*|text/javascript*) ;; *) echo "ZŁY MIME $type $f"; bad=1;; esac;; esac
done < "$TMP.list"
[ "$(curl -s -o /dev/null -w '%{http_code}' "$URL")" = 200 ] || bad=1
LISTA=$(curl -s "http://$IP/lista/gry/"); [[ "$LISTA" == *"\"$NAME\""* ]] || { echo "Brak na liście gier"; bad=1; }
[ $bad = 0 ] && echo "Gotowe, wszystkie pliki 200: $URL" || exit 1
