// Wersja 2: wspólny ekran tytułowy z wyborem wersji, krainy, balon, gwiazdy, menu.
import * as THREE from 'three';
import { eng, leave, hasExit, fullscreen, arm, chooseVersion, shell } from '../shell.js';
import { World, FORMS } from './world.js';
import { WorldView } from './view.js';
import { Hero2 } from './hero.js';
import { Orbit } from './camera.js';
import { LANDS, landById } from './krainy/index.js';
import { prog, storeProg, has, count, total } from './save.js';
import { save, store } from '../save.js';
import { inp, poll, rumble, vpad } from '../input.js';
import { effect, S } from '../effects.js';
import { POWERS } from '../powerups.js';
import { hud, toast, show } from '../ui/hud.js';
import { Menu } from '../ui/menu.js';
import { Post } from './gfx/post.js';
import { pbr } from './gfx/postacie.js';
import { paintTextures } from './gfx/faktury.js';
import { conf, storeConf, level, LEVELS, cycle, fail, failed, started, drained, screen as splash } from '../grafika.js';
import * as snd from '../audio.js';

const $ = (id) => document.getElementById(id), Q = new URLSearchParams(location.search), DEBUG = Q.has('debug');
pbr(); WorldView.r = eng.r; const lvl0 = conf.lvl; eng.limit(level().h); await paintTextures(eng.r, level().tex, async (k) => { await drained(eng.r.getContext()); splash('Ładowanie…', Math.round(k * 60) + '%'); }); eng.r.shadowMap.enabled = true; eng.r.shadowMap.type = THREE.BasicShadowMap; const post = new Post(eng.r); post.q = Math.min(level().q, save.aa ? 2 : 1); post.rt = level().rt ? prog.rt : conf.rt; post.shafts = prog.smugi; let force = false; // force: gracz sam włączył raytracing mimo zadyszki
eng.onchange = (h) => { if (dead || h >= 900) return; if (post.rt && post.q > 1) { if (force) return; post.rt = false; } else if (post.q > 0 && !(force && post.q === 2 && prog.rt)) post.q--; else return; eng.set(3); }; // słabszy sprzęt: najpierw raytracing, potem reszta efektów, na końcu mniej pikseli
const gfxItems = () => [ // zmiana jakości działa po wyjściu z tego menu: gra uruchamia się od nowa
  { icon: '🔆', label: 'Raytracing', on: post.rt && post.q > 1, note: prog.rt && !(post.rt && post.q > 1) ? 'wyłączył się sam, żeby gra była płynna' : 'światło odbite, cienie nieba, lustra', flip: () => { const on = !(post.rt && post.q > 1); prog.rt = post.rt = force = on; conf.rt = on && !level().rt; storeConf(); if (on) { post.q = 2; view.vox.update(g.p, true); } storeProg(); } },
  { icon: '🌤️', label: 'Smugi światła', on: post.shafts, note: 'promienie słońca w powietrzu', flip: () => { prog.smugi = post.shafts = !post.shafts; storeProg(); } },
  { icon: '❄️', label: 'Cząsteczki', on: prog.pyl, note: 'śnieg, iskry, mgła, dym', flip: () => { prog.pyl = view.fx.on = !prog.pyl; storeProg(); } },
  { icon: '🎚️', label: 'Jakość', on: true, text: LEVELS[Math.max(0, conf.lvl)].name, note: conf.lvl === lvl0 ? 'obniża się sama, gdy konsola nie daje rady' : 'po wyjściu z menu gra uruchomi się od nowa', flip: cycle },
];
const hero = new Hero2(), cam = new Orbit(); eng.cams.push(cam.cam); eng.resize();
let mode = 'title', g = null, view = null, land = null, busy = false, lock = 0, stick = true, demo = 0, pick = save.ver === 1 ? 1 : 0, dead = false, fest = 0;
const open = (l) => total() >= l.need || count(l.def.id) > 0;
for (const l of LANDS) l.sub = () => (open(l) ? `⭐ ${count(l.def.id)} / ${l.size}` : `⭐ ${total()} / ${l.need}`);

function load(l, fresh = false) {
  const old = view, id = l.def.id; land = l; g = new World(l.def, { flag: fresh ? -1 : prog.cp[id] ?? -1 }); g.L.stars.forEach((s) => { s.got = has(id, s.i); });
  view = new WorldView(g, { hero, gfx: save.aa ? 1 : 0.6 }); hero.crown.visible = prog.crown; hero.ang = Math.PI; cam.snap(g.p, g.L.spawnYaw || 0); cam.update(g, 0.001); view.fx.on = prog.pyl; view.update(0.016, cam.cam); if (post.rt && post.q > 1) view.vox.update(g.p, true); if (old) { eng.r.setRenderTarget(post.main || null); for (const on of [true, false]) { view.see(on); eng.r.compile(view.scene, cam.cam); } eng.r.setRenderTarget(null); old.dispose(); }
  snd.setTune(l.def.theme); S.combo = 0; stick = true;
}
function go(fn) { if (busy) return; busy = true; $('fade').classList.add('on'); setTimeout(() => { try { fn(); } finally { post.render(view, cam.cam); setTimeout(() => { $('fade').classList.remove('on'); busy = false; }, 60); } }, 300); }
const saveAll = () => { store(); storeProg(); };
function setMode(m) { mode = m; lock = 0.15; show('title', m === 'title'); show('hud', m !== 'title'); snd.quiet(m === 'pause'); if (m === 'pause') $('fade').classList.remove('on'); saveAll(); }
const enter = (id, fresh) => go(() => { const l = landById(id); prog.last = id; load(l, fresh); menu.close(); setMode('play'); toast(l.icon, l.name, 2.4); });
const menu = new Menu({
  save, gfx: gfxItems, gfxDone: () => { if (conf.lvl !== lvl0) { saveAll(); $('fade').classList.add('on'); setTimeout(() => location.reload(), 300); } }, worlds: LANDS, unlocked: () => LANDS.filter(open).at(-1).n, resume: () => { menu.close(); setMode('play'); }, volume: () => { snd.volumes(save.music / 10, save.sfx / 10); store(); },
  world: (n) => enter(LANDS[n - 1].def.id), version: () => { saveAll(); chooseVersion(); }, exit: hasExit && (() => { saveAll(); $('fade').classList.add('on'); snd.suspend(); setTimeout(leave, 250); }),
});
function addCoins(n) { const a = Math.floor(prog.coins / 100); prog.coins += n; const b = Math.floor(prog.coins / 100); if (b > a) { toast('🎆', `${b * 100} monet!`, 2.6); snd.play('hundred'); fest = 2; storeProg(); } }
const later = (icon, text) => { const at = land; setTimeout(() => { if (at === land) { toast(icon, text, 4); snd.play('hundred'); } }, 2700); };

function gotStar(e) {
  const id = land.def.id, before = LANDS.filter(open).length, isNew = !has(id, e.i), s = g.L.stars[e.i], p = g.p; prog.stars[id] = (prog.stars[id] || 0) | 1 << e.i; s.taken = s.got = true; storeProg();
  if (p.form) g.release(true); p.mode = 'star'; p.mt = 0; p.ground = p.climb = p.pole = null; hero.squash(5); S.hitstop = 0.08;
  snd.play('star'); if (isNew) snd.play('win'); toast('⭐', s.name + '!', 2.6); view.fx.burst(e.x, e.y, e.z, 40, 8, { color: 0xffdf3a, g: 7, life: 1.2 }); rumble(300, 0.4); if (isNew) fest = 1.4;
  const now = LANDS.filter(open).length; if (now > before) later('🎈', `Balon doleci do: ${LANDS[now - 1].name}!`);
  if (!prog.crown && LANDS.every((l) => count(l.def.id) >= l.size)) { prog.crown = hero.crown.visible = true; storeProg(); later('👑', 'Korona dla mistrza gwiazd!'); fest = 6; }
}
function events() {
  const fx = view.fx;
  for (const e of g.events) {
    const { x, y, z } = e;
    switch (e.t) {
      case 'count': addCoins(e.n); break;
      case 'star': gotStar(e); break;
      case 'flag': if (x < 200) { prog.cp[land.def.id] = e.i; storeProg(); } snd.play('flag'); fx.burst(x, y, z, 18, 5); break;
      case 'pipe': snd.play('pipe'); setTimeout(() => $('fade').classList.add('on'), 250); break;
      case 'pipeout': { const q = g.p.pipe.to; cam.snap(g.p, Math.atan2(q.fx, -q.fz)); snd.play('pipe'); setTimeout(() => $('fade').classList.remove('on'), 60); break; }
      case 'armata': snd.play('firework'); cam.shake = 0.5; rumble(220, 0.6); fx.burst(x, y, z, 26, 7, { color: 0xffffff }); break;
      case 'zamiana': snd.play('nav'); break;
      case 'chwyt': snd.play('land'); break;
      case 'salto': snd.play('fly'); fx.burst(x, y, z, 10, 4); break;
      case 'plusk': fx.burst(x, y, z, 12, 4, { color: 0xc9f2ff }); break;
      case 'czapka': snd.play('shoot'); break;
      case 'przejecie': snd.play('power'); toast(FORMS[e.kind].icon, FORMS[e.kind].name, 2.6); fx.burst(x, y, z, 24, 6); rumble(160, 0.3); break;
      case 'puszczenie': snd.play('pop'); fx.burst(x, y, z, 14, 5); break;
      case 'okruch': snd.play('coin', e.n * 2); toast('💠', `${e.n} / ${e.of}`, 1.4); fx.burst(x, y, z, 16, 5, { color: 0x9fe8ff }); break;
      case 'odkrycie': snd.play('hundred'); toast('✨', 'Pojawiła się gwiazda!', 2.6); fx.burst(x, y, z, 40, 8, { color: 0xffdf3a, life: 1.3 }); break;
      case 'przycisk': snd.play('block'); snd.play('sprout'); toast('🔴', 'Klik! Pojawiła się droga', 2.2); cam.shake = 0.3; break;
      case 'bossdone': snd.play('hundred'); fx.burst(x, y, z, 60, 10, { life: 1.4 }); toast('🎉', 'Gluciak lubi Fikusia!', 3); fest = 2; break;
      case 'szefstart': toast('👑', g.boss2.name, 2.8); setTimeout(() => { if (mode === 'play' && g.p.x > 1200 && g.boss2?.seen) toast('💡', `<small>${g.boss2.hint}</small>`, 4); }, 3000); snd.play('hundred'); break;
      case 'zmeczony': snd.play('sprout'); toast('⭐', 'Zmęczył się! Hop na głowę!', 2); break;
      case 'szefhit': snd.play('stomp'); S.hitstop = 0.09; cam.shake = 0.6; rumble(260, 0.7); hero.squash(4); fx.burst(x, y, z, 40, 9, { color: 0xffdf3a }); break;
      case 'szefkoniec': snd.play('win'); cam.shake = 0.8; rumble(500, 0.8); fx.burst(x, y + 1, z, 80, 12, { life: 1.6 }); toast('🎉', `${g.boss2.name} pokonany!`, 3.4); fest = 5; break;
      case 'lup': snd.play('block'); cam.shake = Math.max(cam.shake, 0.4); rumble(140, 0.5); fx.burst(x, y + 0.2, z, 22, 8, { color: 0xffffff, flat: true, g: 3 }); break;
      case 'rzut': snd.play('shoot'); break;
      case 'plask': snd.play('pop'); fx.burst(x, y + 0.3, z, 12, 5); break;
      case 'piorun': snd.play('firework'); cam.shake = Math.max(cam.shake, 0.3); fx.burst(x, y + 0.3, z, 16, 7, { color: 0xcfe0ff }); break;
      case 'bonk': snd.play('block'); break;
      default: effect(e, { view, hero, cam });
    }
  }
  g.events.length = 0;
}

let barS = ''; function bossBar() { const b = g.boss2, on = b && b.seen && !b.done && g.p.x > 1200, s = on ? `<b>${b.name}</b><span>${'❤️'.repeat(b.hp)}${'🖤'.repeat(4 - b.hp)}</span>` : ''; if (s === barS) return; barS = s; const e = $('szef'); e.innerHTML = s; e.style.display = on ? '' : 'none'; }
function drawTitle() { $('wybor').innerHTML = [['🏰', 'Wielka Przygoda', 'nowa wersja'], ['🦊', 'Klasyczna', 'poprzednia wersja']].map(([i, a, b], k) => `<div class="card${k === pick ? ' sel' : ''}"><i>${i}</i>${a}<br><small>${b}</small></div>`).join(''); }
function classic() { // ta sama strona i renderer, tylko inna gra: pełny ekran i dźwięk zostają
  dead = true; save.ver = 1; store(); shell.started = true; $('fade').classList.add('on');
  setTimeout(async () => { view.dispose(); post.free(); pbr(false); eng.limit(2160); eng.r.shadowMap.enabled = false; eng.r.autoClear = true; $('wybor').innerHTML = ''; show('title', false); try { await import('../main.js'); $('fade').classList.remove('on'); } catch (e) { console.error(e); location.search = '?wersja=1'; } }, 300);
}
const still = { mx: 0, mz: 0, jump: false, jumpHit: false, shootHit: false, cx: 0, cz: 1 }, ctl = { ...still };
function title(dt) {
  const s = inp.pads ? '🎮 Pad gotowy' : '🎮 Włącz pada i naciśnij dowolny przycisk'; if ($('padinfo').textContent !== s) $('padinfo').textContent = s;
  g.step(dt, still); g.events.length = 0; demo += dt; const p = g.p, a = Math.sin(demo * 0.2) * 0.45; hero.idle = 4.5; cam.cam.position.set(p.x + Math.sin(a) * 6.5, p.y + 1.6, p.z + Math.cos(a) * 6.5); cam.cam.lookAt(p.x, p.y + 1.1, p.z); view.update(dt, cam.cam);
  if (inp.nav?.x && lock <= 0) { pick = inp.nav.x > 0 ? 1 : 0; snd.play('nav'); drawTitle(); }
  if (inp.aHit && lock <= 0) { snd.unlock(); snd.play('ok'); fullscreen(); if (pick === 1) return classic(); save.ver = 2; cam.snap(p, g.L.spawnYaw || 0); stick = true; setMode('play'); toast(land.icon, land.name, 2.4); }
}
function update(dt) {
  lock = Math.max(0, lock - dt); poll(dt);
  if (inp.any) { arm(); snd.unlock(); $('pad').style.display = ''; $('pad').classList.remove('on'); }
  if (inp.lost) { if (mode === 'play') { menu.open(); setMode('pause'); } $('pad').classList.add('on'); $('pad').style.display = 'grid'; }
  if (inp.pads && $('pad').classList.contains('on')) { $('pad').classList.remove('on'); $('pad').style.display = ''; }
  if (busy) { view.update(dt, cam.cam); return; }
  if (mode === 'title') return title(dt);
  if (mode === 'pause') { if (lock <= 0) menu.input(inp); return; }
  if (inp.mHit && lock <= 0) { snd.play('ok'); menu.open(); setMode('pause'); return; }
  if (S.hitstop > 0) { S.hitstop -= dt; return; }
  if (g.near && inp.aHit && !stick && lock <= 0) { snd.play('pipe'); menu.open(); menu.mode = 'worlds'; menu.f = land.n - 1; menu.draw(); setMode('pause'); return; }
  const s = Math.sin(cam.yaw), c = Math.cos(cam.yaw), p = g.p; ctl.mx = inp.x * c - inp.y * s; ctl.mz = inp.x * s + inp.y * c; ctl.cx = -s; ctl.cz = c; ctl.shootHit = inp.bHit;
  if (stick) { if (!inp.a) stick = false; ctl.jump = ctl.jumpHit = false; } else { ctl.jump = inp.a; ctl.jumpHit = inp.aHit; }
  g.step(dt, ctl); events(); S.comboT -= dt; const fx = view.fx, W = { color: 0xffffff, flat: true };
  if (fest > 0) { fest -= dt; if (Math.random() < dt * 5) { fx.burst(p.x + (Math.random() - 0.5) * 9, p.y + 3 + Math.random() * 4, p.z + (Math.random() - 0.5) * 9, 18, 5, { g: 5, life: 1.1 }); snd.play('firework'); } }
  if (p.ground && Math.hypot(p.vx, p.vz) > 6 && Math.random() < dt * 9) fx.burst(p.x, p.y + 0.1, p.z, 1, 1, { ...W, g: -1, life: 0.4 });
  if (p.swim && Math.random() < dt * 7) fx.burst(p.x, g.L.waterY + 0.05, p.z, 1, 1.5, { ...W, g: 2, life: 0.5 });
  if (p.pow.star > 0 && Math.random() < dt * 22) fx.burst(p.x, p.y + 0.6, p.z, 1, 2, { g: 2 });
  cam.update(g, dt, inp, p.mode === 'star'); view.veil = cam.veil; view.update(dt, cam.cam);
  bossBar(); hud(dt, g, prog.coins, g.L.stars.map((q) => (q.got ? 1 : 0)), g.near && { id: 'balon', name: 'Leć balonem! 🎈', stars: [] });
}

$('wybor').addEventListener('click', (e) => { const c = e.target.closest('.card'); if (!c || mode !== 'title' || dead) return; pick = [...$('wybor').children].indexOf(c); drawTitle(); vpad.hit.a = true; }); // dotknięcie karty wybiera wersję i zaczyna
let last = 0, step = 1 / 60, errs = 0, dbgT = 0, worst = 0, cost = 0;
function loop(now) {
  if (dead || failed()) return; requestAnimationFrame(loop); if (eng.early(now)) return;
  const raw = (now - last) / 1000; last = now; if (!(raw > 0)) return;
  step = Math.abs(raw - step) > 0.012 ? Math.min(raw, 0.05) : step + (raw - step) * 0.15; const t0 = performance.now();
  try { update(step); if (dead) return; post.render(view, cam.cam); } catch (e) { if (errs++ < 5) console.error(e); if (errs > 200) fail('bledy'); return; }
  cost += (performance.now() - t0 - cost) * 0.05; if (!busy) eng.frame(raw);
  if (DEBUG) { worst = Math.max(worst, raw); if ((dbgT += raw) > 0.5) { const i = eng.r.info.render, p = g.p; $('dbg').textContent = `${eng.fps.toFixed(0)} FPS  najgorsza ${(worst * 1000).toFixed(0)}ms  JS ${cost.toFixed(1)}ms  ${eng.canvas.width}x${eng.canvas.height}  rys. ${i.calls}  trójk. ${(i.triangles / 1000).toFixed(0)}k  ${land.def.id}  ${p.x.toFixed(1)},${p.y.toFixed(1)},${p.z.toFixed(1)}\n[ ] krainy, P moc, U odblokuj, 1-9 do gwiazdy`; dbgT = worst = 0; } }
}
document.addEventListener('visibilitychange', () => { if (dead) return; if (document.hidden) { if (mode === 'play' && !busy) { menu.open(); setMode('pause'); } snd.suspend(); saveAll(); } else snd.unlock(); });
if (DEBUG) {
  $('dbg').style.display = 'block'; let pi = 0;
  addEventListener('keydown', (e) => { if (dead) return; const i = LANDS.indexOf(land), n = LANDS.length, P = Object.keys(POWERS), s = g.L.stars[e.key - 1]; if (e.key === ']') enter(LANDS[(i + 1) % n].def.id, true); else if (e.key === '[') enter(LANDS[(i + n - 1) % n].def.id, true); else if (e.key === 'p') g.gift(P[pi++ % P.length]); else if (e.key === 'u') { for (const l of LANDS) prog.stars[l.def.id] = (1 << l.size) - 1; } else if (s) { Object.assign(g.p, { x: s.x + 2.5, y: s.y + 1, z: s.z + 2.5, vy: 0, ground: null }); cam.snap(g.p); } });
}
snd.volumes(save.music / 10, save.sfx / 10);
const start = DEBUG && landById(Q.get('kraina')); load(start || landById(prog.last) || LANDS[0]); drawTitle(); setMode(start ? 'play' : 'title');
splash('Ładowanie…', '70%'); const BG = eng.r.getContext().getSupportedExtensions()?.includes('KHR_parallel_shader_compile'); await post.warm(view, cam.cam, (s, c) => BG ? Promise.race([eng.r.compileAsync(s, c), new Promise((r) => setTimeout(r, 20000))]) : eng.r.compile(s, c));
if (!failed()) { await drained(eng.r.getContext()); $('load').remove(); started(eng.r); } requestAnimationFrame(loop);
window.__game = { v: 2, post, get g() { return g; }, get view() { return view; }, get mode() { return mode; }, get land() { return land; }, get dead() { return dead; }, prog, save, eng, cam, enter, menu, LANDS, THREE };
