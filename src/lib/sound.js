// Tiny 8-bit sound effects made with the Web Audio API (no audio files needed)
let ctx = null;
let muted = localStorage.getItem('agl-muted') === '1';
const listeners = new Set();

export const isMuted = () => muted;
export function setMuted(m) {
  muted = m;
  localStorage.setItem('agl-muted', m ? '1' : '0');
  listeners.forEach((fn) => fn(m));
}
export function onMuteChange(fn) {
  listeners.add(fn);
  return () => listeners.delete(fn);
}

function audio() {
  if (!ctx) {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    ctx = new AC();
  }
  if (ctx.state === 'suspended') ctx.resume();
  return ctx;
}

export function beep(freq = 440, dur = 0.1, type = 'square', vol = 0.06, slideTo = null, delay = 0) {
  if (muted) return;
  const a = audio();
  if (!a) return;
  const t = a.currentTime + delay;
  const osc = a.createOscillator();
  const gain = a.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t + dur);
  gain.gain.setValueAtTime(vol, t);
  gain.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  osc.connect(gain).connect(a.destination);
  osc.start(t);
  osc.stop(t + dur + 0.02);
}

// White-noise burst (crashes, splats, gunshots)
let noiseBuf = null;
export function noise(dur = 0.2, vol = 0.15, freq = 1000, delay = 0) {
  if (muted) return;
  const a = audio();
  if (!a) return;
  if (!noiseBuf) {
    noiseBuf = a.createBuffer(1, a.sampleRate, a.sampleRate);
    const d = noiseBuf.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  }
  const t = a.currentTime + delay;
  const src = a.createBufferSource();
  src.buffer = noiseBuf;
  const filter = a.createBiquadFilter();
  filter.type = 'lowpass';
  filter.frequency.value = freq;
  const gain = a.createGain();
  gain.gain.setValueAtTime(vol, t);
  gain.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  src.connect(filter).connect(gain).connect(a.destination);
  src.start(t);
  src.stop(t + dur + 0.02);
}

// Looping engine hum: engineStart() → engineSet(rpm 0..1, load 0..1) → engineStop()
let eng = null;
export function engineStart() {
  if (eng) return;
  const a = audio();
  if (!a) return;
  const osc = a.createOscillator();
  const sub = a.createOscillator();
  const filter = a.createBiquadFilter();
  const gain = a.createGain();
  osc.type = 'sawtooth';
  sub.type = 'square';
  filter.type = 'lowpass';
  filter.frequency.value = 500;
  gain.gain.value = 0;
  osc.connect(filter);
  sub.connect(filter);
  filter.connect(gain).connect(a.destination);
  osc.start();
  sub.start();
  eng = { a, osc, sub, filter, gain };
}
export function engineSet(rpm = 0, load = 0) {
  if (!eng) return;
  const t = eng.a.currentTime;
  const f = 42 + rpm * 120;
  eng.osc.frequency.setTargetAtTime(f, t, 0.06);
  eng.sub.frequency.setTargetAtTime(f / 2, t, 0.06);
  eng.filter.frequency.setTargetAtTime(350 + load * 700 + rpm * 400, t, 0.08);
  eng.gain.gain.setTargetAtTime(muted ? 0 : 0.018 + load * 0.03, t, 0.08);
}
export function engineStop() {
  if (!eng) return;
  const { a, osc, sub, gain } = eng;
  gain.gain.setTargetAtTime(0, a.currentTime, 0.05);
  osc.stop(a.currentTime + 0.3);
  sub.stop(a.currentTime + 0.3);
  eng = null;
}

export const sfx = {
  jump: () => beep(420, 0.14, 'square', 0.05, 840),
  coin: () => { beep(988, 0.08, 'square', 0.05); beep(1319, 0.16, 'square', 0.05, null, 0.08); },
  point: () => { beep(660, 0.08, 'triangle', 0.07); beep(880, 0.12, 'triangle', 0.07, null, 0.09); },
  catch: () => beep(740, 0.07, 'triangle', 0.08, 1100),
  miss: () => beep(300, 0.12, 'triangle', 0.06, 200),
  hit: () => beep(220, 0.35, 'sawtooth', 0.07, 50),
  start: () => [523, 659, 784, 1047].forEach((f, i) => beep(f, 0.1, 'square', 0.04, null, i * 0.08)),
  over: () => [523, 415, 330, 262].forEach((f, i) => beep(f, 0.16, 'square', 0.05, null, i * 0.14)),
  click: () => beep(600, 0.05, 'square', 0.04),
  splat: () => { noise(0.18, 0.22, 900); beep(200, 0.14, 'square', 0.05, 70); },
  thud: () => { noise(0.12, 0.2, 300); beep(110, 0.12, 'triangle', 0.08, 50); },
  crash: () => { noise(0.7, 0.3, 700); beep(220, 0.5, 'sawtooth', 0.06, 40); noise(0.4, 0.2, 300, 0.15); },
  shoot: () => { noise(0.07, 0.14, 3500); beep(900, 0.05, 'square', 0.03, 300); },
  nitro: () => noise(0.35, 0.12, 1800),
  groan: () => beep(150 + Math.random() * 40, 0.4, 'triangle', 0.04, 90),
  buy: () => [784, 988, 1319].forEach((f, i) => beep(f, 0.08, 'square', 0.04, null, i * 0.06)),
  win: () => [523, 659, 784, 1047, 784, 1047, 1319].forEach((f, i) => beep(f, 0.14, 'square', 0.045, null, i * 0.11)),
};
