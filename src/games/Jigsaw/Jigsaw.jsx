import { useEffect, useRef } from 'react';
import {
  DINO, DINO_PALETTES, CLOUD, CLOUD_PAL, sunRows, SUN_PAL, EGG, EGG_PAL, METEOR, METEOR_PAL, STAR, STAR_PAL,
  APPLE, BANANA, GRAPE, FRUIT_PAL, BASKET, BASKET_PAL, PUZZLE, PUZZLE_PALS, drawSprite,
} from '../../lib/sprites.js';
import { sfx, beep } from '../../lib/sound.js';
import { setupCanvas, text, panel, rand, toGame, loadBest, saveBest, THAI_FONT, INK, gameTheme, makeHills, drawHills } from '../shared.js';

// ── ตั้งค่าเกม (ลองเปลี่ยนตัวเลขดูได้!) ──
const W = 800;
const H = 500;
const PUZ = 360; // ขนาดภาพจิ๊กซอว์
const BX = 30; // ตำแหน่งกระดาน
const BY = 116;
const TRAY = { x: 420, y: 20, w: 360, h: 460 }; // พื้นที่วางชิ้นส่วนที่ยังไม่ต่อ
const SNAP = 20; // วางห่างจากที่ถูกไม่เกินกี่พิกเซล ถึงจะดูดเข้าที่
// noGhost = ไม่มีภาพจางๆ บนกระดาน, rotate = ชิ้นส่วนหมุนมา ต้องแตะหมุนให้ตรงก่อน
const LEVELS = [
  { n: 3, name: 'ง่าย' },
  { n: 4, name: 'ปานกลาง' },
  { n: 5, name: 'ยาก' },
  { n: 6, name: 'ยากมาก', noGhost: true },
  { n: 8, name: 'สุดโหด', noGhost: true, rotate: true },
];
const RES = 2; // วาดชิ้นส่วนละเอียด 2 เท่า ให้คมบนจอมือถือ

// สุ่มแบบตายตัว (ภาพเหมือนเดิมทุกครั้ง)
const seeded = (seed) => () => {
  seed = (seed * 16807) % 2147483647;
  return (seed - 1) / 2147483646;
};

// ── ภาพจิ๊กซอว์ (วาดด้วยโค้ด ขนาด 360×360) ──
const PICTURES = [
  {
    name: 'ไดโนในทุ่งหญ้า',
    draw(p) {
      const sky = p.createLinearGradient(0, 0, 0, 280);
      sky.addColorStop(0, '#4FBFFF');
      sky.addColorStop(1, '#FFF3CC');
      p.fillStyle = sky;
      p.fillRect(0, 0, 360, 360);
      drawSprite(p, sunRows(14), SUN_PAL, 250, 26, 3);
      drawSprite(p, CLOUD, CLOUD_PAL, 20, 40, 5);
      drawSprite(p, CLOUD, CLOUD_PAL, 190, 120, 3);
      drawHills(p, makeHills(30, 70, 26, 10, 2, 5, 0.5), 12, 0, 270, '#8FD9A8', 360);
      drawHills(p, makeHills(30, 30, 14, 6, 3, 7, 2), 10, 40, 285, '#4FB86A', 360);
      p.fillStyle = '#7ED957';
      p.fillRect(0, 285, 360, 75);
      p.fillStyle = '#4FAF3B';
      for (let i = 0; i < 14; i++) p.fillRect((i * 53) % 360, 300 + ((i * 17) % 50), 14, 5);
      const r = seeded(7);
      for (let i = 0; i < 10; i++) {
        p.fillStyle = ['#FF5D6C', '#FFFFFF', '#FFD45E', '#FF8FB1'][i % 4];
        p.fillRect(Math.floor(r() * 340) + 10, 295 + Math.floor(r() * 55), 6, 6);
      }
      drawSprite(p, DINO.walk1, DINO_PALETTES.green, 40, 285 - 17 * 7, 7);
      drawSprite(p, EGG, EGG_PAL, 235, 285 - 9 * 5 + 8, 5);
      drawSprite(p, EGG, { ...EGG_PAL, Y: '#FF8FB1' }, 290, 285 - 9 * 4 + 14, 4);
    },
  },
  {
    name: 'ผจญภัยในอวกาศ',
    draw(p) {
      const sky = p.createLinearGradient(0, 0, 0, 360);
      sky.addColorStop(0, '#1A1033');
      sky.addColorStop(1, '#5A3A9E');
      p.fillStyle = sky;
      p.fillRect(0, 0, 360, 360);
      const r = seeded(3);
      for (let i = 0; i < 60; i++) {
        p.fillStyle = i % 5 ? '#FFFFFF' : '#FFD45E';
        const s = i % 7 === 0 ? 4 : 2;
        p.fillRect(Math.floor(r() * 360), Math.floor(r() * 280), s, s);
      }
      // ดวงจันทร์
      p.fillStyle = '#FFF4C2';
      p.beginPath(); p.arc(75, 75, 42, 0, Math.PI * 2); p.fill();
      p.fillStyle = '#E8D9A0';
      [[60, 62, 9], [90, 88, 7], [70, 98, 5]].forEach(([x, y, rr]) => { p.beginPath(); p.arc(x, y, rr, 0, Math.PI * 2); p.fill(); });
      // ดาวเคราะห์มีวงแหวน
      p.fillStyle = '#FF8FB1';
      p.beginPath(); p.arc(260, 140, 52, 0, Math.PI * 2); p.fill();
      p.fillStyle = '#FF6FA0';
      p.fillRect(212, 128, 96, 10);
      p.fillRect(216, 156, 88, 8);
      p.strokeStyle = '#FFD45E';
      p.lineWidth = 8;
      p.beginPath(); p.ellipse(260, 140, 92, 22, -0.3, 0, Math.PI * 2); p.stroke();
      drawSprite(p, METEOR, METEOR_PAL, 150, 40, 4);
      drawSprite(p, METEOR, METEOR_PAL, 30, 200, 3);
      drawSprite(p, STAR, STAR_PAL, 180, 210, 4);
      drawSprite(p, STAR, STAR_PAL, 310, 230, 2);
      // พื้นผิวดาว
      p.fillStyle = '#6E5DA3';
      p.beginPath(); p.ellipse(180, 380, 260, 100, 0, 0, Math.PI * 2); p.fill();
      p.fillStyle = '#4B3A78';
      [[100, 310, 20], [230, 300, 14], [300, 330, 18]].forEach(([x, y, rr]) => { p.beginPath(); p.ellipse(x, y, rr, rr * 0.4, 0, 0, Math.PI * 2); p.fill(); });
      drawSprite(p, DINO.walk2, DINO_PALETTES.blue, 140, 290 - 17 * 4, 4);
    },
  },
  {
    name: 'ปิกนิกผลไม้',
    draw(p) {
      // ผ้าปูลายตาราง
      for (let y = 0; y < 360; y += 30) for (let x = 0; x < 360; x += 30) {
        p.fillStyle = (x / 30 + y / 30) % 2 ? '#FFFFFF' : '#FF8A8A';
        p.fillRect(x, y, 30, 30);
      }
      p.fillStyle = 'rgba(255,93,108,0.25)';
      for (let i = 0; i < 360; i += 60) { p.fillRect(i, 0, 30, 360); p.fillRect(0, i, 360, 30); }
      drawSprite(p, BASKET, BASKET_PAL, 40, 190, 20);
      drawSprite(p, APPLE, FRUIT_PAL, 70, 110, 10);
      drawSprite(p, BANANA, FRUIT_PAL, 150, 100, 11);
      drawSprite(p, GRAPE, FRUIT_PAL, 230, 95, 11);
      drawSprite(p, APPLE, { ...FRUIT_PAL, R: '#6BD66B' }, 280, 290, 7);
      drawSprite(p, GRAPE, FRUIT_PAL, 20, 20, 5);
      drawSprite(p, APPLE, FRUIT_PAL, 290, 20, 6);
    },
  },
];

// รูปทรงจิ๊กซอว์: เดินตามขอบ ถ้า s = +1 มีหัวยื่นออก, -1 เป็นรูเว้าเข้า, 0 ขอบเรียบ
const edge = (path, ax, ay, bx, by, nx, ny, s, t) => {
  if (!s) { path.lineTo(bx, by); return; }
  const dx = bx - ax;
  const dy = by - ay;
  const P = (u, v) => [ax + dx * u + nx * v * s * t, ay + dy * u + ny * v * s * t];
  path.lineTo(...P(0.36, 0));
  path.bezierCurveTo(...P(0.42, 0.35), ...P(0.26, 1.0), ...P(0.5, 1.0));
  path.bezierCurveTo(...P(0.74, 1.0), ...P(0.58, 0.35), ...P(0.64, 0));
  path.lineTo(bx, by);
};
const piecePath = (w, h, e, t) => {
  const path = new Path2D();
  path.moveTo(0, 0);
  edge(path, 0, 0, w, 0, 0, -1, e.top, t);
  edge(path, w, 0, w, h, 1, 0, e.right, t);
  edge(path, w, h, 0, h, 0, 1, e.bottom, t);
  edge(path, 0, h, 0, 0, -1, 0, e.left, t);
  path.closePath();
  return path;
};

export default function Jigsaw() {
  const ref = useRef(null);

  useEffect(() => {
    const cvs = ref.current;
    const ctx = setupCanvas(cvs, W, H);
    const hitCtx = document.createElement('canvas').getContext('2d'); // ใช้เช็กว่าคลิกโดนชิ้นไหน

    // วาดภาพทั้ง 3 ไว้ล่วงหน้า (ละเอียด 2 เท่า)
    const PIC_IMG = PICTURES.map((pic) => {
      const c = document.createElement('canvas');
      c.width = PUZ * RES;
      c.height = PUZ * RES;
      const p = c.getContext('2d');
      p.imageSmoothingEnabled = false;
      p.scale(RES, RES);
      pic.draw(p);
      return c;
    });

    let pic = 0;
    let level = 1;
    let g;
    let zones = [];
    let dragging = null; // { piece, ox, oy, id }
    let peek = false; // กดค้างปุ่ม "ดูภาพ"

    // ── ตัดภาพเป็นชิ้นจิ๊กซอว์ ──
    const makePieces = () => {
      const n = LEVELS[level].n;
      const w = PUZ / n;
      const t = w * 0.22;
      const pad = Math.ceil(t + 3);
      const hEdge = Array.from({ length: n }, () => Array.from({ length: n }, () => (Math.random() < 0.5 ? 1 : -1)));
      const vEdge = Array.from({ length: n }, () => Array.from({ length: n }, () => (Math.random() < 0.5 ? 1 : -1)));
      const pieces = [];
      for (let r = 0; r < n; r++) {
        for (let c = 0; c < n; c++) {
          const e = {
            top: r === 0 ? 0 : -hEdge[r - 1][c],
            bottom: r === n - 1 ? 0 : hEdge[r][c],
            left: c === 0 ? 0 : -vEdge[r][c - 1],
            right: c === n - 1 ? 0 : vEdge[r][c],
          };
          const path = piecePath(w, w, e, t);
          // วาดชิ้นนี้ลงแคนวาสของมันเอง
          const cv = document.createElement('canvas');
          cv.width = (w + pad * 2) * RES;
          cv.height = (w + pad * 2) * RES;
          const pc = cv.getContext('2d');
          pc.scale(RES, RES);
          pc.translate(pad, pad);
          pc.save();
          pc.clip(path);
          pc.drawImage(PIC_IMG[pic], -c * w, -r * w, PUZ, PUZ);
          pc.restore();
          pc.strokeStyle = 'rgba(255,255,255,0.55)';
          pc.lineWidth = 2;
          pc.stroke(path);
          pc.strokeStyle = 'rgba(42,27,77,0.75)';
          pc.lineWidth = 1;
          pc.stroke(path);
          pieces.push({
            r, c, cv, path, pad, w,
            hx: BX + c * w, hy: BY + r * w, // ตำแหน่งที่ถูก
            x: rand(TRAY.x + 10, TRAY.x + TRAY.w - w - 10),
            y: rand(TRAY.y + 10, TRAY.y + TRAY.h - w - 10),
            placed: false,
            rot: LEVELS[level].rotate ? Math.floor(Math.random() * 4) : 0, // หมุนกี่รอบ (รอบละ 90°)
          });
        }
      }
      // สลับลำดับ ชิ้นจะได้ไม่เรียงกัน
      for (let i = pieces.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [pieces[i], pieces[j]] = [pieces[j], pieces[i]];
      }
      return pieces;
    };

    const bestKey = () => `agl-jigsaw-best-${LEVELS[level].n}`;
    const fmt = (s) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;

    const newGame = (mode) => {
      g = { mode, pieces: mode === 'playing' ? makePieces() : [], time: 0, moves: 0, placed: 0, parts: [], anim: 0, winAt: 0, newBest: false, flash: [] };
      dragging = null;
    };
    newGame('menu');
    const startGame = () => { newGame('playing'); sfx.start(); };

    const win = () => {
      g.mode = 'win';
      g.winAt = performance.now();
      const best = loadBest(bestKey());
      const secs = Math.max(1, Math.round(g.time));
      if (!best || secs < best) { saveBest(bestKey(), secs); g.newBest = true; }
      sfx.win();
      for (let i = 0; i < 80; i++) {
        g.parts.push({
          x: BX + PUZ / 2, y: BY + PUZ / 2, vx: rand(-320, 320), vy: rand(-420, -80), life: rand(1, 2),
          c: ['#FF5D6C', '#FFD45E', '#7FD8FF', '#8CE3A8', '#B79CFF', '#FF8FB1'][i % 6], s: 6,
        });
      }
    };

    const update = (dt) => {
      g.anim += dt;
      for (const q of g.parts) { q.x += q.vx * dt; q.y += q.vy * dt; q.vy += 500 * dt; q.life -= dt; }
      g.parts = g.parts.filter((q) => q.life > 0);
      for (const f of g.flash) f.life -= dt;
      g.flash = g.flash.filter((f) => f.life > 0);
      if (g.mode === 'playing') g.time += dt;
    };

    // ── วาด ──
    const button = (x, y, w, h, label, onClick, { fill = '#FFFFFF', size = 15, on = false, hold = false } = {}) => {
      const th = gameTheme();
      panel(ctx, x, y, w, h, on ? '#FFD45E' : fill, th.panelLine);
      text(ctx, label, x + w / 2, y + h / 2 + 2, { size, align: 'center', font: THAI_FONT, color: INK });
      zones.push({ x, y, w, h, onClick, hold });
    };

    const drawMenu = (th) => {
      panel(ctx, 24, 18, W - 48, H - 40, th.panel, th.panelLine);
      text(ctx, 'JIGSAW', W / 2, 52, { size: 24, align: 'center', color: '#4DA8FF', shadow: th.panelInk });
      text(ctx, 'เลือกภาพ', W / 2, 88, { size: 18, align: 'center', font: THAI_FONT, color: th.panelInk });
      PICTURES.forEach((pc, i) => {
        const sel = i === pic;
        const x = 110 + i * 210;
        const y = 104 + (sel ? Math.round(Math.sin(g.anim * 4) * 3) : 0); // ภาพที่เลือกลอยขึ้นลงเบาๆ
        ctx.fillStyle = sel ? '#E0892B' : INK;
        ctx.fillRect(x - (sel ? 6 : 3), y - (sel ? 6 : 3), 160 + (sel ? 12 : 6), 160 + (sel ? 12 : 6));
        ctx.drawImage(PIC_IMG[i], x, y, 160, 160);
        text(ctx, pc.name, x + 80, y + 182, { size: 15, align: 'center', font: THAI_FONT, color: sel ? '#E0892B' : th.panelInk });
        zones.push({ x: x - 6, y: y - 6, w: 172, h: 200, onClick: () => { pic = i; sfx.click(); } });
      });
      text(ctx, 'เลือกความยาก', W / 2, 300, { size: 18, align: 'center', font: THAI_FONT, color: th.panelInk });
      LEVELS.forEach((lv, i) => {
        const x = 60 + i * 140;
        button(x, 338, 130, 46, `${lv.n}×${lv.n} ${lv.name}`, () => { level = i; sfx.click(); }, { on: i === level, fill: i >= 3 ? '#FFD6DC' : '#F1EAFF', size: 14 });
        const b = loadBest(`agl-jigsaw-best-${lv.n}`);
        text(ctx, b ? `ดีที่สุด ${fmt(b)}` : '—', x + 65, 402, { size: 13, align: 'center', font: THAI_FONT, color: th.panelInk });
      });
      const lv = LEVELS[level];
      if (lv.rotate) text(ctx, 'ชิ้นส่วนหมุนมา! แตะชิ้นเพื่อหมุนให้ตรง', W / 2, 322, { size: 13, align: 'center', font: THAI_FONT, color: '#FF5D6C' });
      else if (lv.noGhost) text(ctx, 'ไม่มีภาพจางๆ บนกระดานช่วย!', W / 2, 322, { size: 13, align: 'center', font: THAI_FONT, color: '#FF5D6C' });
      button(W / 2 - 100, 418, 200, 44, 'เริ่มต่อจิ๊กซอว์!', startGame, { size: 18, fill: '#8CE3A8' });
    };

    const drawPiece = (pc, lift) => {
      const sz = pc.cv.width / RES;
      ctx.save();
      if (lift) {
        ctx.shadowColor = 'rgba(0,0,0,0.35)';
        ctx.shadowBlur = 10;
        ctx.shadowOffsetX = 4;
        ctx.shadowOffsetY = 6;
      }
      // หมุนรอบจุดกลางชิ้น
      ctx.translate(pc.x + pc.w / 2 - (lift ? 2 : 0), pc.y + pc.w / 2 - (lift ? 4 : 0));
      if (pc.rot) ctx.rotate((pc.rot * Math.PI) / 2);
      ctx.drawImage(pc.cv, -pc.w / 2 - pc.pad, -pc.w / 2 - pc.pad, sz, sz);
      ctx.restore();
    };

    const draw = () => {
      const th = gameTheme();
      const dark = document.documentElement.dataset.theme !== 'light';
      zones = [];
      ctx.fillStyle = dark ? '#2A1F4A' : '#F6E7C8';
      ctx.fillRect(0, 0, W, H);
      ctx.fillStyle = dark ? '#33275A' : '#EEDDB8';
      for (let y = 0; y < H; y += 40) for (let x = (y / 40) % 2 ? 0 : 40; x < W; x += 80) ctx.fillRect(x, y, 40, 40);
      // ชิ้นจิ๊กซอว์จางๆ ลอยไปมาเป็นฉากหลัง
      ctx.globalAlpha = dark ? 0.18 : 0.25;
      const pals = Object.values(PUZZLE_PALS);
      for (let i = 0; i < 8; i++) {
        const x = ((i * 211 + g.anim * (8 + i * 2)) % (W + 80)) - 60;
        const y = 30 + ((i * 131) % (H - 80)) + Math.sin(g.anim + i) * 12;
        drawSprite(ctx, PUZZLE, pals[i % pals.length], x, y, 3 + (i % 2));
      }
      ctx.globalAlpha = 1;

      if (g.mode === 'menu') { drawMenu(th); return; }

      // ถาดวางชิ้นส่วน
      ctx.fillStyle = dark ? 'rgba(255,255,255,0.05)' : 'rgba(30,58,95,0.06)';
      ctx.fillRect(TRAY.x, TRAY.y, TRAY.w, TRAY.h);
      // กระดาน + ภาพจางๆ ช่วยดู
      ctx.fillStyle = INK;
      ctx.fillRect(BX - 6, BY - 6, PUZ + 12, PUZ + 12);
      ctx.fillStyle = dark ? '#3A2C6E' : '#FFFFFF';
      ctx.fillRect(BX, BY, PUZ, PUZ);
      if (!LEVELS[level].noGhost) {
        ctx.globalAlpha = 0.18;
        ctx.drawImage(PIC_IMG[pic], BX, BY, PUZ, PUZ);
        ctx.globalAlpha = 1;
      }
      const n = LEVELS[level].n;
      ctx.strokeStyle = dark ? 'rgba(255,255,255,0.12)' : 'rgba(30,58,95,0.12)';
      ctx.lineWidth = 1;
      for (let i = 1; i < n; i++) {
        ctx.beginPath(); ctx.moveTo(BX + (i * PUZ) / n, BY); ctx.lineTo(BX + (i * PUZ) / n, BY + PUZ); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(BX, BY + (i * PUZ) / n); ctx.lineTo(BX + PUZ, BY + (i * PUZ) / n); ctx.stroke();
      }

      // ชิ้นที่วางแล้วอยู่ล่าง ชิ้นที่ยังไม่วางอยู่บน
      for (const pc of g.pieces) if (pc.placed) drawPiece(pc, false);
      for (const f of g.flash) {
        ctx.globalAlpha = f.life / 0.4;
        ctx.fillStyle = '#FFFFFF';
        ctx.fillRect(f.x, f.y, f.w, f.w);
        ctx.globalAlpha = 1;
      }
      if (peek) {
        ctx.globalAlpha = 0.75;
        ctx.drawImage(PIC_IMG[pic], BX, BY, PUZ, PUZ);
        ctx.globalAlpha = 1;
      }
      for (const pc of g.pieces) if (!pc.placed && (!dragging || dragging.piece !== pc)) drawPiece(pc, false);
      if (dragging) drawPiece(dragging.piece, true);

      for (const q of g.parts) { ctx.fillStyle = q.c; ctx.fillRect(q.x, q.y, q.s, q.s); }

      // HUD
      const total = g.pieces.length;
      text(ctx, `เวลา ${fmt(g.time)}`, BX, 34, { size: 18, font: THAI_FONT, color: th.hud });
      text(ctx, `วางแล้ว ${g.placed}/${total}`, BX, 64, { size: 16, font: THAI_FONT, color: th.hud });
      ctx.fillStyle = INK;
      ctx.fillRect(BX, 82, 200, 12);
      ctx.fillStyle = '#8CE3A8';
      ctx.fillRect(BX + 2, 84, (196 * g.placed) / total, 8);
      button(BX + 216, 22, 76, 36, 'ดูภาพ', () => {}, { on: peek, fill: '#E4D8FF', size: 14, hold: true });
      button(BX + 300, 22, 60, 36, 'เมนู', () => { newGame('menu'); sfx.click(); }, { size: 14 });
      text(ctx, '(กดค้าง)', BX + 254, 72, { size: 11, align: 'center', font: THAI_FONT, color: th.hud });
      if (LEVELS[level].rotate) text(ctx, 'แตะชิ้น = หมุน', BX + 330, 72, { size: 12, align: 'center', font: THAI_FONT, color: '#FF8FB1' });

      if (g.mode === 'win') {
        panel(ctx, 210, 130, 380, 230, th.panel, th.panelLine);
        text(ctx, 'ต่อเสร็จแล้ว!', W / 2, 172, { size: 28, align: 'center', font: THAI_FONT, color: '#3FAE6A', shadow: th.panelInk });
        text(ctx, `ใช้เวลา ${fmt(g.time)} · หยิบ ${g.moves} ครั้ง`, W / 2, 214, { size: 17, align: 'center', font: THAI_FONT, color: th.panelInk });
        const b = loadBest(bestKey());
        text(ctx, g.newBest ? 'สถิติใหม่!' : `ดีที่สุด ${fmt(b)}`, W / 2, 244, { size: 17, align: 'center', font: THAI_FONT, color: g.newBest ? '#E0892B' : th.panelInk });
        if (performance.now() - g.winAt > 700) {
          button(240, 280, 150, 48, 'เล่นอีกครั้ง', startGame, { fill: '#8CE3A8' });
          button(410, 280, 150, 48, 'เลือกภาพใหม่', () => { newGame('menu'); sfx.click(); });
        }
      }
    };

    let raf;
    let last = performance.now();
    const loop = (now) => {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      update(dt);
      draw();
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);

    // ── ลากชิ้นส่วน ──
    const hitPiece = (p) => {
      for (let i = g.pieces.length - 1; i >= 0; i--) {
        const pc = g.pieces[i];
        if (pc.placed) continue;
        // แปลงจุดที่แตะ ให้เป็นพิกัดของชิ้น (หมุนกลับ)
        const h = pc.w / 2;
        let lx = p.x - (pc.x + h);
        let ly = p.y - (pc.y + h);
        for (let k = 0; k < pc.rot; k++) [lx, ly] = [ly, -lx];
        if (hitCtx.isPointInPath(pc.path, lx + h, ly + h)) return pc;
      }
      return null;
    };
    const onPointerDown = (e) => {
      e.preventDefault();
      const p = toGame(cvs, e, W, H);
      const z = zones.find((zz) => p.x >= zz.x && p.x <= zz.x + zz.w && p.y >= zz.y && p.y <= zz.y + zz.h);
      if (z) {
        if (z.hold) { peek = true; return; }
        z.onClick();
        return;
      }
      if (g.mode !== 'playing') return;
      const pc = hitPiece(p);
      if (!pc) return;
      // ยกชิ้นนี้ขึ้นมาอยู่บนสุด
      g.pieces.splice(g.pieces.indexOf(pc), 1);
      g.pieces.push(pc);
      dragging = { piece: pc, ox: p.x - pc.x, oy: p.y - pc.y, id: e.pointerId, sx: p.x, sy: p.y, moved: false };
      g.moves++;
      beep(520, 0.04, 'triangle', 0.04);
      try { cvs.setPointerCapture(e.pointerId); } catch { /* ไม่เป็นไร */ }
    };
    const onPointerMove = (e) => {
      if (!dragging || e.pointerId !== dragging.id) return;
      const p = toGame(cvs, e, W, H);
      const pc = dragging.piece;
      if (Math.hypot(p.x - dragging.sx, p.y - dragging.sy) > 6) dragging.moved = true;
      pc.x = Math.max(-pc.w / 2, Math.min(W - pc.w / 2, p.x - dragging.ox));
      pc.y = Math.max(-pc.w / 2, Math.min(H - pc.w / 2, p.y - dragging.oy));
    };
    const onPointerUp = (e) => {
      peek = false;
      if (!dragging || e.pointerId !== dragging.id) return;
      const pc = dragging.piece;
      const tapped = !dragging.moved;
      dragging = null;
      // ด่านสุดโหด: แตะเฉยๆ (ไม่ลาก) = หมุนชิ้น 90°
      if (tapped && LEVELS[level].rotate) {
        pc.rot = (pc.rot + 1) % 4;
        beep(700, 0.05, 'square', 0.035, 900);
        return;
      }
      if (pc.rot === 0 && Math.hypot(pc.x - pc.hx, pc.y - pc.hy) < SNAP) {
        // ดูดเข้าที่!
        pc.x = pc.hx;
        pc.y = pc.hy;
        pc.placed = true;
        g.placed++;
        g.flash.push({ x: pc.x, y: pc.y, w: pc.w, life: 0.4 });
        // ประกายดาวกระจายตอนวางถูก
        for (let i = 0; i < 12; i++) {
          const a = (i / 12) * Math.PI * 2;
          g.parts.push({
            x: pc.x + pc.w / 2, y: pc.y + pc.w / 2, vx: Math.cos(a) * rand(90, 170), vy: Math.sin(a) * rand(90, 170) - 60,
            life: rand(0.4, 0.7), c: ['#FFD45E', '#FFFFFF', '#8CE3A8'][i % 3], s: 5,
          });
        }
        g.pieces.splice(g.pieces.indexOf(pc), 1);
        g.pieces.unshift(pc);
        beep(880, 0.06, 'square', 0.04);
        beep(1320, 0.1, 'square', 0.04, null, 0.06);
        if (g.placed === g.pieces.length) win();
      } else beep(300, 0.04, 'triangle', 0.03);
    };

    cvs.addEventListener('pointerdown', onPointerDown);
    cvs.addEventListener('pointermove', onPointerMove);
    window.addEventListener('pointerup', onPointerUp);
    window.addEventListener('pointercancel', onPointerUp);
    return () => {
      cancelAnimationFrame(raf);
      cvs.removeEventListener('pointerdown', onPointerDown);
      cvs.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerup', onPointerUp);
      window.removeEventListener('pointercancel', onPointerUp);
    };
  }, []);

  return (
    <canvas
      ref={ref}
      style={{ aspectRatio: `${W} / ${H}`, width: `min(100%, calc((100svh - var(--game-chrome, 250px)) * ${W / H}))`, margin: '0 auto', touchAction: 'none', cursor: 'grab' }}
      aria-label="เกมต่อจิ๊กซอว์: ลากชิ้นส่วนไปวางบนกระดานให้ครบ"
      role="img"
    />
  );
}
