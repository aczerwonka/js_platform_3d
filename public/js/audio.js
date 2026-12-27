// Dźwięki i muzyka syntezowane na żywo (Web Audio), żadnych plików.
import { TUNES } from './music.js';
let ctx, master, mus, sfx, noise, tune = null, base = null, pos = 0, next = 0, vm = 0.7, vs = 0.8, duck = 1;
export function unlock() {
  try {
    if (!ctx) {
      const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return; ctx = new AC();
      const comp = ctx.createDynamicsCompressor(); comp.connect(ctx.destination); master = ctx.createGain(); master.gain.value = 0.6; master.connect(comp);
      mus = ctx.createGain(); sfx = ctx.createGain(); const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 3600; mus.connect(lp); lp.connect(master); sfx.connect(master); volumes(vm, vs);
      noise = ctx.createBuffer(1, ctx.sampleRate * 0.4, ctx.sampleRate); const d = noise.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
      setInterval(schedule, 70);
    }
    if (ctx.state === 'suspended') ctx.resume().catch(() => {});
  } catch { ctx = null; }
}
export function volumes(m, s) { vm = m; vs = s; if (!ctx) return; mus.gain.setTargetAtTime(m * m * 0.5 * duck, ctx.currentTime, 0.05); sfx.gain.setTargetAtTime(s * s * 0.9, ctx.currentTime, 0.03); }
export const quiet = (on) => { duck = on ? 0.4 : 1; volumes(vm, vs); };
export const suspend = () => { if (ctx?.state === 'running') ctx.suspend().catch(() => {}); };
export const state = () => ctx?.state;
const hz = (m) => 440 * 2 ** ((m - 69) / 12);
function note(f, t, len, type, vol, out = sfx, slide = 1) {
  const o = ctx.createOscillator(), g = ctx.createGain(); o.type = type; o.frequency.setValueAtTime(f, t); if (slide !== 1) o.frequency.exponentialRampToValueAtTime(f * slide, t + len);
  g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(vol, t + 0.01); g.gain.exponentialRampToValueAtTime(0.0001, t + len); o.connect(g); g.connect(out); o.start(t); o.stop(t + len + 0.02); o.onended = () => { o.disconnect(); g.disconnect(); };
}
function hiss(t, len, vol, f, out = sfx, type = 'highpass') { const s = ctx.createBufferSource(), g = ctx.createGain(), q = ctx.createBiquadFilter(); s.buffer = noise; q.type = type; q.frequency.value = f; g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0001, t + len); s.connect(q); q.connect(g); g.connect(out); s.start(t, Math.random() * 0.1, len); s.onended = () => { s.disconnect(); q.disconnect(); g.disconnect(); }; }
const seq = (t, ns, st, len, type, vol) => ns.forEach((n, i) => note(hz(n), t + i * st, len, type, vol));
const SFX = {
  coin: (t, v) => { seq(t, [81 + v, 85 + v, 93 + v], 0.045, 0.13, 'triangle', 0.22); },
  jump: (t) => { note(260, t, 0.2, 'triangle', 0.3, sfx, 2.3); },
  land: (t) => hiss(t, 0.07, 0.12, 500, sfx, 'lowpass'),
  boing: (t) => { note(150, t, 0.16, 'sine', 0.5, sfx, 2.6); note(390, t + 0.13, 0.3, 'sine', 0.35, sfx, 1.7); },
  stomp: (t) => { note(420, t, 0.14, 'square', 0.16, sfx, 0.35); note(hz(79), t + 0.09, 0.15, 'triangle', 0.25); },
  fly: (t) => note(300, t, 0.4, 'triangle', 0.3, sfx, 5),
  shoot: (t) => note(900, t, 0.12, 'sine', 0.25, sfx, 1.7),
  fireball: (t) => { note(420, t, 0.16, 'triangle', 0.28, sfx, 0.5); hiss(t, 0.12, 0.1, 1800); },
  stun: (t) => seq(t, [76, 72, 76, 72], 0.06, 0.1, 'sine', 0.22),
  knock: (t) => { note(300, t, 0.2, 'triangle', 0.4, sfx, 0.5); note(200, t + 0.1, 0.22, 'sine', 0.3, sfx, 1.8); },
  block: (t) => note(190, t, 0.09, 'square', 0.16, sfx, 0.7),
  brick: (t) => { hiss(t, 0.18, 0.3, 900, sfx, 'bandpass'); note(160, t, 0.12, 'square', 0.15, sfx, 0.5); },
  sprout: (t) => seq(t, [67, 71, 74, 79, 83], 0.055, 0.12, 'triangle', 0.24),
  power: (t) => { seq(t, [60, 64, 67, 72, 76, 79, 84], 0.055, 0.2, 'square', 0.11); },
  powerend: (t) => seq(t, [72, 67, 64], 0.09, 0.15, 'triangle', 0.2),
  star: (t) => { seq(t, [72, 76, 79, 84, 88, 91], 0.08, 0.35, 'triangle', 0.3); seq(t + 0.04, [60, 64, 67, 72, 76, 79], 0.08, 0.35, 'sine', 0.2); },
  flag: (t) => seq(t, [67, 72, 76, 79], 0.09, 0.25, 'triangle', 0.3),
  pipe: (t) => { for (let i = 0; i < 3; i++) note(420 - i * 90, t + i * 0.13, 0.14, 'square', 0.12, sfx, 0.6); },
  fall: (t) => note(700, t, 0.5, 'sine', 0.3, sfx, 0.3),
  bubble: (t) => seq(t, [72, 76, 79], 0.1, 0.2, 'sine', 0.22),
  pop: (t) => { note(500, t, 0.06, 'sine', 0.4, sfx, 2.5); hiss(t, 0.05, 0.12, 2500); },
  hot: (t) => { hiss(t, 0.25, 0.2, 2500); note(330, t, 0.25, 'sawtooth', 0.1, sfx, 2); },
  quake: (t) => { note(80, t, 0.3, 'sine', 0.6, sfx, 0.5); hiss(t, 0.15, 0.2, 300, sfx, 'lowpass'); },
  bosshit: (t) => { note(220, t, 0.3, 'square', 0.18, sfx, 2); seq(t + 0.12, [64, 67, 71], 0.07, 0.15, 'triangle', 0.25); },
  nav: (t) => note(hz(76), t, 0.06, 'triangle', 0.25),
  ok: (t) => seq(t, [72, 79], 0.07, 0.14, 'triangle', 0.28),
  back: (t) => seq(t, [72, 67], 0.07, 0.12, 'triangle', 0.22),
  hundred: (t) => { seq(t, [72, 76, 79, 84, 79, 84, 88], 0.09, 0.3, 'square', 0.12); for (let i = 0; i < 5; i++) hiss(t + 0.2 + i * 0.22, 0.25, 0.14, 1400); },
  firework: (t) => { note(300, t, 0.25, 'sine', 0.12, sfx, 4); hiss(t + 0.25, 0.35, 0.18, 1500); },
  win: (t) => { seq(t, [67, 67, 67, 72, 76, 74, 76, 79], 0.15, 0.32, 'square', 0.12); seq(t, [48, 55, 48, 52, 55, 53, 52, 48], 0.15, 0.3, 'triangle', 0.3); seq(t + 1.2, [84, 88, 91], 0.02, 0.9, 'triangle', 0.2); },
};
export function play(name, v = 0) { if (ctx?.state === 'running' && SFX[name] && vs > 0) SFX[name](ctx.currentTime, v); }
export function setTune(n) { base = n; pick(n); }
export function starTune(on) { pick(on ? 'star' : base); }
function pick(n) { const t = TUNES[n] || null; if (t === tune) return; tune = t; pos = 0; next = 0; }
export const stopTune = () => { tune = null; };
function schedule() {
  if (ctx?.state !== 'running' || !tune || vm <= 0) { next = 0; return; }
  const T = tune, st = 30 / T.bpm, n = T.scale.length, deg = (d) => T.root + T.scale[((d % n) + n) % n] + 12 * Math.floor(d / n);
  if (next < ctx.currentTime) next = ctx.currentTime + 0.05;
  while (next < ctx.currentTime + 0.25) {
    const i = pos % T.s.length, c = T.s[i], bar = Math.floor(i / 8), b = i % 8, ch = T.chords[bar % T.chords.length], rep = Math.floor(pos / T.s.length) % 2;
    if (c >= '0' && c <= '9') { let len = 1; while (T.s[i + len] === '-') len++; if (len === 1 && T.s[i + 1] === '.') len = 1.6; const f = hz(deg(+c) + 12); note(f, next, st * len + (T.bell ? 0.5 : 0.04), T.wave, T.wave === 'square' ? 0.13 : 0.34, mus); if (T.bell) note(f * 3, next, 0.25, 'sine', 0.06, mus); if (rep) note(hz(deg(+c + 2) + (T.bell ? 12 : 0)), next, st * len, 'triangle', 0.12, mus); }
    if (b === 0 || b === 4) note(hz(deg(b ? ch + 4 - (ch > 2 ? 7 : 0) : ch) - 24), next, st * 2.2, 'triangle', 0.5, mus); else if (b === 3 || b === 7) note(hz(deg(ch) - 24), next, st * 0.9, 'triangle', 0.3, mus);
    if (b % 2 === 0 && b) for (const k of [0, 2, 4]) note(hz(deg(ch + k) - (ch > 3 ? 12 : 0)), next, st * 0.7, 'triangle', 0.07, mus);
    const d = T.drum[b]; if (d === 'k') note(130, next, 0.12, 'sine', 0.6, mus, 0.35); else if (d === 's') hiss(next, 0.1, 0.2, 1500, mus); else if (d === 'h') hiss(next, 0.035, 0.1, 6000, mus);
    pos++; next += st;
  }
}
