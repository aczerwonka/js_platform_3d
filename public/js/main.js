// Spina wszystko: ekran tytułowy, mapa, poziomy, pauza, wygrana.
import * as THREE from 'three';
import { Game } from './sim.js';
import { LevelView } from './view.js';
import { Hero } from './models.js';
import { Follow } from './camera.js';
import { Engine } from './engine.js';
import { inp, poll, rumble } from './input.js';
import { POWERS } from './powerups.js';
import { WORLDS, LEVELS, HUB, levelById, SLIP } from './levels/index.js';
import { save, store, starsOf, unlockedWorld, worldDone, totalStars } from './save.js';
import { hud, toast, show } from './ui/hud.js';
import { Menu } from './ui/menu.js';
import * as snd from './audio.js';

const $ = (id) => document.getElementById(id), Q = new URLSearchParams(location.search), DEBUG = Q.has('debug');
let eng; try { eng = new Engine($('c'), save.res, save.aa); } catch (e) { $('load').textContent = 'Ta przeglądarka nie obsługuje grafiki 3D 😢'; throw e; }
$('c').addEventListener('webglcontextlost', (e) => { e.preventDefault(); setTimeout(() => location.reload(), 500); });
// zapamiętaj rozdzielczość; gdy sprzęt jest bardzo słaby, następnym razem wyłącz wygładzanie
eng.onchange = (h) => { save.res = Math.min(h, 1080); store(); }; eng.onweak = () => { if (save.aa) { save.aa = false; store(); } };
const hero = new Hero(), cam = new Follow(); eng.cams.push(cam.cam); eng.resize();

let mode = 'title', g = null, view = null, def = null, busy = false, time = 0, lock = 0, hitstop = 0, combo = 0, comboT = 0, winT = 0, stick = true, demo = 0;
const isHub = () => def === HUB;
const themeOf = () => (isHub() ? 'hub' : def.boss ? 'boss' : def.theme);

function load(d, { at = null, fresh = false } = {}) {
  def = d; const old = view; // stary świat zwalniamy na końcu, żeby programy GPU przeszły do nowego bez ponownej kompilacji
  const opts = { slip: !!SLIP[d.theme], unlocked: unlockedWorld(WORLDS) };
  if (d !== HUB && !fresh && save.cp?.id === d.id) opts.flag = save.cp.i;
  g = new Game(d, opts);
  if (d === HUB && at) { const q = g.L.doors.find((o) => o.id === at); if (q) { g = new Game(d, { ...opts, spawn: { x: q.x, y: q.y, z: q.z + 2.2 } }); } }
  const st = starsOf(d.id); g.L.stars.forEach((s) => { s.got = !!st[s.i]; });
  view = new LevelView(g, { hero, gfx: save.aa ? 1 : 0.6, doorState: (id) => ({ stars: starsOf(id), done: !!save.done[id] }) });
  hero.crown.visible = save.crown; hero.ang = 0; g.p.face = d === HUB ? 0 : Math.PI; cam.snap(g.p, partUnder()); view.update(0.016, cam.cam); eng.r.compile(view.scene, cam.cam); old?.dispose();
  snd.setTune(themeOf()); winT = 0; combo = 0; stick = true;
}
const partUnder = () => g.groundAt(g.p.x, g.p.y + 0.2, g.p.z)?.part;

// przejście z przyciemnieniem
function go(fn) { if (busy) return; busy = true; $('fade').classList.add('on'); setTimeout(() => { try { fn(); } finally { eng.r.render(view.scene, cam.cam); setTimeout(() => { $('fade').classList.remove('on'); busy = false; }, 60); } }, 300); }
function setMode(m) { mode = m; lock = 0.15; show('title', m === 'title'); show('hud', m !== 'title'); snd.quiet(m === 'pause'); if (m === 'pause') $('fade').classList.remove('on'); store(); }
const enter = (id, fresh) => go(() => { const d = levelById(id); save.last = id; store(); load(d, { fresh }); setMode('play'); toast(WORLDS[+id[0] - 1].icon, d.name, 2.2); });
const toHub = (at = save.last) => go(() => { menu.close(); load(HUB, { at }); setMode('play'); celebrate(); });
const menu = new Menu({
  save, worlds: WORLDS, unlocked: () => unlockedWorld(WORLDS),
  resume: () => { menu.close(); setMode('play'); }, volume: () => { snd.volumes(save.music / 10, save.sfx / 10); store(); },
  world: (n) => toHub(`${n}-1`), exit: () => { store(); $('fade').classList.add('on'); snd.suspend(); setTimeout(leave, 250); },
  next: () => { const n = LEVELS[LEVELS.indexOf(def) + 1]; menu.close(); enter(n.id, true); }, map: () => toHub(def.id),
});
// Strona główna otwiera gry w ramce i czeka na 'wyjscie'; gra otwarta bezpośrednio wraca zwykłym linkiem do ../../index.html
function leave() { if (window.parent !== window) window.parent.postMessage('wyjscie', location.origin); else location.href = new URL('../../index.html', location.href.split(/[?#]/)[0]).href; }
let news = null; // co nowego odblokowało się po poziomie
function celebrate() { if (!news) return; const n = news; news = null; setTimeout(() => { toast(n.icon, n.text, 3.5); snd.play('hundred'); show5(); }, 700); }
const show5 = (n = 6) => { for (let i = 0; i < n; i++) setTimeout(() => { if (!view) return; const p = g.p; view.fx.burst(p.x + (Math.random() - 0.5) * 9, p.y + 3.5 + Math.random() * 3, p.z - 2 - Math.random() * 4, 22, 6, { g: 5, life: 1.1, size: 1.2 }); snd.play('firework'); }, i * 260); };

function win() {
  const first = !save.done[def.id], before = unlockedWorld(WORLDS); save.done[def.id] = 1; if (save.cp?.id === def.id) save.cp = null;
  const after = unlockedWorld(WORLDS);
  if (after > before) news = { icon: WORLDS[after - 1].icon, text: `Nowy świat: ${WORLDS[after - 1].name}!` };
  if (first && WORLDS.every(worldDone)) { save.crown = true; news = { icon: '👑', text: 'Korona dla mistrza gwiazd!' }; }
  store(); snd.stopTune(); snd.play('win'); rumble(400, 0.4); winT = 0.001; hero.squash(5);
}
function addCoins(n) { const a = Math.floor(save.coins / 100); save.coins += n; if (Math.floor(save.coins / 100) > a) { toast('🎆', `${Math.floor(save.coins / 100) * 100} monet!`, 2.6); snd.play('hundred'); show5(); store(); } }

function events() {
  const fx = view.fx;
  for (const e of g.events) {
    const { x, y, z } = e;
    switch (e.t) {
      case 'count': addCoins(e.n); break;
      case 'coin': combo = comboT > 0 ? Math.min(combo + 1, 10) : 0; comboT = 0.8; snd.play('coin', combo); fx.burst(x, y, z, 4, 3, { color: 0xffe57a, g: 6, life: 0.45, size: 0.7 }); break;
      case 'blockcoin': snd.play('coin', 2); view.popCoin(x, y, z); fx.burst(x, y + 1, z, 5, 3, { color: 0xffe57a, life: 0.5, size: 0.7 }); break;
      case 'jump': snd.play('jump'); hero.squash(4.5); fx.burst(x, y + 0.1, z, 5, 2.2, { color: 0xffffff, flat: true, g: 2, life: 0.35 }); break;
      case 'land': snd.play('land'); hero.squash(-Math.min(8, e.v * 0.5)); fx.burst(x, y + 0.1, z, 6, 3, { color: 0xffffff, flat: true, g: 2, life: 0.4 }); break;
      case 'boing': snd.play('boing'); hero.squash(8); fx.burst(x, y + 0.3, z, 10, 4, { color: 0xffa6d2 }); rumble(80, 0.2); break;
      case 'defeat': snd.play(e.how === 'fly' ? 'fly' : 'stomp'); fx.burst(x, y, z, 14, 5); view.popCoin(x, y + 0.6, z); hitstop = 0.05; rumble(90, 0.25); if (e.how === 'stomp') hero.squash(-5); break;
      case 'stun': snd.play('stun'); fx.burst(x, y, z, 8, 3, { color: 0x9fe8ff }); break;
      case 'shoot': snd.play(e.fire ? 'fireball' : 'shoot'); break;
      case 'shotend': fx.burst(x, y, z, 5, 2.5, { color: e.fire ? 0xff9d2e : 0xbff0ff, life: 0.35, size: 0.8 }); break;
      case 'knock': snd.play('knock'); fx.burst(x, y, z, 8, 4, { color: 0xffffff }); rumble(150, 0.35); cam.shake = 0.35; hero.squash(-4); break;
      case 'hot': snd.play('hot'); fx.burst(x, y, z, 12, 5, { color: 0xff7a2a }); break;
      case 'brick': snd.play('brick'); fx.burst(x, y, z, 12, 5, { color: 0xe88a4c, size: 1.6 }); cam.shake = 0.2; break;
      case 'sprout': snd.play('block'); snd.play('sprout'); fx.burst(x, y, z, 8, 3); break;
      case 'power': toast(POWERS[e.kind].icon, POWERS[e.kind].name); snd.play('power'); fx.burst(x, y, z, 22, 6); hero.squash(6); rumble(160, 0.3); if (e.kind === 'star') snd.starTune(true); break;
      case 'powerend': snd.play('powerend'); if (e.kind === 'star') snd.starTune(false); break;
      case 'star': { const s = (save.stars[def.id] ||= [0, 0, 0]), isNew = !s[e.i]; s[e.i] = 1; store(); snd.play('star'); toast('⭐', isNew ? 'Gwiazda!' : 'Hura!'); fx.burst(x, y, z, 30, 7, { color: 0xffdf3a, g: 7, life: 1.1 }); rumble(220, 0.35); hitstop = 0.08; break; }
      case 'flag': if (isHub()) break; save.cp = { id: def.id, i: g.flag }; store(); snd.play('flag'); fx.burst(x, y, z, 18, 5); break;
      case 'pipe': snd.play('pipe'); $('fade').classList.remove('on'); setTimeout(() => $('fade').classList.add('on'), 250); break;
      case 'pipeout': cam.snap(g.p, g.p.pipe.to.part); snd.play('pipe'); $('fade').classList.remove('on'); break;
      case 'fall': snd.play('fall'); break;
      case 'bubble': snd.play('bubble'); break;
      case 'pop': snd.play('pop'); fx.burst(x, y, z, 14, 4, { color: 0xc9f6ff, g: 4 }); hero.squash(-4); break;
      case 'quake': snd.play('quake'); cam.shake = 0.6; fx.burst(x, y + 0.2, z, 18, 7, { color: 0xffe0c0, flat: true, g: 3 }); rumble(120, 0.4); break;
      case 'bosshit': snd.play('bosshit'); fx.burst(x, y, z, 26, 8); cam.shake = 0.5; toast('💥', e.hp ? `Jeszcze ${e.hp}!` : 'Hurra!'); rumble(250, 0.5); break;
      case 'bossdone': snd.play('hundred'); fx.burst(x, y, z, 60, 10, { life: 1.4 }); toast('🎉', 'Gluciak lubi Fikusia!', 3); show5(); snd.setTune('hub'); break;
      case 'win': win(); break;
    }
  }
  g.events.length = 0;
}

const still = { mx: 0, mz: 0, jump: false, jumpHit: false, shootHit: false }, ctl = { ...still };
function update(dt) {
  time += dt; lock = Math.max(0, lock - dt); poll(dt);
  if (inp.any) { arm(); snd.unlock(); $('pad').style.display = ''; $('pad').classList.remove('on'); }
  if (inp.lost) { if (mode === 'play' && !winT) { menu.open(); setMode('pause'); } $('pad').classList.add('on'); $('pad').style.display = 'grid'; }
  if (inp.pads && $('pad').classList.contains('on')) { $('pad').classList.remove('on'); $('pad').style.display = ''; }
  if (busy) { view.update(dt, cam.cam); return; }
  if (mode === 'title') {
    $('padinfo').textContent !== (inp.pads ? '🎮 Pad gotowy' : '🎮 Włącz pada i naciśnij dowolny przycisk') && ($('padinfo').textContent = inp.pads ? '🎮 Pad gotowy' : '🎮 Włącz pada i naciśnij dowolny przycisk');
    g.step(dt, still); g.events.length = 0; view.update(dt, cam.cam); demo += dt; const p = g.p, a = Math.sin(demo * 0.25) * 0.5; hero.idle = 4.5; // Fikuś macha, kamera nisko, żeby było widać niebo
    cam.cam.position.set(p.x + Math.sin(a) * 6.5, p.y + 1.7, p.z + Math.cos(a) * 6.5); cam.cam.lookAt(p.x, p.y + 1.55, p.z);
    if (inp.aHit) { snd.unlock(); snd.play('ok'); snd.setTune('hub'); fullscreen(); cam.snap(p, partUnder()); setMode('play'); }
    return;
  }
  if (mode === 'pause' || mode === 'won') { if (lock <= 0) menu.input(inp); if (mode === 'pause') return; }
  if (mode === 'play' && inp.mHit && !winT && lock <= 0) { snd.play('ok'); menu.open(); setMode('pause'); return; }
  if (hitstop > 0) { hitstop -= dt; return; }
  // gałka względem kamery
  if (mode === 'play' && !winT) {
    const s = Math.sin(cam.yaw), c = Math.cos(cam.yaw); ctl.mx = inp.x * c - inp.y * s; ctl.mz = inp.x * s + inp.y * c; if (stick) { if (!inp.a) stick = false; ctl.jump = ctl.jumpHit = false; } else { ctl.jump = inp.a; ctl.jumpHit = inp.aHit; } ctl.shootHit = inp.bHit;
    if (isHub() && g.door && inp.aHit && !stick && lock <= 0) { snd.play('pipe'); hero.squash(6); enter(g.door.id); return; }
  } else Object.assign(ctl, still);
  g.step(dt, ctl); events(); comboT -= dt;
  if (winT) {
    winT += dt; if (Math.random() < dt * 5) view.fx.burst(g.p.x + (Math.random() - 0.5) * 10, g.p.y + 3 + Math.random() * 4, g.p.z - 1 - Math.random() * 3, 16, 5, { g: 5, life: 1.1 }); if (Math.random() < dt * 1.6) snd.play('firework');
    if (winT > 3 && mode === 'play') { const i = LEVELS.indexOf(def), n = LEVELS[i + 1], ok = n && +n.id[0] <= unlockedWorld(WORLDS) && !news; menu.win({ title: 'Brawo!', stars: starsOf(def.id), next: !!ok }); mode = 'won'; lock = 0.3; snd.setTune('hub'); }
  }
  if (g.p.ground && Math.hypot(g.p.vx, g.p.vz) > 6 && Math.random() < dt * 9) view.fx.burst(g.p.x, g.p.y + 0.1, g.p.z, 1, 1, { color: 0xffffff, g: -1, life: 0.4, flat: true });
  if (g.p.pow.star > 0 && Math.random() < dt * 22) view.fx.burst(g.p.x, g.p.y + 0.6, g.p.z, 1, 2, { g: 2 });
  if (save.crown && isHub() && Math.random() < dt * 6) view.fx.burst(g.p.x, g.p.y + 1.6, g.p.z, 1, 1.5, { color: 0xffe14d, g: 3 });
  cam.update(g.p, dt, winT > 0); view.update(dt, cam.cam, { win: winT > 0 });
  const d = g.door; hud(dt, g, save.coins, isHub() ? null : starsOf(def.id), d && { id: d.id, name: levelById(d.id).name, stars: starsOf(d.id) });
}

let last = 0, step = 1 / 60, errs = 0, dbgT = 0, worst = 0, cost = 0;
function loop(now) {
  requestAnimationFrame(loop);
  const raw = (now - last) / 1000; last = now; if (!(raw > 0)) return;
  step = Math.abs(raw - step) > 0.012 ? Math.min(raw, 0.05) : step + (raw - step) * 0.15; // wygładzony krok = równy ruch
  const t0 = performance.now();
  try { update(step); eng.r.render(view.scene, cam.cam); } catch (e) { if (errs++ < 5) console.error(e); if (errs > 200) location.reload(); return; }
  cost += (performance.now() - t0 - cost) * 0.05; if (!busy) eng.frame(raw);
  if (DEBUG) { worst = Math.max(worst, raw); if ((dbgT += raw) > 0.5) { const i = eng.r.info.render, p = g.p; $('dbg').textContent = `${eng.fps.toFixed(0)} FPS  najgorsza ${(worst * 1000).toFixed(0)}ms  JS ${cost.toFixed(1)}ms  ${eng.canvas.width}x${eng.canvas.height}  rys. ${i.calls}  trójk. ${(i.triangles / 1000).toFixed(0)}k  ${def.id}  część ${p.ground?.part?.i ?? '-'}  ${p.x.toFixed(1)},${p.y.toFixed(1)},${p.z.toFixed(1)}\n[ ] poprzedni/następny poziom, 0 mapa, P moc, G do mety, U odblokuj wszystko`; dbgT = worst = 0; } }
}

const topDoc = () => { try { return window.top.document; } catch { return document; } }; // w ramce: pełny ekran całej strony
async function fullscreen() { try { const d = topDoc(); if (!d.fullscreenElement) await d.documentElement.requestFullscreen?.({ navigationUI: 'hide' }); } catch { /* przeglądarka nie pozwala: gramy w oknie */ } }
addEventListener('pointerup', () => { snd.unlock(); fullscreen(); });
document.addEventListener('visibilitychange', () => { if (document.hidden) { if (mode === 'play' && !winT && !busy) { menu.open(); setMode('pause'); } snd.suspend(); store(); } else snd.unlock(); });
// B w Edge oznacza "wstecz": nie wychodź z gry
let armed = false; function arm() { if (armed) return; armed = true; try { history.pushState(1, ''); } catch { /* nieważne */ } } // dopiero po naciśnięciu, inaczej przeglądarka pomija wpis
addEventListener('popstate', () => { armed = false; }); addEventListener('pointerup', arm); addEventListener('keydown', arm);
if (!window.isSecureContext && !navigator.getGamepads) { const h = $('https'); h.href = 'https://' + location.host + location.pathname; h.style.display = 'block'; }

if (DEBUG) {
  $('dbg').style.display = 'block'; let pi = 0;
  addEventListener('keydown', (e) => { const i = LEVELS.indexOf(def), P = Object.keys(POWERS); if (e.key === ']') enter(LEVELS[(i + 1) % LEVELS.length].id, true); else if (e.key === '[') enter(LEVELS[(i - 1 + LEVELS.length) % LEVELS.length].id, true); else if (e.key === '0') toHub(); else if (e.key === 'p') g.gift(P[pi++ % P.length]); else if (e.key === 'g' && g.L.goal) { Object.assign(g.p, { x: g.L.goal.x, y: g.L.goal.y + 1, z: g.L.goal.z + 4 }); g.p.safe = { x: g.p.x, y: g.L.goal.y, z: g.p.z }; } else if (e.key === 'u') { for (const l of LEVELS) save.done[l.id] = 1; toHub(); } });
}
snd.volumes(save.music / 10, save.sfx / 10);
load(HUB, { at: save.last }); setMode('title');
if (DEBUG && levelById(Q.get('level'))) { load(levelById(Q.get('level')), { fresh: true }); setMode('play'); }
$('load').remove(); requestAnimationFrame(loop);
window.__game = { get g() { return g; }, get view() { return view; }, get mode() { return mode; }, get def() { return def; }, save, eng, cam, update, enter, toHub, menu, load, LEVELS, render: () => eng.r.render(view.scene, cam.cam), snd, totalStars, THREE };
