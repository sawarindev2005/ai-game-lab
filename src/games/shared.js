// Small helpers shared by the canvas games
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
export function panel(ctx, x, y, w, h, fill = '#FFFBF2') {
  const p = 4;
  ctx.fillStyle = 'rgba(42,27,77,0.25)';
  ctx.fillRect(x + p, y + h + p, w - p * 2, p * 2);
  ctx.fillStyle = INK;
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
