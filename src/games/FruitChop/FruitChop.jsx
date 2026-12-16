import { useEffect, useRef } from 'react';
import {
  APPLE, BANANA, GRAPE, FRUIT_PAL, BOMB, BOMB_PAL, ROCK, ROCK_PAL, HEART, HEART_PAL, HEART_EMPTY_PAL, CLOUD, drawSprite,
} from '../../lib/sprites.js';
import { sfx, beep, noise } from '../../lib/sound.js';
import {
  setupCanvas, text, panel, rand, pick, toGame, loadBest, saveBest, pad5, THAI_FONT, INK,
  gameTheme, skyGradient, drawStars, makeHills, drawHills,
} from '../shared.js';

// ── ตั้งค่าเกม (ลองเปลี่ยนตัวเลขดูได้!) ──
const W = 800;
const H = 500;
const GRAVITY = 520; // แรงดึงลง
const LIVES = 3; // จำนวนหัวใจ
const S = 6; // ขนาดพิกเซลของผลไม้
const BOMB_START = 0.1; // โอกาสเจอระเบิดตอนเริ่ม (เพิ่มขึ้นเรื่อยๆ)
const ROCK_AFTER = 20; // ก้อนหินเริ่มโผล่หลังกี่วินาที
const ROCK_PENALTY = 20; // ฟันหิน = เสียคะแนน
const COMBO_MIN = 3; // ฟันกี่ลูกในครั้งเดียวถึงได้คอมโบ
const BEST_KEY = 'agl-fruitchop-best';

// ── ผลไม้ ──
const ORANGE = [
  '...DGG..',
  '..OOOO..',
  '.OWOOOO.',
  'OWOOOOOO',
  'OOOOOOOO',
  'OOOOOOOO',
  '.OOOOOO.',
  '..OOOO..',
];
const STRAWBERRY = [
  '..GGGG..',
  '.GGGGGG.',
  'RRRRRRRR',
  'RYRRRYRR',
  'RRRYRRRR',
  '.RRRRYR.',
  '..RYRR..',
  '...RR...',
];
const WATERMELON = [
  '...GGGGGG...',
  '.GGLGGGGLGG.',
  'GGLGGGLGGGLG',
  'GLGGGLGGGLGG',
  'GGGLGGGLGGGG',
  '.GGGGLGGGGG.',
  '...GGGGGG...',
];
const PAL = { ...FRUIT_PAL, O: '#FF9F43', K: INK };
const MELON_PAL = { G: '#3FAE6A', L: '#8CE3A8' };
const GOLD_PAL = { ...FRUIT_PAL, R: '#FFD45E', W: '#FFFFFF', G: '#E0892B', D: '#B86B32' };
// score = คะแนน, juice = สีน้ำผลไม้, inside = สีเนื้อข้างใน (ตอนผ่าครึ่ง)
const FRUITS = [
  { rows: APPLE, pal: PAL, juice: '#FF5D6C', inside: '#FFF4C2', score: 10 },
  { rows: BANANA, pal: PAL, juice: '#FFD45E', inside: '#FFF7DA', score: 10 },
  { rows: GRAPE, pal: PAL, juice: '#9B6BFF', inside: '#CDB6FF', score: 10 },
  { rows: ORANGE, pal: PAL, juice: '#FF9F43', inside: '#FFD08A', score: 10 },
  { rows: STRAWBERRY, pal: PAL, juice: '#FF5D6C', inside: '#FFB3C0', score: 10 },
  { rows: WATERMELON, pal: MELON_PAL, juice: '#FF5D6C', inside: '#FF5D6C', score: 15 },
];
const GOLD = { rows: APPLE, pal: GOLD_PAL, juice: '#FFD45E', inside: '#FFFFFF', score: 50, gold: true };

// วาดสไปรต์ลงแคนวาสเล็กครั้งเดียว (มีขอบเข้ม) แล้วค่อยแปะซ้ำ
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

export default function FruitChop() {
  const ref = useRef(null);

  useEffect(() => {
    const cvs = ref.current;
    const ctx = setupCanvas(cvs, W, H);
    let best = loadBest(BEST_KEY);
    let g;
    const hills = makeHills(60, 60, 26, 10, 2, 5, 0.7);
    const IMG = new Map();
    const imgOf = (def) => {
      if (!IMG.has(def)) IMG.set(def, spriteImage(def.rows, def.pal, S));
      return IMG.get(def);
    };
    const BOMB_IMG = spriteImage(BOMB, BOMB_PAL, 5);
    const ROCK_IMG = spriteImage(ROCK, ROCK_PAL, 6);

    // ใบมีด (เส้นที่ลาก)
    let down = false;
    let trail = []; // จุดที่ลากผ่าน {x, y, t}
    let fresh = []; // จุดใหม่ที่ยังไม่ได้เช็กว่าฟันโดนอะไร
    let bladeBroken = false; // ฟันโดนหินแล้ว ต้องปล่อยแล้วลากใหม่

    const newGame = (mode) => {
      g = {
        mode, time: 0, anim: 0, score: 0, lives: LIVES, sliced: 0, maxCombo: 0,
        objs: [], halves: [], parts: [], pops: [], splats: [], idleT: 0,
        waveT: 1, queue: [], stroke: { count: 0, last: 0, x: 0, y: 0 },
        shake: 0, flash: 0, overAt: 0, newBest: false,
      };
    };
    newGame('ready');

    const burst = (x, y, colors, n = 12, sp = 220) => {
      for (let i = 0; i < n; i++) {
        const a = rand(0, Math.PI * 2);
        const s = rand(40, sp);
        g.parts.push({ x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s - 60, life: rand(0.4, 0.8), c: pick(colors), s: pick([4, 6, 8]), grav: true });
      }
    };
    const pop = (x, y, txt, c = '#FFD45E', size = 16) => g.pops.push({ x, y, txt, c, size, life: 0.9 });

    // ── โยนของขึ้นมา ──
    const launch = (kind, def) => {
      const x = rand(110, W - 110);
      const toward = (W / 2 - x) * rand(0.25, 0.55);
      const o = {
        kind, def, x, y: H + 40, vx: toward + rand(-40, 40), vy: -rand(590, 720),
        rot: 0, vr: rand(-3, 3),
      };
      if (kind === 'fruit') { o.img = imgOf(def); o.r = Math.max(o.img.width, o.img.height) / 2 - 4; }
      else if (kind === 'bomb') { o.img = BOMB_IMG; o.r = 28; }
      else { o.img = ROCK_IMG; o.r = 30; }
      g.objs.push(o);
      if (kind !== 'rock' && g.mode === 'playing') beep(220 + Math.random() * 80, 0.08, 'triangle', 0.03, 380);
    };

    const planWave = () => {
      const t = g.time;
      const n = Math.min(6, 1 + Math.floor(Math.random() * (2 + t / 15)));
      const bombP = Math.min(0.32, BOMB_START + t * 0.004);
      for (let i = 0; i < n; i++) {
        let kind = 'fruit';
        let def = pick(FRUITS);
        const r = Math.random();
        if (r < bombP) kind = 'bomb';
        else if (t > ROCK_AFTER && r < bombP + 0.1) kind = 'rock';
        else if (r > 0.97) def = GOLD;
        g.queue.push({ at: i * rand(0.12, 0.3), kind, def });
      }
      g.waveT = Math.max(1.1, 2.6 - t * 0.02) + rand(0, 0.6);
    };

    // ── ฟันโดน ──
    const sliceFruit = (o, ang) => {
      o.dead = true;
      const nx = -Math.sin(ang);
      const ny = Math.cos(ang);
      // ผ่าเป็น 2 ซีก ลอยแยกกันคนละทาง
      for (const side of [-1, 1]) {
        g.halves.push({
          img: o.img, def: o.def, side, x: o.x, y: o.y, rot: ang,
          vx: o.vx * 0.5 + nx * side * 110, vy: Math.min(o.vy, 0) * 0.3 + ny * side * 110 - 80,
          vr: side * rand(2, 4), life: 2,
        });
      }
      burst(o.x, o.y, [o.def.juice, o.def.inside, '#FFFFFF'], 14);
      // รอยน้ำผลไม้กระเด็นติดฉากหลัง (ค่อยๆ จางหาย)
      const blobs = [];
      for (let i = 0; i < 9; i++) blobs.push([rand(-34, 34), rand(-26, 26), rand(6, 16)]);
      g.splats.push({ x: o.x, y: o.y, c: o.def.juice, blobs, life: 2.5 });
      if (g.splats.length > 14) g.splats.shift();
      g.sliced++;
      const st = g.stroke;
      st.count++;
      st.last = g.time;
      st.x = o.x;
      st.y = o.y;
      const pts = o.def.score;
      g.score += pts;
      pop(o.x, o.y - 30, `+${pts}`, o.def.gold ? '#FFD45E' : '#FFFFFF', o.def.gold ? 20 : 15);
      noise(0.08, 0.12, 3500);
      beep(o.def.gold ? 1320 : 600 + st.count * 90, 0.07, 'square', 0.04);
    };

    const hitBomb = (o) => {
      o.dead = true;
      g.lives--;
      g.shake = 0.45;
      g.flash = 0.25;
      burst(o.x, o.y, ['#FF7A45', '#FFD45E', '#FFFFFF', '#3D2E6B'], 30, 360);
      pop(o.x, o.y - 30, 'ตูม! -1 ♥', '#FF5D6C', 20);
      noise(0.6, 0.3, 500);
      sfx.hit();
      endStroke();
      if (g.lives <= 0) gameOver();
    };

    const hitRock = (o) => {
      o.hitT = 0.3;
      o.vx *= -0.6;
      o.vy = Math.min(o.vy, -120);
      g.score = Math.max(0, g.score - ROCK_PENALTY);
      pop(o.x, o.y - 34, `ฟันไม่เข้า! -${ROCK_PENALTY}`, '#B79CFF', 17);
      burst(o.x, o.y, ['#9C8CC9', '#D4C8F2', '#FFFFFF'], 8, 160);
      beep(1800, 0.05, 'square', 0.05);
      beep(900, 0.12, 'square', 0.04, null, 0.04);
      bladeBroken = true; // ใบมีดเด้ง ต้องยกนิ้ว/ปล่อยเมาส์ก่อน
      trail = [];
      endStroke();
    };

    const endStroke = () => {
      const st = g.stroke;
      if (st.count >= COMBO_MIN) {
        const bonus = st.count * 10;
        g.score += bonus;
        g.maxCombo = Math.max(g.maxCombo, st.count);
        pop(st.x, st.y - 60, `คอมโบ ${st.count} ลูก! +${bonus}`, '#8CE3A8', 22);
        sfx.coin();
      }
      st.count = 0;
    };

    const gameOver = () => {
      g.mode = 'over';
      g.overAt = performance.now();
      if (g.score > best) { best = g.score; saveBest(BEST_KEY, best); g.newBest = true; }
      setTimeout(() => sfx.over(), 300);
    };

    // ระยะจากจุด (px,py) ถึงเส้น a→b
    const segDist = (px, py, ax, ay, bx, by) => {
      const dx = bx - ax;
      const dy = by - ay;
      const l2 = dx * dx + dy * dy || 1;
      const t = Math.max(0, Math.min(1, ((px - ax) * dx + (py - ay) * dy) / l2));
      return Math.hypot(px - (ax + dx * t), py - (ay + dy * t));
    };

    // ── อัปเดต ──
    const update = (dt) => {
      g.anim += dt;
      g.shake = Math.max(0, g.shake - dt);
      g.flash = Math.max(0, g.flash - dt);
      const now = performance.now();
      trail = trail.filter((p) => now - p.t < 140);
      for (const q of g.parts) {
        q.x += q.vx * dt; q.y += q.vy * dt;
        if (q.grav) q.vy += GRAVITY * 0.8 * dt;
        q.life -= dt;
      }
      g.parts = g.parts.filter((q) => q.life > 0);
      for (const q of g.pops) { q.y -= 40 * dt; q.life -= dt; }
      g.pops = g.pops.filter((q) => q.life > 0);
      for (const h of g.halves) {
        h.x += h.vx * dt; h.y += h.vy * dt; h.vy += GRAVITY * dt; h.rot += h.vr * dt; h.life -= dt;
      }
      g.halves = g.halves.filter((h) => h.life > 0 && h.y < H + 80);
      for (const s of g.splats) s.life -= dt;
      g.splats = g.splats.filter((s) => s.life > 0);
      // หน้าเริ่มเกม: โยนผลไม้เล่นๆ เป็นฉากหลัง
      if (g.mode === 'ready') {
        g.idleT -= dt;
        if (g.idleT <= 0) { launch('fruit', pick(FRUITS)); g.idleT = rand(0.5, 1); }
        for (const o of g.objs) { o.x += o.vx * dt; o.y += o.vy * dt; o.vy += GRAVITY * dt; o.rot += o.vr * dt; }
        g.objs = g.objs.filter((o) => o.y < H + 60 || o.vy < 0);
      }
      if (g.mode !== 'playing') { fresh = []; return; }
      g.time += dt;

      // ปล่อยคลื่นใหม่
      g.waveT -= dt;
      if (g.waveT <= 0 && g.queue.length === 0) planWave();
      for (const q of g.queue) q.at -= dt;
      for (const q of g.queue.filter((q) => q.at <= 0)) launch(q.kind, q.def);
      g.queue = g.queue.filter((q) => q.at > 0);

      // ฟิสิกส์
      for (const o of g.objs) {
        o.x += o.vx * dt;
        o.y += o.vy * dt;
        o.vy += GRAVITY * dt;
        o.rot += o.vr * dt;
        if (o.hitT) o.hitT -= dt;
      }

      // ฟันโดนอะไรบ้าง (เช็กทุกช่วงที่ลากผ่านตั้งแต่เฟรมที่แล้ว)
      if (down && !bladeBroken) {
        for (let i = 1; i < fresh.length; i++) {
          const a = fresh[i - 1];
          const b = fresh[i];
          if (Math.hypot(b.x - a.x, b.y - a.y) < 3) continue; // ต้องลากถึงจะฟัน
          const ang = Math.atan2(b.y - a.y, b.x - a.x);
          for (const o of g.objs) {
            if (o.dead || o.y > H + 20 || (o.hitT || 0) > 0) continue;
            if (segDist(o.x, o.y, a.x, a.y, b.x, b.y) > o.r) continue;
            if (o.kind === 'fruit') sliceFruit(o, ang);
            else if (o.kind === 'bomb') hitBomb(o);
            else hitRock(o);
            if (g.mode !== 'playing' || bladeBroken) break;
          }
          if (g.mode !== 'playing' || bladeBroken) break;
        }
      }
      fresh = fresh.slice(-1);
      if (g.stroke.count > 0 && g.time - g.stroke.last > 0.3) endStroke();

      // ผลไม้หล่นพื้นโดยไม่ถูกฟัน = เสียหัวใจ
      for (const o of g.objs) {
        if (o.dead || o.vy < 0 || o.y < H + 50) continue;
        o.dead = true;
        if (o.kind === 'fruit') {
          g.lives--;
          pop(Math.max(60, Math.min(W - 60, o.x)), H - 40, 'พลาด! -1 ♥', '#FF8FB1', 18);
          sfx.miss();
          if (g.lives <= 0) { gameOver(); break; }
        }
      }
      g.objs = g.objs.filter((o) => !o.dead);
    };

    // ── วาด ──
    const drawImg = (img, x, y, rot) => {
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(rot);
      ctx.drawImage(img, -img.width / 2, -img.height / 2);
      ctx.restore();
    };

    const draw = () => {
      const th = gameTheme();
      ctx.save();
      if (g.shake > 0) ctx.translate(rand(-8, 8) * g.shake * 2, rand(-8, 8) * g.shake * 2);

      ctx.fillStyle = skyGradient(ctx, th.sky, H);
      ctx.fillRect(-20, -20, W + 40, H + 40);
      drawStars(ctx, th.stars, W, 220, g.anim);
      drawSprite(ctx, CLOUD, th.cloud, 90, 60, 4);
      drawSprite(ctx, CLOUD, th.cloud, 560, 100, 3);
      drawHills(ctx, hills, 16, 0, H, th.far, W);

      // รอยน้ำผลไม้
      for (const s of g.splats) {
        ctx.globalAlpha = Math.min(0.55, s.life * 0.4);
        ctx.fillStyle = s.c;
        for (const [dx, dy, r] of s.blobs) ctx.fillRect(s.x + dx - r / 2, s.y + dy - r / 2, r, r);
      }
      ctx.globalAlpha = 1;

      // ซีกผลไม้
      for (const h of g.halves) {
        const { img } = h;
        ctx.save();
        ctx.translate(h.x, h.y);
        ctx.rotate(h.rot);
        ctx.globalAlpha = Math.min(1, h.life * 2);
        const hw = img.width / 2;
        // ซีกบน/ล่างของภาพ ตามแนวที่ฟัน
        const sy = h.side < 0 ? 0 : img.height / 2;
        ctx.drawImage(img, 0, sy, img.width, img.height / 2, -hw, h.side < 0 ? -img.height / 2 : 0, img.width, img.height / 2);
        // เนื้อข้างในตรงรอยฟัน
        ctx.fillStyle = h.def.inside;
        ctx.fillRect(-hw + S, h.side < 0 ? -S / 2 : 0, img.width - S * 2, S / 2);
        ctx.restore();
      }
      ctx.globalAlpha = 1;

      // ผลไม้ / ระเบิด / หิน
      for (const o of g.objs) {
        if (o.kind === 'bomb') {
          drawImg(o.img, o.x, o.y, o.rot * 0.3);
          // ไส้ระเบิดเป็นประกาย
          if (Math.floor(g.anim * 12) % 2) {
            ctx.fillStyle = '#FFD45E';
            ctx.fillRect(o.x + 14 + rand(-3, 3), o.y - 30 + rand(-3, 3), 6, 6);
          }
        } else {
          if (o.kind === 'fruit' && o.def.gold) {
            ctx.fillStyle = 'rgba(255,212,94,0.35)';
            ctx.beginPath();
            ctx.arc(o.x, o.y, o.r + 10 + Math.sin(g.anim * 8) * 3, 0, Math.PI * 2);
            ctx.fill();
          }
          drawImg(o.img, o.x, o.y, o.rot);
        }
      }

      for (const q of g.parts) {
        ctx.fillStyle = q.c;
        ctx.fillRect(q.x, q.y, q.s, q.s);
      }

      // ใบมีด: เส้นที่ลาก หัวใหญ่ หางเล็ก
      if (trail.length > 1 && !bladeBroken) {
        const now = performance.now();
        for (let i = 1; i < trail.length; i++) {
          const a = trail[i - 1];
          const b = trail[i];
          const k = 1 - (now - b.t) / 140;
          ctx.lineCap = 'round';
          ctx.strokeStyle = 'rgba(127,216,255,0.55)';
          ctx.lineWidth = 2 + 12 * k;
          ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke();
          ctx.strokeStyle = '#FFFFFF';
          ctx.lineWidth = 1 + 5 * k;
          ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke();
        }
      }

      // ประกายที่ปลายใบมีด
      if (down && trail.length && !bladeBroken && g.mode === 'playing') {
        const tip = trail[trail.length - 1];
        const s = 4 + Math.sin(g.anim * 30) * 2;
        ctx.fillStyle = '#FFFFFF';
        ctx.fillRect(tip.x - s * 2, tip.y - 1.5, s * 4, 3);
        ctx.fillRect(tip.x - 1.5, tip.y - s * 2, 3, s * 4);
      }
      // ตัวเลขคะแนน (ตัวใหญ่จะเด้งขยายตอนโผล่)
      for (const q of g.pops) {
        const grow = q.size >= 20 ? 1 + Math.max(0, q.life - 0.65) * 2.2 : 1;
        text(ctx, q.txt, q.x, q.y, { size: q.size * grow, align: 'center', font: THAI_FONT, color: q.c, shadow: INK });
      }
      ctx.restore();

      if (g.flash > 0) {
        ctx.fillStyle = `rgba(255,255,255,${g.flash * 2})`;
        ctx.fillRect(0, 0, W, H);
      }

      // HUD: คะแนน + หัวใจ
      text(ctx, pad5(g.score), 16, 28, { size: 20, color: th.hud, shadow: th.dino === 'green' ? INK : '#FFFFFF' });
      text(ctx, `HI ${pad5(Math.max(best, g.score))}`, 16, 56, { size: 11, color: th.hud });
      for (let i = 0; i < LIVES; i++) drawSprite(ctx, HEART, i < g.lives ? HEART_PAL : HEART_EMPTY_PAL, W - 34 - i * 30, 14, 3.5);

      if (g.mode === 'ready') {
        panel(ctx, 170, 110, 460, 250, th.panel, th.panelLine);
        text(ctx, 'FRUIT CHOP', W / 2, 148, { size: 24, align: 'center', color: '#FF5D6C', shadow: th.panelInk });
        text(ctx, 'กดค้างแล้วลากเมาส์ / นิ้ว ผ่านผลไม้เพื่อฟัน', W / 2, 192, { size: 17, align: 'center', font: THAI_FONT, color: th.panelInk });
        text(ctx, 'ฟันหลายลูกในครั้งเดียว = คอมโบ!', W / 2, 220, { size: 17, align: 'center', font: THAI_FONT, color: '#3FAE6A' });
        drawImg(BOMB_IMG, 250, 262, 0);
        text(ctx, 'ระเบิด -1 ♥', 280, 262, { size: 15, font: THAI_FONT, color: th.panelInk });
        drawImg(ROCK_IMG, 460, 262, 0);
        text(ctx, 'หิน ฟันไม่เข้า', 500, 262, { size: 15, font: THAI_FONT, color: th.panelInk });
        text(ctx, 'คลิกหรือแตะจอเพื่อเริ่ม', W / 2, 322, { size: 17, align: 'center', font: THAI_FONT, color: th.panelInk });
      } else if (g.mode === 'over') {
        panel(ctx, 200, 120, 400, 230, th.panel, th.panelLine);
        text(ctx, 'GAME OVER', W / 2, 156, { size: 22, align: 'center', color: '#FF5D6C', shadow: th.panelInk });
        text(ctx, g.newBest ? `NEW BEST! ${pad5(g.score)}` : `SCORE ${pad5(g.score)}`, W / 2, 196, { size: 14, align: 'center', color: th.panelInk });
        text(ctx, `ฟันผลไม้ได้ ${g.sliced} ลูก`, W / 2, 232, { size: 17, align: 'center', font: THAI_FONT, color: th.panelInk });
        text(ctx, `คอมโบสูงสุด ${g.maxCombo} ลูก`, W / 2, 260, { size: 17, align: 'center', font: THAI_FONT, color: th.panelInk });
        text(ctx, 'คลิกหรือแตะจอเพื่อเล่นอีกครั้ง', W / 2, 306, { size: 17, align: 'center', font: THAI_FONT, color: th.panelInk });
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

    // ── ควบคุม: กดค้างแล้วลาก ──
    const addPoint = (e) => {
      const p = toGame(cvs, e, W, H);
      const pt = { x: p.x, y: p.y, t: performance.now() };
      trail.push(pt);
      fresh.push(pt);
    };
    const onPointerDown = (e) => {
      e.preventDefault();
      if (g.mode === 'ready') { newGame('playing'); sfx.start(); return; }
      if (g.mode === 'over') {
        if (performance.now() - g.overAt > 800) { newGame('playing'); sfx.start(); }
        return;
      }
      down = true;
      bladeBroken = false;
      trail = [];
      fresh = [];
      addPoint(e);
      try { cvs.setPointerCapture(e.pointerId); } catch { /* ไม่เป็นไร */ }
    };
    const onPointerMove = (e) => {
      if (!down) return;
      // เมาส์บางรุ่นส่งหลายจุดในเฟรมเดียว — เก็บให้ครบจะได้ฟันไม่หลุด
      const evs = e.getCoalescedEvents ? e.getCoalescedEvents() : [e];
      for (const ev of evs.length ? evs : [e]) addPoint(ev);
    };
    const onPointerUp = () => {
      down = false;
      bladeBroken = false;
      fresh = [];
      if (g.mode === 'playing') endStroke();
    };

    cvs.addEventListener('pointerdown', onPointerDown);
    cvs.addEventListener('pointermove', onPointerMove);
    window.addEventListener('pointerup', onPointerUp);
    window.addEventListener('pointercancel', onPointerUp);
    window.addEventListener('blur', onPointerUp);
    return () => {
      cancelAnimationFrame(raf);
      cvs.removeEventListener('pointerdown', onPointerDown);
      cvs.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerup', onPointerUp);
      window.removeEventListener('pointercancel', onPointerUp);
      window.removeEventListener('blur', onPointerUp);
    };
  }, []);

  return (
    <canvas
      ref={ref}
      style={{ aspectRatio: `${W} / ${H}`, width: `min(100%, calc((100svh - var(--game-chrome, 250px)) * ${W / H}))`, margin: '0 auto', touchAction: 'none', cursor: 'crosshair' }}
      aria-label="เกม Fruit Chop: กดค้างแล้วลากผ่านผลไม้เพื่อฟัน หลบระเบิดและก้อนหิน"
      role="img"
    />
  );
}
