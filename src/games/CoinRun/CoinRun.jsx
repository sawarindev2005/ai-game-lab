import { useEffect, useRef } from 'react';
import { COIN, COIN_PAL, CLOUD, sunRows, drawSprite } from '../../lib/sprites.js';
import { sfx } from '../../lib/sound.js';
import {
  setupCanvas, text, panel, makeHills, drawHills, rand, overlap,
  loadBest, saveBest, pad5, THAI_FONT, INK, gameTheme, skyGradient, drawStars, toGame,
} from '../shared.js';

// ── ตั้งค่าเกม (ลองเปลี่ยนตัวเลขดูได้!) ──
const W = 800;
const H = 400;
const GROUND = 352; // พื้น
const PX = 150; // ตำแหน่งตัวละครแนวนอน
const S = 3; // ขนาดพิกเซลตัวละคร
const JUMP_POWER = 780; // แรงกระโดด
const GRAVITY = 2500;
const GRAVITY_HOLD = 1550; // กดค้าง = กระโดดสูงขึ้น
const SLIDE_TIME = 0.55; // สไลด์ได้นานกี่วินาที (กดค้าง = สไลด์นานขึ้น)
const DIVE_SPEED = 950; // กดลงตอนลอยอยู่ = ดิ่งลงพื้นเร็วๆ
const START_SPEED = 300; // ความเร็วตอนเริ่ม
const SPEED_UP = 8; // เร็วขึ้นทุกวินาที (เร็วขึ้นไปเรื่อยๆ!)
const MAX_SPEED = 850;
const COIN_SCORE = 10;
const COIN_S = 2.6; // ขนาดเหรียญ
const BEST_KEY = 'agl-coinrun-best';
const SUN = sunRows(10);

// ตัวละครคนบล็อก (หันขวา)
// H = ผม, K = ผิว, E = ตา, M = ปาก, T = เสื้อ, P = กางเกง, S = รองเท้า
const HERO_PAL = { H: '#5A3A22', K: '#FFD3A8', M: '#C0605A', T: '#4DA8FF', P: '#3D4A9E', S: '#FFFFFF' };
const BODY = [
  '.....DDDDDD...',
  '....DHHHHHHD..',
  '....DHHHHHHD..',
  '....DHKKKKKD..',
  '....DHKKKEKD..',
  '....DKKKKKKD..',
  '....DKKKMMKD..',
  '.....DDDDDD...',
  '....DTTTTTTD..',
  '....DTTTTTTD..',
  '....DTTTKTTD..',
  '....DTTTKTTD..',
  '....DTTTKTTD..',
  '....DTTTTTTD..',
  '....DPPPPPPD..',
];
const HERO = {
  run: [
    [...BODY, '....DPPDDPPD..', '....DPPD.DPPD.', '...DSSD...DSSD', '...DDDD...DDDD'],
    [...BODY, '....DPPDDPPD..', '....DPPDDPPD..', '....DSSDDSSD..', '....DDDDDDDD..'],
  ],
  air: [...BODY, '....DPPDDPPD..', '...DPPDDPPD...', '...DSSDDSSD...', '...DDDDDDDD...'],
};
// ท่าสไลด์ (เอนหลัง เท้าพุ่งไปข้างหน้า)
const SLIDE = [
  '.DDDDDD...............',
  'DHHHHHHD..............',
  'DHHKKKKD..............',
  'DHKKKEKD..............',
  'DKKKKMKD..............',
  '.DDDDDDDDDDDDD........',
  '..DTTTTTTTTTTDDDDDDD..',
  '..DTTTTTTTTTTPPPPPPPDD',
  '..DTTTKKTTTTDPPPPPPDSD',
  '..DDDDDDDDDDDDDDDDDDDD',
];
const HW = BODY[0].length * S;
const HH = HERO.air.length * S;
const SW = SLIDE[0].length * S;
const SH = SLIDE.length * S;
// ปุ่มสไลด์บนจอ (โผล่เมื่อเล่นด้วยนิ้ว)
const SLIDE_BTN = { x: 12, y: 300, w: 110, h: 48 };

// ลูกบอลหนาม
const SPIKE = [
  '.....DD.....',
  '.DD.DMMD.DD.',
  '.DMDSSSSDMD.',
  '..DSLLSSSSD.',
  '.DSLLSSSSSSD',
  'DMSSSSSSSSMD',
  'DMSSSSSSSSMD',
  '.DSSSSSSSSD.',
  '..DSSSSSSD..',
  '.DMDSSSSDMD.',
  '.DD.DMMD.DD.',
  '.....DD.....',
];
const SPIKE_PAL = { M: '#FF5D6C', S: '#3D2E6B', L: '#9C8CC9' };
const SPIKE_S = 3.5;
const SPIKE_W = SPIKE[0].length * SPIKE_S;

export default function CoinRun() {
  const ref = useRef(null);

  useEffect(() => {
    const cvs = ref.current;
    const ctx = setupCanvas(cvs, W, H);
    let best = loadBest(BEST_KEY);
    let g;
    let touchUI = false; // true เมื่อเล่นด้วยนิ้ว → โชว์ปุ่มสไลด์
    const farHills = makeHills(60, 70, 30, 12, 2, 5, 0.5);
    const nearHills = makeHills(50, 34, 16, 8, 3, 7, 2);
    const FLOOR_Y = GROUND - HH; // y ของตัวละครตอนยืนบนพื้น

    const newGame = (mode) => {
      g = {
        mode, time: 0, anim: 0, speed: START_SPEED, dist: 0, coins: 0,
        y: FLOOR_Y, vy: 0, holding: false, down: false, slide: 0,
        obs: [], coinsList: [], pops: [], parts: [],
        toNext: 600, level: 0, msg: 0, overAt: 0, newBest: false, shake: 0, dustT: 0, coinBump: 0,
      };
    };
    // ฝุ่น / ประกาย (เอฟเฟกต์เล็กๆ)
    const puff = (x, y, n, colors, sp = 80, up = 40) => {
      for (let i = 0; i < n; i++) {
        g.parts.push({ x: x + rand(-6, 6), y: y + rand(-3, 3), vx: rand(-sp, sp * 0.4), vy: -rand(0, up), life: rand(0.25, 0.5), c: colors[i % colors.length], s: rand(3, 7) });
      }
    };
    newGame('ready');
    const score = () => Math.floor(g.dist / 40) + g.coins * COIN_SCORE;
    const onGround = () => g.y >= FLOOR_Y - 0.5;

    const press = () => {
      if (g.mode === 'ready') { g.mode = 'playing'; sfx.start(); }
      else if (g.mode === 'over') {
        if (performance.now() - g.overAt < 600) return;
        newGame('playing');
        sfx.start();
      }
      if (g.mode === 'playing' && onGround()) {
        g.slide = 0; // กระโดดได้แม้กำลังสไลด์
        g.vy = -JUMP_POWER;
        g.y -= 0.5;
        sfx.jump();
        puff(PX + HW / 2, GROUND - 4, 6, ['#FFFFFF', '#E9DCF5'], 90, 60);
      }
      g.holding = true;
    };
    const release = () => { if (g) g.holding = false; };
    // กดลง: บนพื้น = สไลด์, ลอยอยู่ = ดิ่งลงแล้วสไลด์ต่อ
    const pressDown = () => {
      if (g.mode !== 'playing') { press(); release(); return; }
      g.down = true;
      if (onGround()) {
        if (g.slide <= 0) sfx.thud();
        g.slide = SLIDE_TIME;
      } else {
        g.vy = Math.max(g.vy, DIVE_SPEED);
      }
    };
    const releaseDown = () => { if (g) g.down = false; };
    const sliding = () => g.slide > 0 && onGround() && g.mode === 'playing';

    const addCoin = (x, y) => g.coinsList.push({ x, y });

    // ── สร้างสิ่งกีดขวาง + เหรียญ ──
    const spawn = () => {
      const x = W + 20;
      const r = Math.random();
      if (r < 0.25) {
        // แถวเหรียญบนพื้น
        const n = 5 + Math.floor(Math.random() * 4);
        for (let i = 0; i < n; i++) addCoin(x + i * 34, GROUND - 26);
        return n * 34;
      }
      if (g.time > 8 && r < 0.45) {
        // บอลหนามห้อยโซ่: กระโดดข้ามไม่ได้ ต้องสไลด์ลอด!
        g.obs.push({ kind: 'hang', x, y: GROUND - SH - 6 - SPIKE_W, w: SPIKE_W, h: SPIKE_W });
        for (let i = 0; i < 4; i++) addCoin(x - 20 + i * 30, GROUND - 18);
        return SPIKE_W;
      }
      if (r < 0.7) {
        // เสาหินเตี้ย (บางทีมี 2 ต้นติดกัน)
        const h = rand(40, g.time > 15 ? 90 : 70);
        const w = rand(38, 56);
        g.obs.push({ kind: 'pillar', x, y: GROUND - h, w, h });
        if (g.time > 30 && Math.random() < 0.35) g.obs.push({ kind: 'pillar', x: x + w + 6, y: GROUND - h * 0.7, w: 40, h: h * 0.7 });
        // เหรียญโค้งเหนือเสา = รางวัลคนกระโดด
        if (Math.random() < 0.6) for (let i = 0; i < 5; i++) addCoin(x - 60 + i * 40, GROUND - h - 50 - Math.sin((i / 4) * Math.PI) * 50);
        return w;
      }
      // บอลหนามบนพื้น
      g.obs.push({ kind: 'spike', x, y: GROUND - SPIKE_W, w: SPIKE_W, h: SPIKE_W });
      return SPIKE_W;
    };

    const crash = () => {
      g.mode = 'over';
      g.overAt = performance.now();
      g.shake = 0.4;
      g.holding = false;
      const sc = score();
      if (sc > best) { best = sc; saveBest(BEST_KEY, best); g.newBest = true; }
      sfx.hit();
      setTimeout(() => sfx.over(), 250);
    };

    const heroBox = () => (sliding()
      ? { x: PX + 2 * S, y: GROUND - SH + 2 * S, w: SW - 4 * S, h: SH - 3 * S }
      : { x: PX + 6 * S, y: g.y + 2 * S, w: HW - 9 * S, h: HH - 3 * S });

    const update = (dt) => {
      g.anim += dt;
      g.shake = Math.max(0, g.shake - dt);
      for (const p of g.pops) { p.y -= 50 * dt; p.life -= dt; }
      g.pops = g.pops.filter((p) => p.life > 0);
      for (const q of g.parts) { q.x += q.vx * dt; q.y += q.vy * dt; q.vy += 200 * dt; q.life -= dt; }
      g.parts = g.parts.filter((q) => q.life > 0);
      g.coinBump = Math.max(0, g.coinBump - dt);

      if (g.mode === 'over') {
        if (g.y < FLOOR_Y) { g.vy += GRAVITY * dt; g.y = Math.min(FLOOR_Y, g.y + g.vy * dt); }
        return;
      }
      if (g.mode !== 'playing') return;

      g.time += dt;
      g.speed = Math.min(MAX_SPEED, START_SPEED + g.time * SPEED_UP);
      const step = g.speed * dt;
      g.dist += step;
      g.msg -= dt;
      const lv = Math.floor((g.speed - START_SPEED) / 80);
      if (lv > g.level) { g.level = lv; g.msg = 1.4; sfx.point(); }

      // กระโดด
      const grav = g.holding && g.vy < 0 ? GRAVITY_HOLD : GRAVITY;
      g.vy += grav * dt;
      g.y += g.vy * dt;
      if (g.y > FLOOR_Y) {
        // ลงถึงพื้นตอนยังกดลงค้าง = สไลด์ต่อเลย
        if (g.vy >= DIVE_SPEED - 1 && g.down) { g.slide = SLIDE_TIME; sfx.thud(); }
        if (g.vy > 300) puff(PX + HW / 2, GROUND - 4, 8, ['#FFFFFF', '#E9DCF5'], 110, 50); // ฝุ่นตอนลงพื้น
        g.y = FLOOR_Y;
        g.vy = 0;
      }
      // ฝุ่นใต้เท้าตอนวิ่ง
      g.dustT -= dt;
      if (onGround() && g.dustT <= 0) {
        g.dustT = sliding() ? 0.04 : 0.13;
        puff(PX + (sliding() ? 12 : HW / 2 - 6), GROUND - 4, sliding() ? 2 : 1, ['#FFFFFF', '#E9DCF5'], 120, 30);
      }
      if (g.slide > 0) {
        g.slide -= dt;
        if (g.down && onGround()) g.slide = Math.max(g.slide, 0.1); // กดค้าง = สไลด์ต่อ
      }

      // สร้างของใหม่
      g.toNext -= step;
      if (g.toNext <= 0) g.toNext = spawn() + rand(220, 340) + g.speed * 0.45;

      // ขยับ
      for (const o of g.obs) o.x -= step;
      for (const c of g.coinsList) c.x -= step;
      g.obs = g.obs.filter((o) => o.x + o.w > -20);

      // เก็บเหรียญ
      const hb = heroBox();
      const cs = 10 * COIN_S;
      for (const c of g.coinsList) {
        if (overlap(hb, { x: c.x - cs / 2, y: c.y - cs / 2, w: cs, h: cs })) {
          c.taken = true;
          g.coins++;
          g.pops.push({ x: c.x, y: c.y - 14, life: 0.6, txt: `+${COIN_SCORE}` });
          puff(c.x, c.y, 7, ['#FFD45E', '#FFFFFF', '#FFF4C2'], 160, 160); // ประกายเหรียญ
          g.coinBump = 0.2;
          sfx.coin();
        }
      }
      g.coinsList = g.coinsList.filter((c) => c.x > -20 && !c.taken);

      // ชน
      for (const o of g.obs) {
        const pad = o.kind === 'pillar' ? 3 : 7;
        // บอลห้อยโซ่: โซ่ก็ชนได้ ต้องลอดใต้เท่านั้น
        const top = o.kind === 'hang' ? -100 : o.y + pad;
        if (overlap(hb, { x: o.x + pad, y: top, w: o.w - pad * 2, h: o.y + o.h - pad - top })) { crash(); return; }
      }
    };

    // ── วาด ──
    const drawPillar = (o, th) => {
      ctx.fillStyle = th.ink;
      ctx.fillRect(o.x - 3, o.y - 3, o.w + 6, o.h + 6);
      ctx.fillStyle = '#9C8CC9';
      ctx.fillRect(o.x, o.y, o.w, o.h);
      ctx.fillStyle = '#6E5DA3';
      for (let yy = 0; yy < o.h; yy += 20) {
        ctx.fillRect(o.x, o.y + yy, o.w, 3);
        const off = (yy / 20) % 2 ? 0 : o.w / 2;
        ctx.fillRect(o.x + off, o.y + yy, 3, 20);
      }
      ctx.fillStyle = '#D4C8F2';
      ctx.fillRect(o.x + 4, o.y, 5, o.h);
    };

    const draw = () => {
      const th = gameTheme();
      ctx.save();
      if (g.shake > 0) ctx.translate(rand(-8, 8) * g.shake, rand(-8, 8) * g.shake);

      ctx.fillStyle = skyGradient(ctx, th.sky, GROUND);
      ctx.fillRect(-10, -10, W + 20, GROUND + 10);
      drawStars(ctx, th.stars, W, 180, g.anim);
      drawSprite(ctx, SUN, th.sun, 620, 40, 3);
      const sc = g.dist;
      [[100, 60, 4], [420, 40, 3], [700, 90, 3]].forEach(([x, y, s]) => {
        const cx = ((x - sc * 0.06 * (s / 4)) % (W + 140) + W + 140) % (W + 140) - 100;
        drawSprite(ctx, CLOUD, th.cloud, cx, y, s);
      });
      drawHills(ctx, farHills, 16, sc * 0.12, GROUND, th.far, W);
      drawHills(ctx, nearHills, 12, sc * 0.3, GROUND, th.near, W);
      // แถวต้นสน (เลื่อนเร็วกว่าภูเขา = ดูลึก)
      ctx.fillStyle = th.grassSh;
      for (let i = 0; i < 12; i++) {
        const tx = ((i * 137 - sc * 0.55) % (W + 160) + W + 160) % (W + 160) - 80;
        const th2 = 40 + ((i * 29) % 4) * 12;
        ctx.fillRect(tx + 10, GROUND - 12, 8, 12);
        for (let k = 0; k < 3; k++) {
          const lw = 28 - k * 8;
          ctx.fillRect(tx + 14 - lw / 2, GROUND - 12 - (k + 1) * (th2 / 3), lw, th2 / 3 + 2);
        }
      }

      // เส้นความเร็ว (โผล่ตอนวิ่งเร็ว)
      const pctSp = (g.speed - START_SPEED) / (MAX_SPEED - START_SPEED);
      if (g.mode === 'playing' && pctSp > 0.3) {
        ctx.fillStyle = `rgba(255,255,255,${0.15 + pctSp * 0.35})`;
        for (let i = 0; i < 7; i++) {
          const ly = 50 + ((i * 97) % 270);
          const lx = W - ((g.anim * g.speed * 1.6 + i * 233) % (W + 200));
          ctx.fillRect(lx, ly, 40 + (i % 3) * 25, 3);
        }
      }

      // พื้นหญ้า
      ctx.fillStyle = th.dirt;
      ctx.fillRect(-10, GROUND, W + 20, H - GROUND + 10);
      ctx.fillStyle = th.grass;
      ctx.fillRect(-10, GROUND, W + 20, 12);
      ctx.fillStyle = th.grassSh;
      for (let i = 0; i < 30; i++) {
        const px = ((i * 53 - sc) % (W + 40) + W + 40) % (W + 40) - 20;
        ctx.fillRect(px, GROUND + 12, 12, 4);
        ctx.fillRect(px + 20, GROUND + 26 + (i % 3) * 6, 6, 6);
      }
      ctx.fillStyle = th.grassLine;
      ctx.fillRect(-10, GROUND, W + 20, 3);

      // เหรียญ
      g.coinsList.forEach((c, i) => {
        const f = Math.floor(g.anim * 8 + c.x * 0.02) % 3;
        const bob = Math.sin(g.anim * 5 + i) * 3;
        drawSprite(ctx, COIN[f], COIN_PAL, c.x - 5 * COIN_S, c.y - 5 * COIN_S + bob, COIN_S);
        // ประกายวิบวับ
        if ((Math.floor(g.anim * 5) + i) % 7 === 0) {
          ctx.fillStyle = '#FFFFFF';
          ctx.fillRect(c.x + 6, c.y - 14 + bob, 3, 9);
          ctx.fillRect(c.x + 3, c.y - 11 + bob, 9, 3);
        }
      });
      // สิ่งกีดขวาง
      for (const o of g.obs) {
        if (o.kind === 'pillar') { drawPillar(o, th); continue; }
        if (o.kind === 'hang') {
          // โซ่จากด้านบนจอ
          const cx = o.x + o.w / 2;
          for (let yy = 0; yy < o.y + 4; yy += 14) {
            ctx.fillStyle = th.ink;
            ctx.fillRect(cx - 5, yy, 10, 12);
            ctx.fillStyle = '#C9C9D9';
            ctx.fillRect(cx - 2, yy + 2, 4, 8);
          }
        }
        drawSprite(ctx, SPIKE, { ...SPIKE_PAL, D: th.ink }, o.x, o.y, SPIKE_S);
      }

      // เงา
      const air = FLOOR_Y - g.y;
      const shW = Math.max(14, 34 - air * 0.08);
      ctx.fillStyle = th.shadow;
      ctx.fillRect(PX + HW / 2 - shW / 2, GROUND - 2, shW, 5);
      // ตัวละคร
      let rows = onGround() && g.mode === 'playing' ? HERO.run[Math.floor(g.anim * (8 + g.speed / 60)) % 2] : HERO.air;
      if (g.mode === 'ready') rows = HERO.run[1];
      if (sliding()) {
        drawSprite(ctx, SLIDE, { ...HERO_PAL, D: th.ink, E: th.ink }, PX, GROUND - SH, S);
        // ฝุ่นตอนสไลด์
        ctx.fillStyle = th.pebble;
        for (let i = 0; i < 3; i++) ctx.fillRect(PX - 10 - i * 14 - ((g.anim * 300) % 14), GROUND - 8 - (i % 2) * 6, 6, 6);
      } else if (g.mode !== 'over' || Math.floor(g.anim * 8) % 2) {
        ctx.save();
        ctx.translate(PX + HW / 2, g.y + HH / 2);
        ctx.rotate(g.mode === 'over' ? 0.5 : Math.max(-0.18, Math.min(0.18, g.vy / 4000)));
        drawSprite(ctx, rows, { ...HERO_PAL, D: th.ink, E: th.ink }, -HW / 2, -HH / 2, S);
        ctx.restore();
      }

      for (const q of g.parts) {
        ctx.globalAlpha = Math.min(1, q.life * 3);
        ctx.fillStyle = q.c;
        ctx.fillRect(q.x, q.y, q.s, q.s);
      }
      ctx.globalAlpha = 1;
      for (const p of g.pops) text(ctx, p.txt, p.x, p.y, { size: 12, align: 'center', color: '#FFD45E', shadow: th.ink });
      ctx.restore();

      // HUD (เหรียญเด้งตอนเก็บได้)
      const cb = 2.4 + g.coinBump * 3;
      drawSprite(ctx, COIN[0], COIN_PAL, 26 - 5 * cb, 24 - 5 * cb, cb);
      text(ctx, `${g.coins}`, 46, 25, { size: 16, color: th.hud });
      text(ctx, `${Math.floor(g.dist / 40)} m`, 14, 54, { size: 12, color: th.hud });
      text(ctx, `HI ${pad5(Math.max(best, score()))}  ${pad5(score())}`, W - 16, 24, { size: 14, align: 'right', color: th.hud });
      const pct = (g.speed - START_SPEED) / (MAX_SPEED - START_SPEED);
      text(ctx, 'ความเร็ว', W - 196, 52, { size: 13, font: THAI_FONT, color: th.hud, align: 'right' });
      ctx.fillStyle = th.ink;
      ctx.fillRect(W - 186, 44, 170, 16);
      ctx.fillStyle = pct > 0.6 ? '#FF5D6C' : pct > 0.3 ? '#FFB347' : '#6BD66B';
      ctx.fillRect(W - 183, 47, Math.max(4, 164 * pct), 10);

      if (touchUI && g.mode === 'playing') {
        const b = SLIDE_BTN;
        ctx.globalAlpha = g.down ? 0.9 : 0.5;
        panel(ctx, b.x, b.y, b.w, b.h - 8, g.down ? '#FFFFFF' : '#E4D8FF', th.ink);
        ctx.globalAlpha = 1;
        text(ctx, '↓ สไลด์', b.x + b.w / 2, b.y + b.h / 2 - 2, { size: 16, align: 'center', font: THAI_FONT, color: INK });
      }

      if (g.mode === 'playing' && g.msg > 0 && Math.floor(g.msg * 6) % 2) {
        text(ctx, 'เร็วขึ้นแล้ว!', W / 2, 100, { size: 26, align: 'center', font: THAI_FONT, color: '#FFD45E', shadow: th.ink });
      }

      if (g.mode === 'ready') {
        panel(ctx, 170, 100, 460, 170, th.panel, th.panelLine);
        text(ctx, 'COIN RUN', W / 2, 134, { size: 22, align: 'center', color: '#E0892B', shadow: th.panelInk });
        text(ctx, 'Space / ↑ = กระโดด (กดค้าง = กระโดดสูง)', W / 2, 174, { size: 16, align: 'center', font: THAI_FONT, color: th.panelInk });
        text(ctx, '↓ = สไลด์ลอดบอลหนามที่ห้อยโซ่', W / 2, 204, { size: 16, align: 'center', font: THAI_FONT, color: th.panelInk });
        text(ctx, 'กด Space หรือแตะจอเพื่อเริ่ม', W / 2, 240, { size: 16, align: 'center', font: THAI_FONT, color: th.panelInk });
      } else if (g.mode === 'over') {
        panel(ctx, 190, 100, 420, 170, th.panel, th.panelLine);
        text(ctx, 'GAME OVER', W / 2, 134, { size: 22, align: 'center', color: '#FF5D6C', shadow: th.panelInk });
        text(ctx, g.newBest ? `NEW BEST! ${pad5(score())}` : `SCORE ${pad5(score())}`, W / 2, 170, { size: 13, align: 'center', color: th.panelInk });
        text(ctx, `เหรียญ ${g.coins} · วิ่งได้ ${Math.floor(g.dist / 40)} เมตร`, W / 2, 202, { size: 17, align: 'center', font: THAI_FONT, color: th.panelInk });
        text(ctx, 'แตะจอ / Space เพื่อเล่นอีกครั้ง', W / 2, 238, { size: 17, align: 'center', font: THAI_FONT, color: th.panelInk });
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

    const KEYS = ['Space', 'ArrowUp', 'KeyW'];
    const DOWN_KEYS = ['ArrowDown', 'KeyS'];
    const onKeyDown = (e) => {
      if (DOWN_KEYS.includes(e.code)) {
        e.preventDefault();
        if (!e.repeat) pressDown();
        return;
      }
      if (!KEYS.includes(e.code)) return;
      e.preventDefault();
      if (!e.repeat) press();
    };
    const onKeyUp = (e) => {
      if (KEYS.includes(e.code)) release();
      if (DOWN_KEYS.includes(e.code)) releaseDown();
    };
    // มือถือ: แตะปุ่ม "สไลด์" มุมซ้ายล่าง = สไลด์, แตะที่อื่น = กระโดด
    let downPointer = null;
    const onPointerDown = (e) => {
      e.preventDefault();
      if (e.pointerType === 'touch') touchUI = true;
      const p = toGame(cvs, e, W, H);
      const b = SLIDE_BTN;
      if (touchUI && g.mode === 'playing' && p.x >= b.x && p.x <= b.x + b.w && p.y >= b.y && p.y <= b.y + b.h) {
        downPointer = e.pointerId;
        pressDown();
      } else press();
    };
    const onPointerUp = (e) => {
      if (e.pointerId === downPointer) { downPointer = null; releaseDown(); } else release();
    };

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    cvs.addEventListener('pointerdown', onPointerDown);
    const releaseAll = () => { release(); releaseDown(); downPointer = null; };
    window.addEventListener('pointerup', onPointerUp);
    window.addEventListener('pointercancel', onPointerUp);
    window.addEventListener('blur', releaseAll);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      cvs.removeEventListener('pointerdown', onPointerDown);
      window.removeEventListener('pointerup', onPointerUp);
      window.removeEventListener('pointercancel', onPointerUp);
      window.removeEventListener('blur', releaseAll);
    };
  }, []);

  return <canvas ref={ref} style={{ aspectRatio: `${W} / ${H}`, width: `min(100%, calc((100svh - var(--game-chrome, 250px)) * ${W / H}))`, margin: '0 auto', touchAction: 'none' }} aria-label="เกม Coin Run: กด Space หรือแตะจอเพื่อกระโดด เก็บเหรียญและหลบสิ่งกีดขวาง" role="img" />;
}
