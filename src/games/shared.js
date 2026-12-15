// Small helpers shared by the canvas games
import { drawSprite } from '../lib/sprites.js';
export const PIXEL_FONT = "'Press Start 2P', Mitr, monospace";
export const THAI_FONT = "Mitr, Tahoma, sans-serif";
export const INK = '#2A1B4D';

export const rand = (a, b) => a + Math.random() * (b - a);
export const pick = (arr) => arr[Math.floor(Math.random() * arr.length)];
export const overlap = (a, b) => a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;

// Canvas with a fixed game size (W×H), drawn sharp on retina screens
export function setupCanvas(cvs, W, H) {
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  cvs.width = W * dpr;
  cvs.height = H * dpr;
  const ctx = cvs.getContext('2d');
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.imageSmoothingEnabled = false;
  return ctx;
}

// Turn a pointer event into game coordinates
export function toGame(cvs, e, W, H) {
  const r = cvs.getBoundingClientRect();
  return { x: ((e.clientX - r.left) / r.width) * W, y: ((e.clientY - r.top) / r.height) * H };
}

export function text(ctx, str, x, y, { size = 14, color = INK, align = 'left', font = PIXEL_FONT, shadow } = {}) {
  ctx.font = `${size}px ${font}`;
  ctx.textAlign = align;
  ctx.textBaseline = 'middle';
  if (shadow) {
    ctx.fillStyle = shadow;
    ctx.fillText(str, x + 3, y + 3);
  }
  ctx.fillStyle = color;
  ctx.fillText(str, x, y);
}

// A pixel panel with notched corners
export function panel(ctx, x, y, w, h, fill = '#FFFBF2', line = INK) {
  const p = 4;
  ctx.fillStyle = 'rgba(42,27,77,0.25)';
  ctx.fillRect(x + p, y + h + p, w - p * 2, p * 2);
  ctx.fillStyle = line;
  ctx.fillRect(x + p, y, w - p * 2, h + p * 2);
  ctx.fillRect(x, y + p, w, h);
  ctx.fillStyle = fill;
  ctx.fillRect(x + p, y + p, w - p * 2, h);
}

// Stepped hills that wrap around (offset scrolls them)
export function makeHills(cols, base, a1, a2, f1, f2, phase) {
  const hs = [];
  for (let i = 0; i < cols; i++) {
    const t = (2 * Math.PI * i) / cols;
    const h = base + a1 * Math.sin(f1 * t + phase) + a2 * Math.sin(f2 * t + phase * 1.7);
    hs.push(Math.max(4, Math.round(h / 6) * 6));
  }
  return hs;
}
export function drawHills(ctx, hs, cw, offset, groundY, color, W) {
  const total = hs.length * cw;
  const off = ((offset % total) + total) % total;
  ctx.fillStyle = color;
  const first = Math.floor(off / cw);
  for (let k = 0; k * cw - (off % cw) < W; k++) {
    const h = hs[(first + k) % hs.length];
    ctx.fillRect(k * cw - (off % cw), groundY - h, cw + 1, h);
  }
}

export const loadBest = (key) => Number(localStorage.getItem(key)) || 0;
export const saveBest = (key, v) => localStorage.setItem(key, String(v));
export const pad5 = (n) => String(Math.floor(n)).padStart(5, '0');

// ── Game colours for dark (A · Sunset Purple) and light (B · Sunny Meadow) mode ──
// Each game calls gameTheme() every frame, so switching mode recolours the game at once.
const GAME_THEMES = {
  dark: {
    sky: [[0, '#2A1B4D'], [0.55, '#7C4BA8'], [1, '#FF9FB8']],
    stars: '#FFF4C2',
    sun: { Y: '#FFE27A', O: '#FFB35E', P: '#FF8FB1' },
    cloud: { W: '#E9DCF5', S: '#B9A6E0' },
    far: '#6A4FB0', near: '#3F7E6A',
    sand: '#4B3A78', sandLine: '#B79CFF', pebble: '#6A55A0',
    grass: '#5FCB5F', grassSh: '#3F9E4A', dirt: '#8E5A35', grassLine: '#1A1033',
    hud: '#FFF4E0', ink: '#2A1B4D', dino: 'green',
    meteor: { D: '#140A2A', S: '#A898D8', M: '#6E5DA3', O: '#FF7A45', Y: '#FFD45E' },
    panel: '#FFFBF2', panelLine: '#2A1B4D', panelInk: '#2A1B4D', shadow: 'rgba(0,0,0,0.3)',
  },
  light: {
    sky: [[0, '#4FBFFF'], [0.6, '#A8E0FF'], [1, '#FFF3CC']],
    stars: null,
    sun: { Y: '#FFF3A6', O: '#FFD84D', P: '#FFB238' },
    cloud: { W: '#FFFFFF', S: '#D6ECFA' },
    far: '#8FD9A8', near: '#4FB86A',
    sand: '#F6DDB0', sandLine: '#1E3A5F', pebble: '#D9B47E',
    grass: '#7ED957', grassSh: '#4FAF3B', dirt: '#D39A5B', grassLine: '#1E3A5F',
    hud: '#1E3A5F', ink: '#1E3A5F', dino: 'orange',
    meteor: { D: '#2A1B4D', S: '#6E5DA3', M: '#3D2E6B', O: '#FF7A45', Y: '#FFD45E' },
    panel: '#FFFFFF', panelLine: '#1E3A5F', panelInk: '#1E3A5F', shadow: 'rgba(30,58,95,0.18)',
  },
};
export const gameTheme = () => GAME_THEMES[document.documentElement.dataset.theme === 'light' ? 'light' : 'dark'];

export function skyGradient(ctx, stops, h) {
  const g = ctx.createLinearGradient(0, 0, 0, h);
  stops.forEach(([at, c]) => g.addColorStop(at, c));
  return g;
}

// A few fixed stars for night skies
export function drawStars(ctx, color, W, maxY, t) {
  if (!color) return;
  ctx.fillStyle = color;
  for (let i = 0; i < 26; i++) {
    if ((Math.floor(t * 2) + i) % 7 === 0) continue; // twinkle
    const x = (i * 197) % W;
    const y = 8 + ((i * 89) % maxY);
    const s = i % 5 === 0 ? 4 : 2;
    ctx.fillRect(x, y, s, s);
  }
}

// Text with a pixel icon in front of it (used instead of emoji on canvas).
// (cx, cy) is the centre of the icon + text together. icon = an entry of ICONS in src/lib/icons.js
export function iconLabel(ctx, icon, str, cx, cy, { size = 14, color = INK, font = THAI_FONT, scale = 2, shadow, gap = 6 } = {}) {
  const iw = icon.rows[0].length * scale;
  const ih = icon.rows.length * scale;
  ctx.font = `${size}px ${font}`;
  const tw = str ? ctx.measureText(str).width : 0;
  const total = iw + (str ? gap + tw : 0);
  const x0 = cx - total / 2;
  const iy = Math.round(cy - ih / 2);
  drawSprite(ctx, icon.rows, icon.pal, Math.round(x0), iy, scale);
  if (str) text(ctx, str, x0 + iw + gap, cy, { size, color, font, shadow });
}
