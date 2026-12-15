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
};
