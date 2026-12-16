import { useEffect, useRef } from 'react';
import { STAR, STAR_PAL, drawSprite } from '../../lib/sprites.js';
import { sfx, beep, noise } from '../../lib/sound.js';
import { setupCanvas, text, panel, rand, pick, toGame, loadBest, saveBest, pad5, THAI_FONT, INK, gameTheme } from '../shared.js';

// ── ตั้งค่าเกม (ลองเปลี่ยนตัวเลขดูได้!) ──
const W = 800;
const H = 500;
const N = 8; // กระดาน 8×8
const CELL = 54; // ขนาดช่อง
const BX = 330; // ตำแหน่งกระดาน
const BY = (H - N * CELL) / 2;
const MOVES = 25; // จำนวนตาที่เล่นได้
const STARS = [1500, 3500, 6000]; // คะแนนที่ได้ 1, 2, 3 ดาว
const GEM_SCORE = 10; // คะแนนต่ออัญมณี 1 เม็ด (ต่อเนื่องหลายทอด = คูณเพิ่ม)
const HINT_AFTER = 6; // ไม่ขยับกี่วินาทีถึงจะบอกใบ้
const BEST_KEY = 'agl-gemswap-best';

// ── อัญมณี 6 แบบ (C = สีหลัก, S = เงา, W = แสงวาว) ──
const GEMS = [
  { name: 'เหรียญ', pal: { C: '#FFD45E', S: '#E0892B', W: '#FFFBE0' }, rows: [
    '...CCC...',
    '.CCCCCCC.',
    '.CWCCCCC.',
    'CWCCCCCCC',
    'CCCCCCCCC',
    'CCCCCCCSC',
    '.CCCCCSC.',
    '.CCCCCCC.',
    '...CCC...',
  ] },
  { name: 'หยดน้ำ', pal: { C: '#4DA8FF', S: '#2A6FD6', W: '#E3F4FF' }, rows: [
    '....C....',
    '...CCC...',
    '..CCCCC..',
    '.CWCCCCC.',
    '.CWCCCCC.',
    'CCCCCCCCC',
    'CCCCCCCSC',
    '.CCCCCSC.',
    '..CCCCC..',
  ] },
  { name: 'ใบไม้', pal: { C: '#6BD66B', S: '#3FAE6A', W: '#E6FFD9' }, rows: [
    'CCCCCCCCC',
    'CWWCCCCCC',
    '.CWCCCCS.',
    '.CCCCCCS.',
    '..CCCCS..',
    '..CCCCS..',
    '...CCS...',
    '...CCS...',
    '....C....',
  ] },
  { name: 'กล่อง', pal: { C: '#FF7A45', S: '#C9512A', W: '#FFE0C9' }, rows: [
    'CCCCCCCCC',
    'CWWCCCCCC',
    'CWCCCCCCC',
    'CCCCCCCCC',
    'CCCCCCCCC',
    'CCCCCCCCC',
    'CCCCCCCSC',
    'CCCCCCSSC',
    'CCCCCCCCC',
  ] },
  { name: 'เพชร', pal: { C: '#B05CFF', S: '#7A2FD0', W: '#F1E0FF' }, rows: [
    '....C....',
    '...CCC...',
    '..CWCCC..',
    '.CWCCCCC.',
    'CCCCCCCCC',
    '.CCCCCCS.',
    '..CCCCS..',
    '...CCS...',
    '....C....',
  ] },
  { name: 'หัวใจ', pal: { C: '#FF6FA0', S: '#D63F75', W: '#FFE3EE' }, rows: [
    '.CC...CC.',
    'CWCC.CCCC',
    'CWCCCCCCC',
    'CCCCCCCCC',
    'CCCCCCCSC',
    '.CCCCCSC.',
    '..CCCSC..',
    '...CCC...',
    '....C....',
  ] },
];
// ลูกสายรุ้ง (เรียง 5) = ล้างอัญมณีสีเดียวกันทั้งกระดาน
const RAINBOW = [
  '...RRR...',
  '.ROOOOOR.',
  '.OYYYYYO.',
  'RYGGGGGYR',
  'OYGBWBGYO',
  'RYGBBBGYR',
  '.OYGGGYO.',
  '.ROOYOOR.',
  '...RRR...',
];
const RAINBOW_PAL = { R: '#FF5D6C', O: '#FF9F43', Y: '#FFD45E', G: '#6BD66B', B: '#4DA8FF', W: '#FFFFFF' };

const BOARD = {
  dark: { frame: '#7C4BA8', a: '#3A2C6E', b: '#33275F', glow: '#B79CFF' },
  light: { frame: '#9B6BFF', a: '#FFFFFF', b: '#EFE6FF', glow: '#FFD45E' },
};

// วาดสไปรต์ลงแคนวาสเล็กครั้งเดียว (มีขอบเข้ม)
const spriteImage = (rows, pal, s) => {
  const c = document.createElement('canvas');
  c.width = (rows[0].length + 2) * s;
  c.height = (rows.length + 2) * s;
  const cx = c.getContext('2d');
  const ink = {};
  rows.join('').split('').forEach((ch) => { if (ch !== '.') ink[ch] = INK; });
  for (const [ox, oy] of [[0, 1], [2, 1], [1, 0], [1, 2]]) drawSprite(cx, rows, ink, ox * s, oy * s, s);
  drawSprite(cx, rows, pal, s, s, s);
  return c;
};

const key = (r, c) => r * N + c;
const inside = (r, c) => r >= 0 && r < N && c >= 0 && c < N;

export default function GemSwap() {
  const ref = useRef(null);

  useEffect(() => {
    const cvs = ref.current;
    const ctx = setupCanvas(cvs, W, H);
    let best = loadBest(BEST_KEY);
    const GEM_IMG = GEMS.map((gm) => spriteImage(gm.rows, gm.pal, 4));
    const RAINBOW_IMG = spriteImage(RAINBOW, RAINBOW_PAL, 4);
    let g;
    let drag = null; // { r, c, x, y } จุดที่เริ่มลาก

    const tile = (t, sp = null) => ({ t, sp, x: 0, y: 0, vy: 0, ease: false, dying: 0 });

    // ── สร้างกระดานที่ยังไม่มีเรียง 3 ──
    const makeGrid = () => {
      const grid = [];
      for (let r = 0; r < N; r++) {
        grid.push([]);
        for (let c = 0; c < N; c++) {
          let t;
          do t = Math.floor(Math.random() * GEMS.length);
          while ((c >= 2 && grid[r][c - 1].t === t && grid[r][c - 2].t === t) || (r >= 2 && grid[r - 1][c].t === t && grid[r - 2][c].t === t));
          const tl = tile(t);
          tl.x = c;
          tl.y = r - N - 1; // เริ่มจากด้านบน แล้วหล่นลงมา
          grid[r].push(tl);
        }
      }
      return grid;
    };

    const newGame = (mode) => {
      g = {
        mode, grid: null, phase: 'fall', timer: 0, sel: null, swap: null,
        moves: MOVES, score: 0, shown: 0, cascade: 0, idle: 0, hint: null,
        fx: [], parts: [], pops: [], overAt: 0, newBest: false, shake: 0, anim: 0, banner: null,
      };
      do g.grid = makeGrid(); while (!findMove());
    };

    // ── หาเรียง 3 ──
    const typeAt = (r, c) => {
      const tl = g.grid[r][c];
      return tl && tl.sp !== 'rainbow' ? tl.t : -1;
    };
    const findRuns = () => {
      const runs = [];
      for (let r = 0; r < N; r++) {
        let c = 0;
        while (c < N) {
          const t = typeAt(r, c);
          let e = c + 1;
          while (e < N && t >= 0 && typeAt(r, e) === t) e++;
          if (t >= 0 && e - c >= 3) runs.push({ dir: 'h', t, cells: Array.from({ length: e - c }, (_, i) => [r, c + i]) });
          c = e;
        }
      }
      for (let c = 0; c < N; c++) {
        let r = 0;
        while (r < N) {
          const t = typeAt(r, c);
          let e = r + 1;
          while (e < N && t >= 0 && typeAt(e, c) === t) e++;
          if (t >= 0 && e - r >= 3) runs.push({ dir: 'v', t, cells: Array.from({ length: e - r }, (_, i) => [r + i, c]) });
          r = e;
        }
      }
      return runs;
    };

    // มีตาที่สลับแล้วเรียงได้ไหม (ใช้บอกใบ้ + สับกระดานใหม่)
    const swapCells = (a, b) => {
      const t = g.grid[a[0]][a[1]];
      g.grid[a[0]][a[1]] = g.grid[b[0]][b[1]];
      g.grid[b[0]][b[1]] = t;
    };
    const findMove = () => {
      for (let r = 0; r < N; r++) {
        for (let c = 0; c < N; c++) {
          if (g.grid[r][c].sp === 'rainbow') return [[r, c], [r, c < N - 1 ? c + 1 : c - 1]];
          for (const [dr, dc] of [[0, 1], [1, 0]]) {
            const r2 = r + dr;
            const c2 = c + dc;
            if (!inside(r2, c2)) continue;
            swapCells([r, c], [r2, c2]);
            const ok = findRuns().length > 0;
            swapCells([r, c], [r2, c2]);
            if (ok) return [[r, c], [r2, c2]];
          }
        }
      }
      return null;
    };

    // ── วิเคราะห์ว่าต้องล้างช่องไหน และสร้างอัญมณีพิเศษตรงไหน ──
    const analyze = (moved) => {
      const runs = findRuns();
      const clear = new Set();
      const spawns = [];
      const count = new Map();
      for (const run of runs) for (const [r, c] of run.cells) {
        clear.add(key(r, c));
        count.set(key(r, c), (count.get(key(r, c)) || 0) + 1);
      }
      const used = new Set();
      // เรียงเป็นรูป L / T = ระเบิด
      for (const [k, n] of count) {
        if (n < 2) continue;
        const r = Math.floor(k / N);
        const c = k % N;
        spawns.push({ r, c, t: g.grid[r][c].t, sp: 'bomb' });
        runs.forEach((run, i) => { if (run.cells.some(([rr, cc]) => key(rr, cc) === k)) used.add(i); });
      }
      runs.forEach((run, i) => {
        if (used.has(i) || run.cells.length < 4) return;
        const hit = moved && run.cells.find(([r, c]) => moved.some(([mr, mc]) => mr === r && mc === c));
        const [r, c] = hit || run.cells[Math.floor(run.cells.length / 2)];
        spawns.push({ r, c, t: run.t, sp: run.cells.length >= 5 ? 'rainbow' : run.dir });
      });
      return { clear, spawns, runs: runs.length };
    };

    // ขยายผลอัญมณีพิเศษที่โดนล้าง (ทำต่อกันเป็นทอดๆ ได้)
    const expand = (clear) => {
      const queue = [...clear];
      const done = new Set();
      while (queue.length) {
        const k = queue.pop();
        if (done.has(k)) continue;
        done.add(k);
        const r = Math.floor(k / N);
        const c = k % N;
        const tl = g.grid[r][c];
        if (!tl || !tl.sp) continue;
        const add = [];
        if (tl.sp === 'h') { for (let i = 0; i < N; i++) add.push(key(r, i)); g.fx.push({ kind: 'row', r, life: 0.35 }); }
        else if (tl.sp === 'v') { for (let i = 0; i < N; i++) add.push(key(i, c)); g.fx.push({ kind: 'col', c, life: 0.35 }); }
        else if (tl.sp === 'bomb') {
          for (let dr = -1; dr <= 1; dr++) for (let dc = -1; dc <= 1; dc++) if (inside(r + dr, c + dc)) add.push(key(r + dr, c + dc));
          g.fx.push({ kind: 'boom', r, c, life: 0.35 });
          g.shake = Math.max(g.shake, 0.2);
        } else if (tl.sp === 'rainbow') {
          const t = pick(GEMS.map((_, i) => i));
          for (let rr = 0; rr < N; rr++) for (let cc = 0; cc < N; cc++) if (g.grid[rr][cc] && g.grid[rr][cc].t === t) add.push(key(rr, cc));
        }
        for (const a of add) { if (!clear.has(a)) { clear.add(a); queue.push(a); } else queue.push(a); }
      }
      return clear;
    };

    const startClear = (clear, spawns) => {
      expand(clear);
      const mult = g.cascade + 1;
      const pts = clear.size * GEM_SCORE * mult;
      g.score += pts;
      let sx = 0;
      let sy = 0;
      for (const k of clear) {
        const r = Math.floor(k / N);
        const c = k % N;
        const tl = g.grid[r][c];
        if (!tl) continue;
        tl.dying = 0.22;
        sx += c; sy += r;
        const px = BX + (c + 0.5) * CELL;
        const py = BY + (r + 0.5) * CELL;
        const col = tl.sp === 'rainbow' ? '#FFFFFF' : GEMS[tl.t].pal.C;
        for (let i = 0; i < 4; i++) {
          const a = rand(0, Math.PI * 2);
          const s = rand(60, 200);
          g.parts.push({ x: px, y: py, vx: Math.cos(a) * s, vy: Math.sin(a) * s, life: rand(0.3, 0.6), c: pick([col, '#FFFFFF']), s: pick([4, 6]) });
        }
      }
      const n = clear.size || 1;
      g.pops.push({ x: BX + (sx / n + 0.5) * CELL, y: BY + (sy / n + 0.5) * CELL, txt: `+${pts}`, life: 0.9 });
      g.spawns = spawns;
      g.timer = 0.22;
      g.phase = 'clear';
      const big = spawns.length || clear.size > 5;
      beep(520 + g.cascade * 120, 0.09, 'square', 0.045, 780 + g.cascade * 140);
      if (big) noise(0.25, 0.15, 1400);
      if (g.cascade === 1) g.banner = { txt: 'เยี่ยม!', life: 1 };
      if (g.cascade === 2) g.banner = { txt: 'สุดยอด!', life: 1 };
      if (g.cascade >= 3) g.banner = { txt: 'มหัศจรรย์!', life: 1.1 };
    };

    // ล้างเสร็จ → เอาออก, ใส่อัญมณีพิเศษ, หล่นลง, เติมใหม่จากด้านบน
    const collapse = () => {
      for (let r = 0; r < N; r++) for (let c = 0; c < N; c++) if (g.grid[r][c] && g.grid[r][c].dying > 0) g.grid[r][c] = null;
      for (const s of g.spawns || []) {
        const tl = tile(s.t, s.sp);
        tl.x = s.c; tl.y = s.r;
        g.grid[s.r][s.c] = tl;
        if (s.sp === 'rainbow') sfx.buy(); else beep(990, 0.12, 'triangle', 0.05, 1500);
      }
      g.spawns = [];
      for (let c = 0; c < N; c++) {
        let w = N - 1;
        for (let r = N - 1; r >= 0; r--) {
          const tl = g.grid[r][c];
          if (!tl) continue;
          g.grid[r][c] = null;
          g.grid[w][c] = tl;
          w--;
        }
        for (let r = w, k = 1; r >= 0; r--, k++) {
          const tl = tile(Math.floor(Math.random() * GEMS.length));
          tl.x = c;
          tl.y = -k;
          g.grid[r][c] = tl;
        }
      }
      g.phase = 'fall';
    };

    const settled = () => {
      for (let r = 0; r < N; r++) for (let c = 0; c < N; c++) {
        const tl = g.grid[r][c];
        if (tl && (tl.ease || tl.y !== r)) return false;
      }
      return true;
    };

    const shuffle = () => {
      const all = [];
      for (let r = 0; r < N; r++) for (let c = 0; c < N; c++) all.push(g.grid[r][c]);
      for (let tries = 0; tries < 50; tries++) {
        for (let i = all.length - 1; i > 0; i--) {
          const j = Math.floor(Math.random() * (i + 1));
          [all[i], all[j]] = [all[j], all[i]];
        }
        for (let r = 0; r < N; r++) for (let c = 0; c < N; c++) { g.grid[r][c] = all[r * N + c]; g.grid[r][c].ease = true; }
        if (findRuns().length === 0 && findMove()) break;
      }
      g.banner = { txt: 'ไม่มีตาเดิน สับกระดานใหม่!', life: 1.4 };
      g.phase = 'swapback';
    };

    const gameOver = () => {
      g.mode = 'over';
      g.overAt = performance.now();
      if (g.score > best) { best = g.score; saveBest(BEST_KEY, best); g.newBest = true; }
      const stars = STARS.filter((s) => g.score >= s).length;
      if (stars > 0) sfx.win(); else sfx.over();
    };

    // ── สลับ 2 ช่อง ──
    const trySwap = (a, b) => {
      if (g.mode !== 'playing' || g.phase !== 'idle') return;
      if (!inside(...b) || Math.abs(a[0] - b[0]) + Math.abs(a[1] - b[1]) !== 1) return;
      swapCells(a, b);
      g.grid[a[0]][a[1]].ease = true;
      g.grid[b[0]][b[1]].ease = true;
      g.swap = [a, b];
      g.phase = 'swap';
      g.sel = null;
      g.idle = 0;
      g.hint = null;
      sfx.click();
    };

    newGame('ready');

    // ── อัปเดต ──
    const update = (dt) => {
      g.anim += dt;
      g.shake = Math.max(0, g.shake - dt);
      g.shown += Math.ceil((g.score - g.shown) * Math.min(1, dt * 8)); // ตัวเลขคะแนนวิ่งขึ้นทีละนิด
      for (const q of g.parts) { q.x += q.vx * dt; q.y += q.vy * dt; q.vy += 400 * dt; q.life -= dt; }
      g.parts = g.parts.filter((q) => q.life > 0);
      for (const q of g.pops) { q.y -= 40 * dt; q.life -= dt; }
      g.pops = g.pops.filter((q) => q.life > 0);
      for (const f of g.fx) f.life -= dt;
      g.fx = g.fx.filter((f) => f.life > 0);
      if (g.banner) { g.banner.life -= dt; if (g.banner.life <= 0) g.banner = null; }

      // ขยับอัญมณี
      for (let r = 0; r < N; r++) for (let c = 0; c < N; c++) {
        const tl = g.grid[r][c];
        if (!tl) continue;
        if (tl.dying > 0) tl.dying = Math.max(0.001, tl.dying - dt);
        if (tl.ease) {
          const k = Math.min(1, dt * 16);
          tl.x += (c - tl.x) * k;
          tl.y += (r - tl.y) * k;
          if (Math.abs(c - tl.x) < 0.02 && Math.abs(r - tl.y) < 0.02) { tl.x = c; tl.y = r; tl.ease = false; }
        } else {
          tl.x = c;
          if (tl.y < r) {
            tl.vy += 38 * dt;
            tl.y += tl.vy * dt;
            if (tl.y >= r) { tl.y = r; tl.vy = 0; }
          } else { tl.y = r; tl.vy = 0; }
        }
      }

      if (g.mode === 'ready') return;
      const ready = settled();

      if (g.phase === 'swap' && ready) {
        const [a, b] = g.swap;
        const A = g.grid[a[0]][a[1]];
        const B = g.grid[b[0]][b[1]];
        if (A.sp === 'rainbow' || B.sp === 'rainbow') {
          // ลูกสายรุ้ง: ล้างสีที่สลับด้วยทั้งกระดาน (สายรุ้ง 2 ลูก = ล้างทั้งกระดาน!)
          const clear = new Set([key(...a), key(...b)]);
          const both = A.sp === 'rainbow' && B.sp === 'rainbow';
          const t = A.sp === 'rainbow' ? B.t : A.t;
          A.sp = A.sp === 'rainbow' ? null : A.sp;
          B.sp = B.sp === 'rainbow' ? null : B.sp;
          for (let r = 0; r < N; r++) for (let c = 0; c < N; c++) if (both || g.grid[r][c].t === t) clear.add(key(r, c));
          g.moves--;
          g.shake = 0.3;
          sfx.win();
          startClear(clear, []);
        } else {
          const res = analyze(g.swap);
          if (res.runs === 0) {
            // เรียงไม่ได้ → สลับกลับ
            swapCells(a, b);
            g.grid[a[0]][a[1]].ease = true;
            g.grid[b[0]][b[1]].ease = true;
            g.phase = 'swapback';
            sfx.miss();
          } else {
            g.moves--;
            startClear(res.clear, res.spawns);
          }
        }
      } else if (g.phase === 'swapback' && ready) {
        g.phase = 'idle';
      } else if (g.phase === 'clear') {
        g.timer -= dt;
        if (g.timer <= 0) collapse();
      } else if (g.phase === 'fall' && ready) {
        const res = analyze(null);
        if (res.runs > 0) {
          g.cascade++;
          startClear(res.clear, res.spawns);
        } else {
          g.cascade = 0;
          g.phase = 'idle';
          if (g.moves <= 0) gameOver();
          else if (!findMove()) shuffle();
        }
      } else if (g.phase === 'idle' && g.mode === 'playing') {
        g.idle += dt;
        if (g.idle > HINT_AFTER && !g.hint) g.hint = findMove();
      }
    };

    // ── วาด ──
    const drawTile = (tl, th, bd, r, c) => {
      const cx = BX + (tl.x + 0.5) * CELL;
      const cy = BY + (tl.y + 0.5) * CELL;
      let sc = 1;
      if (tl.dying > 0) sc = tl.dying / 0.22;
      else if (g.sel && g.sel[0] === r && g.sel[1] === c) sc = 1.08 + Math.sin(g.anim * 10) * 0.06; // อันที่เลือกเต้นตุบๆ
      const img = tl.sp === 'rainbow' ? RAINBOW_IMG : GEM_IMG[tl.t];
      ctx.save();
      ctx.translate(cx, cy);
      if (tl.sp === 'rainbow') ctx.rotate(Math.sin(g.anim * 3) * 0.15);
      ctx.scale(sc, sc);
      if (tl.sp === 'bomb') {
        ctx.fillStyle = bd.glow;
        ctx.globalAlpha = 0.5 + Math.sin(g.anim * 8) * 0.25;
        ctx.beginPath(); ctx.arc(0, 0, 25, 0, Math.PI * 2); ctx.fill();
        ctx.globalAlpha = 1;
      }
      ctx.drawImage(img, -img.width / 2, -img.height / 2);
      // ลายเส้นของอัญมณีพิเศษ
      if (tl.sp === 'h' || tl.sp === 'v') {
        ctx.fillStyle = 'rgba(255,255,255,0.9)';
        for (const o of [-8, 0, 8]) {
          if (tl.sp === 'h') ctx.fillRect(-16, o - 1.5, 32, 3);
          else ctx.fillRect(o - 1.5, -16, 3, 32);
        }
      }
      if (tl.sp === 'bomb') {
        ctx.fillStyle = '#FFFFFF';
        ctx.fillRect(-3, -3, 6, 6);
        ctx.fillRect(-10, -1, 4, 2); ctx.fillRect(6, -1, 4, 2); ctx.fillRect(-1, -10, 2, 4); ctx.fillRect(-1, 6, 2, 4);
      }
      // ประกายวิบวับสุ่มๆ บนอัญมณี
      if (!tl.dying && (Math.floor(g.anim * 3) + r * 5 + c * 3) % 29 === 0) {
        const k = 3 + (g.anim * 12) % 4;
        ctx.fillStyle = '#FFFFFF';
        ctx.fillRect(-12, -14 - k, 3, k * 2 + 3);
        ctx.fillRect(-12 - k, -14, k * 2 + 3, 3);
      }
      ctx.restore();
    };

    const drawStar = (x, y, on, s = 3) => drawSprite(ctx, STAR, on ? STAR_PAL : { D: INK, Y: '#5A4A80' }, x, y, s);

    const draw = () => {
      const th = gameTheme();
      const bd = BOARD[document.documentElement.dataset.theme === 'light' ? 'light' : 'dark'];
      ctx.save();
      if (g.shake > 0) ctx.translate(rand(-5, 5) * g.shake * 3, rand(-5, 5) * g.shake * 3);
      // พื้นหลัง
      const bg = ctx.createLinearGradient(0, 0, 0, H);
      th.sky.forEach(([at, c]) => bg.addColorStop(at, c));
      ctx.fillStyle = bg;
      ctx.fillRect(-20, -20, W + 40, H + 40);
      // ฟองประกายลอยขึ้นช้าๆ เป็นฉากหลัง
      for (let i = 0; i < 26; i++) {
        const sp = 14 + (i % 5) * 7;
        const y = H + 20 - ((g.anim * sp + i * 83) % (H + 40));
        const x = ((i * 157) % W) + Math.sin(g.anim * 1.5 + i) * 10;
        const s = 3 + (i % 4) * 2;
        ctx.fillStyle = ['rgba(255,255,255,0.35)', 'rgba(255,212,94,0.4)', 'rgba(183,156,255,0.45)', 'rgba(127,216,255,0.4)'][i % 4];
        ctx.fillRect(x, y, s, s);
      }

      // กรอบกระดาน
      panel(ctx, BX - 12, BY - 12, N * CELL + 24, N * CELL + 16, bd.frame, INK);
      for (let r = 0; r < N; r++) for (let c = 0; c < N; c++) {
        ctx.fillStyle = (r + c) % 2 ? bd.a : bd.b;
        ctx.fillRect(BX + c * CELL, BY + r * CELL, CELL, CELL);
      }
      // ช่องที่เลือก / ใบ้
      if (g.sel) {
        ctx.fillStyle = bd.glow;
        ctx.globalAlpha = 0.55;
        ctx.fillRect(BX + g.sel[1] * CELL, BY + g.sel[0] * CELL, CELL, CELL);
        ctx.globalAlpha = 1;
      }
      if (g.hint && Math.floor(g.anim * 3) % 2) {
        ctx.strokeStyle = '#FFFFFF';
        ctx.lineWidth = 3;
        for (const [r, c] of g.hint) ctx.strokeRect(BX + c * CELL + 3, BY + r * CELL + 3, CELL - 6, CELL - 6);
      }

      // อัญมณี (ตัดส่วนที่ยังอยู่เหนือกระดานออก)
      ctx.save();
      ctx.beginPath();
      ctx.rect(BX, BY, N * CELL, N * CELL);
      ctx.clip();
      for (let r = 0; r < N; r++) for (let c = 0; c < N; c++) if (g.grid[r][c]) drawTile(g.grid[r][c], th, bd, r, c);
      // เอฟเฟกต์ล้างแถว / คอลัมน์ / ระเบิด
      for (const f of g.fx) {
        ctx.globalAlpha = f.life / 0.35;
        ctx.fillStyle = '#FFFFFF';
        if (f.kind === 'row') ctx.fillRect(BX, BY + f.r * CELL + CELL * 0.3, N * CELL, CELL * 0.4);
        else if (f.kind === 'col') ctx.fillRect(BX + f.c * CELL + CELL * 0.3, BY, CELL * 0.4, N * CELL);
        else {
          ctx.beginPath();
          ctx.arc(BX + (f.c + 0.5) * CELL, BY + (f.r + 0.5) * CELL, CELL * (2 - f.life * 2), 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.globalAlpha = 1;
      }
      ctx.restore();

      for (const q of g.parts) { ctx.fillStyle = q.c; ctx.fillRect(q.x, q.y, q.s, q.s); }
      for (const q of g.pops) text(ctx, q.txt, q.x, q.y, { size: 14, align: 'center', color: '#FFFFFF', shadow: INK });
      ctx.restore();

      // แผงคะแนนด้านซ้าย
      panel(ctx, 20, 34, 280, 432, th.panel, th.panelLine);
      text(ctx, 'GEM SWAP', 160, 70, { size: 18, align: 'center', color: '#B05CFF', shadow: th.panelInk });
      text(ctx, 'คะแนน', 160, 112, { size: 16, align: 'center', font: THAI_FONT, color: th.panelInk });
      const bump = g.shown < g.score ? 1.12 : 1;
      text(ctx, pad5(g.shown), 160, 142, { size: 22 * bump, align: 'center', color: g.shown < g.score ? '#E0892B' : th.panelInk });
      // หลอดดาว
      const pct = Math.min(1, g.score / STARS[2]);
      ctx.fillStyle = INK;
      ctx.fillRect(42, 172, 236, 18);
      ctx.fillStyle = '#FFD45E';
      ctx.fillRect(45, 175, 230 * pct, 12);
      STARS.forEach((s, i) => {
        const x = 45 + 230 * (s / STARS[2]);
        drawStar(x - 15, 194, g.score >= s, 3);
      });
      text(ctx, 'เหลืออีก', 160, 262, { size: 16, align: 'center', font: THAI_FONT, color: th.panelInk });
      text(ctx, `${g.moves}`, 160, 302, { size: 34, align: 'center', color: g.moves <= 5 ? '#FF5D6C' : '#3FAE6A', shadow: th.panelInk });
      text(ctx, 'ตา', 160, 338, { size: 16, align: 'center', font: THAI_FONT, color: th.panelInk });
      text(ctx, `HI ${pad5(Math.max(best, g.score))}`, 160, 384, { size: 11, align: 'center', color: th.panelInk });
      text(ctx, 'เรียง 4 = ล้างแถว · L/T = ระเบิด', 160, 418, { size: 13, align: 'center', font: THAI_FONT, color: '#6E5DA3' });
      text(ctx, 'เรียง 5 = สายรุ้งล้างสีเดียวกัน', 160, 440, { size: 13, align: 'center', font: THAI_FONT, color: '#6E5DA3' });

      if (g.banner) {
        const s = 1 + Math.max(0, g.banner.life - 0.7) * 0.8;
        ctx.save();
        ctx.translate(BX + (N * CELL) / 2, BY + (N * CELL) / 2);
        ctx.scale(s, s);
        text(ctx, g.banner.txt, 0, 0, { size: 34, align: 'center', font: THAI_FONT, color: '#FFD45E', shadow: INK });
        ctx.restore();
      }

      if (g.mode === 'ready') {
        panel(ctx, 340, 120, 412, 250, th.panel, th.panelLine);
        text(ctx, 'GEM SWAP', 546, 156, { size: 22, align: 'center', color: '#B05CFF', shadow: th.panelInk });
        text(ctx, 'ลากอัญมณีไปสลับกับช่องข้างๆ', 546, 198, { size: 17, align: 'center', font: THAI_FONT, color: th.panelInk });
        text(ctx, 'ให้เรียงสีเดียวกัน 3 อันขึ้นไป', 546, 224, { size: 17, align: 'center', font: THAI_FONT, color: th.panelInk });
        text(ctx, `มี ${MOVES} ตา เก็บคะแนนให้ได้ 3 ดาว!`, 546, 258, { size: 17, align: 'center', font: THAI_FONT, color: '#3FAE6A' });
        text(ctx, '(คลิกทีละ 2 ช่องก็สลับได้)', 546, 286, { size: 14, align: 'center', font: THAI_FONT, color: '#6E5DA3' });
        text(ctx, 'คลิกหรือแตะเพื่อเริ่ม', 546, 330, { size: 17, align: 'center', font: THAI_FONT, color: th.panelInk });
      } else if (g.mode === 'over') {
        const stars = STARS.filter((s) => g.score >= s).length;
        panel(ctx, 350, 110, 392, 270, th.panel, th.panelLine);
        text(ctx, stars ? 'เก่งมาก!' : 'หมดตาแล้ว', 546, 146, { size: 26, align: 'center', font: THAI_FONT, color: stars ? '#3FAE6A' : '#FF5D6C', shadow: th.panelInk });
        for (let i = 0; i < 3; i++) drawStar(546 - 75 + i * 50 - 3, 176 + (i === 1 ? -8 : 0), i < stars, 5);
        text(ctx, g.newBest ? `NEW BEST! ${pad5(g.score)}` : `SCORE ${pad5(g.score)}`, 546, 262, { size: 14, align: 'center', color: th.panelInk });
        text(ctx, 'คลิกหรือแตะเพื่อเล่นอีกครั้ง', 546, 322, { size: 17, align: 'center', font: THAI_FONT, color: th.panelInk });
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

    // ── ควบคุม: ลากเพื่อสลับ หรือคลิกทีละ 2 ช่อง ──
    const cellAt = (p) => {
      const c = Math.floor((p.x - BX) / CELL);
      const r = Math.floor((p.y - BY) / CELL);
      return inside(r, c) ? [r, c] : null;
    };
    const onPointerDown = (e) => {
      e.preventDefault();
      const p = toGame(cvs, e, W, H);
      if (g.mode === 'ready') { g.mode = 'playing'; sfx.start(); return; }
      if (g.mode === 'over') {
        if (performance.now() - g.overAt > 800) { newGame('playing'); sfx.start(); }
        return;
      }
      const cell = cellAt(p);
      if (!cell || g.phase !== 'idle') return;
      if (g.sel && Math.abs(g.sel[0] - cell[0]) + Math.abs(g.sel[1] - cell[1]) === 1) {
        trySwap(g.sel, cell);
        return;
      }
      g.sel = cell;
      drag = { r: cell[0], c: cell[1], x: p.x, y: p.y };
      beep(660, 0.03, 'square', 0.025);
    };
    const onPointerMove = (e) => {
      if (!drag) return;
      const p = toGame(cvs, e, W, H);
      const dx = p.x - drag.x;
      const dy = p.y - drag.y;
      if (Math.max(Math.abs(dx), Math.abs(dy)) < CELL * 0.35) return;
      const to = Math.abs(dx) > Math.abs(dy) ? [drag.r, drag.c + Math.sign(dx)] : [drag.r + Math.sign(dy), drag.c];
      const from = [drag.r, drag.c];
      drag = null;
      trySwap(from, to);
    };
    const onPointerUp = () => { drag = null; };

    cvs.addEventListener('pointerdown', onPointerDown);
    window.addEventListener('pointermove', onPointerMove);
    window.addEventListener('pointerup', onPointerUp);
    window.addEventListener('pointercancel', onPointerUp);
    return () => {
      cancelAnimationFrame(raf);
      cvs.removeEventListener('pointerdown', onPointerDown);
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerup', onPointerUp);
      window.removeEventListener('pointercancel', onPointerUp);
    };
  }, []);

  return (
    <canvas
      ref={ref}
      style={{ aspectRatio: `${W} / ${H}`, width: `min(100%, calc((100svh - var(--game-chrome, 250px)) * ${W / H}))`, margin: '0 auto', touchAction: 'none', cursor: 'pointer' }}
      aria-label="เกม Gem Swap: ลากอัญมณีสลับกับช่องข้างๆ ให้เรียงสีเดียวกัน 3 อันขึ้นไป"
      role="img"
    />
  );
}
