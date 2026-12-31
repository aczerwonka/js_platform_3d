// Która wersja? ?wersja=1 klasyczna, ?wersja=2 (lub nic) nowa, której ekran tytułowy pozwala wybrać obie.
import { classicOnly } from './grafika.js';
const v = new URLSearchParams(location.search).get('wersja');
import(v === '1' || (classicOnly() && !v) ? './main.js' : './v2/main.js').catch((e) => { document.getElementById('load').textContent ||= 'Nie udało się uruchomić gry 😢'; throw e; });
