#!/bin/bash
# Wgrywa na ten serwerek (bez sudo) stronę startową i grę:
#   serwer/wgraj.sh                                   ta gra
#   serwer/wgraj.sh katalog nazwa [gry|strony]        dowolny katalog z index.html; kafelek opisuje game.json / info.json
set -euo pipefail
TU="$(cd "$(dirname "$0")" && pwd)"; SRC="${1:-$TU/../public}"; NAME="${2:-platformowka3d}"; DZIAL="${3:-gry}"; ROOT="${ROOT:-/var/www/gry}"
[[ "$NAME" =~ ^[a-z0-9][a-z0-9_-]*$ ]] || { echo "Nazwa: tylko małe litery, cyfry, - i _"; exit 1; }
[[ "$DZIAL" =~ ^(gry|strony)$ ]] || { echo "Dział: gry albo strony"; exit 1; }
[ -f "$SRC/index.html" ] || { echo "Brak $SRC/index.html"; exit 1; }
D="$ROOT/$DZIAL"; [ -w "$D" ] || { echo "Najpierw: sudo $TU/instaluj.sh"; exit 1; }
# obok, a potem podmiana: gra nigdy nie jest w połowie wgrana
rm -rf "$D/.$NAME.new" "$D/.$NAME.old"; mkdir "$D/.$NAME.new"
tar -C "$SRC" --exclude=.git --exclude=node_modules --exclude=.DS_Store -cf - . | tar -xf - -C "$D/.$NAME.new"; chmod -R u=rwX,go=rX "$D/.$NAME.new"
[ ! -d "$D/$NAME" ] || mv "$D/$NAME" "$D/.$NAME.old"; mv "$D/.$NAME.new" "$D/$NAME"; rm -rf "$D/.$NAME.old"
install -m 644 "$TU/index.html" "$ROOT/index.html"
echo "Wgrane: /$DZIAL/$NAME/ ($(find "$D/$NAME" -type f | wc -l) plików)"
