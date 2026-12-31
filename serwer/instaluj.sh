#!/bin/bash
# Jednorazowe ustawienie Apache na serwerku: sudo serwer/instaluj.sh
# Zakłada /var/www/gry (właściciel: zwykły użytkownik, więc gry wgrywa się potem bez sudo), certyfikat https i stronę Apache.
# Cofnięcie: sudo a2dissite gry && sudo a2ensite 000-default && sudo systemctl reload apache2
set -euo pipefail
cd "$(dirname "$0")"; [ "$(id -u)" = 0 ] || { echo "Uruchom przez sudo"; exit 1; }
KTO="${SUDO_USER:-root}"
install -d -o "$KTO" -g "$KTO" /var/www/gry /var/www/gry/gry /var/www/gry/strony
if [ ! -f /etc/ssl/private/gry.key ]; then
  SAN="DNS:$(hostname),DNS:$(hostname).local,DNS:localhost,IP:127.0.0.1$(ip -4 -o addr show scope global | awk '$2 !~ /^(docker|br-|veth)/ {split($4,a,"/"); printf ",IP:%s", a[1]}')"
  (umask 077; openssl req -x509 -newkey rsa:2048 -nodes -days 3650 -subj "/CN=$(hostname)" -addext "subjectAltName=$SAN" -keyout /etc/ssl/private/gry.key -out /etc/ssl/certs/gry.crt 2>/dev/null); chmod 644 /etc/ssl/certs/gry.crt
fi
install -m 644 gry.conf /etc/apache2/sites-available/gry.conf
a2enmod -q ssl headers; a2dissite -q 000-default; a2ensite -q gry
apache2ctl configtest
systemctl restart apache2; systemctl is-active apache2
echo "Gotowe. Teraz bez sudo: serwer/wgraj.sh"
