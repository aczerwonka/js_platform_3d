// Dźwięk, cząsteczki i wibracje dla zdarzeń gry. Wspólne dla obu wersji.
import { POWERS } from './powerups.js';
import { rumble } from './input.js';
import { toast } from './ui/hud.js';
import * as snd from './audio.js';
export const S = { combo: 0, comboT: 0, hitstop: 0 }; // seria monet i krótkie zatrzymanie obrazu przy trafieniu
export function effect(e, { view, hero, cam }) {
  const fx = view.fx, { x, y, z } = e;
  switch (e.t) {
    case 'coin': S.combo = S.comboT > 0 ? Math.min(S.combo + 1, 10) : 0; S.comboT = 0.8; snd.play('coin', S.combo); fx.burst(x, y, z, 4, 3, { color: 0xffe57a, g: 6, life: 0.45, size: 0.7 }); break;
    case 'blockcoin': snd.play('coin', 2); view.popCoin(x, y, z); fx.burst(x, y + 1, z, 5, 3, { color: 0xffe57a, life: 0.5, size: 0.7 }); break;
    case 'jump': snd.play('jump'); hero.squash(4.5); fx.burst(x, y + 0.1, z, 5, 2.2, { color: 0xffffff, flat: true, g: 2, life: 0.35 }); break;
    case 'land': snd.play('land'); hero.squash(-Math.min(8, e.v * 0.5)); fx.burst(x, y + 0.1, z, 6, 3, { color: 0xffffff, flat: true, g: 2, life: 0.4 }); break;
    case 'boing': snd.play('boing'); hero.squash(8); fx.burst(x, y + 0.3, z, 10, 4, { color: 0xffa6d2 }); rumble(80, 0.2); break;
    case 'defeat': snd.play(e.how === 'fly' ? 'fly' : 'stomp'); fx.burst(x, y, z, 14, 5); view.popCoin(x, y + 0.6, z); S.hitstop = 0.05; rumble(90, 0.25); if (e.how === 'stomp') hero.squash(-5); break;
    case 'stun': snd.play('stun'); fx.burst(x, y, z, 8, 3, { color: 0x9fe8ff }); break;
    case 'shoot': snd.play(e.fire ? 'fireball' : 'shoot'); break;
    case 'shotend': fx.burst(x, y, z, 5, 2.5, { color: e.fire ? 0xff9d2e : 0xbff0ff, life: 0.35, size: 0.8 }); break;
    case 'knock': snd.play('knock'); fx.burst(x, y, z, 8, 4, { color: 0xffffff }); rumble(150, 0.35); cam.shake = 0.35; hero.squash(-4); break;
    case 'hot': snd.play('hot'); fx.burst(x, y, z, 12, 5, { color: 0xff7a2a }); break;
    case 'brick': snd.play('brick'); fx.burst(x, y, z, 12, 5, { color: 0xe88a4c, size: 1.6 }); cam.shake = 0.2; break;
    case 'sprout': snd.play('block'); snd.play('sprout'); fx.burst(x, y, z, 8, 3); break;
    case 'power': toast(POWERS[e.kind].icon, POWERS[e.kind].name); snd.play('power'); fx.burst(x, y, z, 22, 6); hero.squash(6); rumble(160, 0.3); if (e.kind === 'star') snd.starTune(true); break;
    case 'powerend': snd.play('powerend'); if (e.kind === 'star') snd.starTune(false); break;
    case 'fall': snd.play('fall'); break;
    case 'bubble': snd.play('bubble'); break;
    case 'pop': snd.play('pop'); fx.burst(x, y, z, 14, 4, { color: 0xc9f6ff, g: 4 }); hero.squash(-4); break;
    case 'quake': snd.play('quake'); cam.shake = 0.6; fx.burst(x, y + 0.2, z, 18, 7, { color: 0xffe0c0, flat: true, g: 3 }); rumble(120, 0.4); break;
    case 'bosshit': snd.play('bosshit'); fx.burst(x, y, z, 26, 8); cam.shake = 0.5; toast('💥', e.hp ? `Jeszcze ${e.hp}!` : 'Hurra!'); rumble(250, 0.5); break;
  }
}
