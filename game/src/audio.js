// Mallowmere Garden — audio: tiny synthesised sounds, no audio files.
// A short blip per action, built on one shared AudioContext created on
// the first user gesture (browsers block audio before that).
let context = null;
let muted = false;

export function isMuted() {
  return muted;
}
export function toggleMute() {
  muted = !muted;
  return muted;
}
function ensureContext() {
  if (context) return context;
  try {
    const Ctor = window.AudioContext || window.webkitAudioContext;
    if (!Ctor) return null;
    context = new Ctor();
  } catch {
    return null;
  }
  return context;
}
function tone(freq, duration, type, volume, when = 0, slideTo = null) {
  if (muted) return;
  const ctx = ensureContext();
  if (!ctx || ctx.state === 'suspended') {
    if (ctx) void ctx.resume();
    if (!ctx || ctx.state === 'suspended') return;
  }
  const start = ctx.currentTime + when;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, start);
  if (slideTo !== null) osc.frequency.exponentialRampToValueAtTime(slideTo, start + duration);
  gain.gain.setValueAtTime(0.0001, start);
  gain.gain.exponentialRampToValueAtTime(volume, start + 0.015);
  gain.gain.exponentialRampToValueAtTime(0.0001, start + duration);
  osc.connect(gain).connect(ctx.destination);
  osc.start(start);
  osc.stop(start + duration + 0.05);
}

export function playDig() {
  tone(140, 0.12, 'triangle', 0.16, 0, 70);
}
export function playPlant() {
  tone(520, 0.1, 'sine', 0.14, 0, 760);
  tone(780, 0.12, 'sine', 0.1, 0.07, 990);
}
export function playWater() {
  tone(900, 0.09, 'sine', 0.1, 0, 500);
  tone(700, 0.09, 'sine', 0.09, 0.08, 420);
  tone(950, 0.12, 'sine', 0.08, 0.16, 560);
}
export function playHarvest() {
  tone(660, 0.1, 'triangle', 0.14);
  tone(880, 0.14, 'triangle', 0.14, 0.08);
}
export function playCoin() {
  tone(988, 0.09, 'square', 0.07);
  tone(1319, 0.16, 'square', 0.07, 0.08);
}
export function playError() {
  tone(180, 0.14, 'sawtooth', 0.07, 0, 120);
}
export function playDay() {
  tone(523, 0.12, 'sine', 0.12);
  tone(659, 0.12, 'sine', 0.12, 0.1);
  tone(784, 0.2, 'sine', 0.12, 0.2);
}
export function playWin() {
  [523, 659, 784, 1047].forEach((freq, i) => tone(freq, 0.22, 'triangle', 0.13, i * 0.13));
}
