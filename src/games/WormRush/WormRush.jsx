import { useEffect, useRef } from 'react';
import { APPLE, BANANA, GRAPE, FRUIT_PAL, drawSprite } from '../../lib/sprites.js';
import { sfx, beep } from '../../lib/sound.js';
import { setupCanvas, text, panel, rand, pick, toGame, loadBest, saveBest, THAI_FONT, INK } from '../shared.js';

// ── game settings (ลองเปลี่ยนตัวเลขดูได้!) ──
const W = 800;
const H = 500;
const WORLD_R = 2200; // รัศมีสนาม (ใหญ่ขึ้นจากเดิม 1500)
const START_LEN = 12; // ความยาวตอนเริ่ม
const SPEED = 150; // ความเร็วปกติ
const BOOST_SPEED = 290; // ความเร็วตอนพุ่ง
const TURN = 4.4; // เลี้ยวเร็วแค่ไหน (เรเดียน/วินาที)
const BOTS = 15; // จำนวนงูบอท
const FOOD_COUNT = 800; // จำนวนผลไม้ในสนาม
const ITEM_COUNT = 12; // จำนวนไอเทมพลังพิเศษในสนาม
const BEST_KEY = 'agl-wormrush-best';

// ── ผลไม้ (อาหารของหนอน) ──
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
const CHERRY = [
  '......DGG',
  '.....DD..',
  '....D..D.',
  '...D....D',
  '.RRR..RRR',
  'RWRR.RWRR',
  'RRRR.RRRR',
  '.RR...RR.',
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
  'RRRRRRRRRR',
  'RKRRRKRRKR',
  '.RRRKRRRR.',
  '.WRRRRRRW.',
  '..WWWWWW..',
  '...GGGG...',
];
const FRUIT_COLORS = { ...FRUIT_PAL, O: '#FF9F43', K: INK };
const FRUITS = [APPLE, BANANA, GRAPE, ORANGE, CHERRY, STRAWBERRY, WATERMELON];
const APPLE_IDX = 0;

// ── ไอเทมพลังพิเศษ (time = ใช้ได้กี่วินาที) ──
const POWERS = {
  double: { name: 'อาหาร ×2', color: '#FFD45E', time: 12 },
  magnet: { name: 'แม่เหล็กดูดผลไม้', color: '#FF5D6C', time: 12 },
  speed: { name: 'วิ่งเร็ว', color: '#7FD8FF', time: 7 },
  shield: { name: 'โล่กันชน', color: '#B79CFF', time: 7 },
};
const POWER_ICONS = {
  double: [
    'Y...Y.YYY',
    '.Y.Y.....',
    '..Y....YY',
    '.Y.Y.YY..',
    'Y...Y.YYY',
  ],
  magnet: [
    'WW...WW',
    'RR...RR',
    'RR...RR',
    'RR...RR',
    'RRR.RRR',
    '.RRRRR.',
    '..RRR..',
  ],
  speed: [
    '....YY.',
    '...YY..',
    '..YY...',
    '.YYYYY.',
    '...YY..',
    '..YY...',
    '.YY....',
  ],
  shield: [
    '.SSSSS.',
    'SSWSSSS',
    'SSWSSSS',
    'SSSSSSS',
    '.SSSSS.',
    '..SSS..',
    '...S...',
  ],
};
const ICON_PAL = { Y: '#FFD45E', W: '#FFFFFF', R: '#FF5D6C', S: '#B79CFF' };

// วาดสไปรต์ลงแคนวาสเล็กครั้งเดียว (มีขอบเข้ม) แล้วค่อยแปะซ้ำ = เร็วกว่าวาดใหม่ทุกเฟรม
const spriteImage = (rows, pal, s = 3) => {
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

const SKINS = [
  ['#6BD66B', '#3FAE6A'],
  ['#FF8FB1', '#FFE3EC'],
  ['#7FD8FF', '#3FA3D6'],
  ['#FFD45E', '#FF8FB1'],
  ['#B79CFF', '#7FD8FF'],
  ['#FF7A45', '#FFD45E'],
  ['#FFFFFF', '#FF5D6C'],
  ['#8CE3A8', '#FFD45E'],
];
const NAMES = ['Noodle', 'Mochi', 'Boba', 'Ramen', 'Taro', 'Pocky', 'Wasabi', 'Kiwi', 'Mango', 'Biscuit', 'Sushi', 'Tofu', 'Pudding', 'Nacho'];

const radiusOf = (len) => 8 + Math.min(14, (len - START_LEN) * 0.045);
const normAngle = (a) => {
  a = (a + Math.PI) % (Math.PI * 2);
  if (a < 0) a += Math.PI * 2;
  return a - Math.PI;
};

export default function WormRush() {
  const ref = useRef(null);

  useEffect(() => {
    const cvs = ref.current;
    const ctx = setupCanvas(cvs, W, H);
    let best = loadBest(BEST_KEY);
    const keys = { left: false, right: false, boost: false };
    let pointer = null; // ตำแหน่งเมาส์/นิ้ว บนจอ
    let mouseDown = false;
    let boostTouch = null; // id ของนิ้วที่กดปุ่มพุ่ง
    let touchUI = false;
    let ignoreDown = false; // คลิกที่ใช้เริ่มเกม ไม่นับเป็นการพุ่ง
    let g;

    const BOOST_BTN = { x: 64, y: H - 64, r: 40 };
    const FRUIT_IMG = FRUITS.map((f) => spriteImage(f, FRUIT_COLORS));
    const ICON_IMG = {};
    for (const k in POWER_ICONS) ICON_IMG[k] = spriteImage(POWER_ICONS[k], ICON_PAL);
    const pw = (k) => g.power[k] > 0; // พลังนี้กำลังทำงานอยู่ไหม

    // ── สร้างงู ──
    const makeWorm = (x, y, len, skin, name, isPlayer = false) => {
      const angle = rand(-Math.PI, Math.PI);
      const segs = [];
      for (let i = 0; i < Math.floor(len); i++) segs.push({ x: x - Math.cos(angle) * i * 4, y: y - Math.sin(angle) * i * 4 });
      return {
        segs, len, angle, target: angle, skin, name, isPlayer, alive: true,
        r: radiusOf(len), boost: false, dropT: 0, think: 0, boostT: 0, wander: angle,
      };
    };

    const randomSpot = (minR, maxR) => {
      const a = rand(0, Math.PI * 2);
      const d = Math.sqrt(rand(minR * minR, maxR * maxR));
      return { x: Math.cos(a) * d, y: Math.sin(a) * d };
    };

    const spawnBot = () => {
      let p;
      for (let tries = 0; tries < 20; tries++) {
        p = randomSpot(0, WORLD_R * 0.85);
        const ph = g.player.segs[0];
        if (!g.player.alive || Math.hypot(p.x - ph.x, p.y - ph.y) > 600) break;
      }
      const len = Math.random() < 0.25 ? rand(60, 140) : rand(14, 45);
      g.worms.push(makeWorm(p.x, p.y, len, pick(SKINS), pick(NAMES)));
    };

    const addFood = (x, y, v = rand(0.5, 1.1), apple = false) => {
      const k = apple ? APPLE_IDX : Math.floor(Math.random() * FRUITS.length);
      g.food.push({ x, y, v, k, apple, ph: rand(0, 6) });
    };
    const scatterFood = () => {
      const p = randomSpot(0, WORLD_R - 30);
      if (Math.random() < 0.025) addFood(p.x, p.y, 4, true);
      else addFood(p.x, p.y);
    };
    const scatterItem = () => {
      const p = randomSpot(150, WORLD_R - 80);
      g.items.push({ x: p.x, y: p.y, type: pick(Object.keys(POWERS)), ph: rand(0, 6) });
    };

    const newGame = (mode) => {
      g = {
        mode, time: 0, worms: [], food: [], items: [], pops: [], parts: [],
        power: { double: 0, magnet: 0, speed: 0, shield: 0 },
        cam: { x: 0, y: 0, z: 1 }, overAt: 0, newBest: false, kills: 0, eatSfx: 0, shake: 0, bestLen: START_LEN,
      };
      g.player = makeWorm(0, 0, START_LEN, SKINS[0], 'YOU', true);
      g.worms.push(g.player);
      for (let i = 0; i < BOTS; i++) spawnBot();
      for (let i = 0; i < FOOD_COUNT; i++) scatterFood();
      for (let i = 0; i < ITEM_COUNT; i++) scatterItem();
    };
    newGame('ready');

    const start = () => {
      if (g.mode === 'ready') {
        g.mode = 'playing';
        ignoreDown = true;
        sfx.start();
      } else if (g.mode === 'over' && performance.now() - g.overAt > 800) {
        newGame('playing');
        ignoreDown = true;
        sfx.start();
      }
    };

    const burst = (x, y, colors, n = 12) => {
      for (let i = 0; i < n; i++) {
        const a = rand(0, Math.PI * 2);
        const s = rand(60, 220);
        g.parts.push({ x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s, life: rand(0.4, 0.8), c: pick(colors), s: pick([4, 6, 8]) });
      }
    };

    // งูตาย → กลายเป็นอาหาร
    const killWorm = (w, killer) => {
      w.alive = false;
      for (let i = 0; i < w.segs.length; i += 2) {
        const s = w.segs[i];
        addFood(s.x + rand(-w.r, w.r), s.y + rand(-w.r, w.r), rand(1.2, 2));
      }
      const h = w.segs[0];
      burst(h.x, h.y, [w.skin[0], w.skin[1], '#FFFFFF'], 18);
      if (w.isPlayer) {
        g.mode = 'over';
        g.overAt = performance.now();
        g.shake = 0.4;
        g.killedBy = killer ? killer.name : null;
        const score = Math.floor(g.bestLen);
        if (score > best) {
          best = score;
          saveBest(BEST_KEY, best);
          g.newBest = true;
        }
        sfx.hit();
        setTimeout(() => sfx.over(), 250);
      } else if (killer && killer.isPlayer) {
        g.kills += 1;
        g.pops.push({ x: h.x, y: h.y - 20, txt: 'KO!', life: 1, c: '#FF5D6C' });
        sfx.coin();
      }
    };

    // ตรวจว่าจุด (x,y) ชนตัวงูอื่นไหม
    const hitWorm = (self, x, y, rad) => {
      for (const o of g.worms) {
        if (o === self || !o.alive) continue;
        const oh = o.segs[0];
        const reach = o.segs.length * o.r * 0.6 + o.r + rad + 40;
        if (Math.abs(oh.x - x) > reach || Math.abs(oh.y - y) > reach) continue;
        const rr = (rad + o.r * 0.85) ** 2;
        for (let i = 0; i < o.segs.length; i++) {
          const s = o.segs[i];
          const dx = s.x - x;
          const dy = s.y - y;
          if (dx * dx + dy * dy < rr) return o;
        }
      }
      return null;
    };

    const dangerAt = (w, x, y, pad) => {
      if (Math.hypot(x, y) > WORLD_R - w.r - pad) return true;
      return !!hitWorm(w, x, y, w.r + pad);
    };

    // ── สมองงูบอท ──
    const botThink = (w, dt) => {
      w.think -= dt;
      w.boostT -= dt;
      if (w.think > 0) return;
      w.think = rand(0.12, 0.25);
      const h = w.segs[0];

      // หาอาหารใกล้ๆ
      let goal = null;
      let bestD = 260 * 260;
      for (const f of g.food) {
        const dx = f.x - h.x;
        const dy = f.y - h.y;
        const d = dx * dx + dy * dy - f.v * 4000;
        if (d < bestD) { bestD = d; goal = f; }
      }
      if (goal) w.target = Math.atan2(goal.y - h.y, goal.x - h.x);
      else {
        w.wander += rand(-0.9, 0.9);
        w.target = w.wander;
      }
      // ถ้าเข้าใกล้ขอบ ให้หันกลับเข้ากลาง
      if (Math.hypot(h.x, h.y) > WORLD_R - 220) w.target = Math.atan2(-h.y, -h.x) + rand(-0.5, 0.5);

      // หลบสิ่งกีดขวาง
      const look = 55 + w.r * 2;
      const tries = [0, 0.5, -0.5, 1, -1, 1.6, -1.6, 2.4, -2.4];
      const side = Math.random() < 0.5 ? 1 : -1;
      for (const t of tries) {
        const a = w.target + t * side;
        const safe =
          !dangerAt(w, h.x + Math.cos(a) * look * 0.5, h.y + Math.sin(a) * look * 0.5, 8) &&
          !dangerAt(w, h.x + Math.cos(a) * look, h.y + Math.sin(a) * look, 8);
        if (safe) {
          w.target = a;
          break;
        }
      }
      w.wander = w.target;

      // บางทีก็พุ่ง
      if (w.boostT <= 0 && w.len > 30 && Math.random() < 0.06) w.boostT = rand(0.4, 1.2);
    };

    const moveWorm = (w, dt) => {
      const h = w.segs[0];
      const diff = normAngle(w.target - w.angle);
      const turn = (TURN - Math.min(1.8, w.len * 0.006)) * dt;
      w.angle += Math.max(-turn, Math.min(turn, diff));

      const canBoost = w.len > START_LEN + 2;
      w.boost = canBoost && (w.isPlayer ? wantBoost() : w.boostT > 0);
      // พลังวิ่งเร็ว: เร็วขึ้นโดยตัวไม่หด
      const fast = w.isPlayer && pw('speed');
      const sp = w.boost ? BOOST_SPEED * (fast ? 1.25 : 1) : fast ? 240 : SPEED;
      h.x += Math.cos(w.angle) * sp * dt;
      h.y += Math.sin(w.angle) * sp * dt;

      // พุ่ง = เสียความยาว แล้วทิ้งอาหารไว้ข้างหลัง
      if (w.boost) {
        w.len -= 3.2 * dt;
        w.dropT -= dt;
        if (w.dropT <= 0) {
          w.dropT = 0.14;
          const t = w.segs[w.segs.length - 1];
          addFood(t.x + rand(-4, 4), t.y + rand(-4, 4), 0.35);
        }
      }

      w.r = radiusOf(w.len);
      const gap = w.r * 0.5;
      for (let i = 1; i < w.segs.length; i++) {
        const a = w.segs[i - 1];
        const b = w.segs[i];
        const dx = b.x - a.x;
        const dy = b.y - a.y;
        const d = Math.hypot(dx, dy);
        if (d > gap) {
          b.x = a.x + (dx / d) * gap;
          b.y = a.y + (dy / d) * gap;
        }
      }
      const want = Math.max(4, Math.floor(w.len));
      while (w.segs.length < want) {
        const t = w.segs[w.segs.length - 1];
        w.segs.push({ x: t.x, y: t.y });
      }
      while (w.segs.length > want) w.segs.pop();
    };

    const wantBoost = () => keys.boost || boostTouch !== null || (mouseDown && !ignoreDown);

    const eat = (w) => {
      const h = w.segs[0];
      const magnet = w.isPlayer && pw('magnet');
      const mult = w.isPlayer && pw('double') ? 2 : 1;
      const pull = (w.r + (magnet ? 170 : 34)) ** 2;
      const bite = (w.r + 6) ** 2;
      for (const f of g.food) {
        if (f.gone) continue;
        const dx = h.x - f.x;
        const dy = h.y - f.y;
        const d = dx * dx + dy * dy;
        if (d < bite) {
          f.gone = true;
          w.len += f.v * mult;
          if (w.isPlayer) {
            if (w.len > g.bestLen) g.bestLen = w.len;
            if (g.eatSfx <= 0) {
              beep(700 + Math.min(600, w.len * 2) + rand(-40, 40), 0.05, 'triangle', 0.05);
              g.eatSfx = 0.05;
            }
            if (f.apple) {
              g.pops.push({ x: f.x, y: f.y - 14, txt: `+${4 * mult}`, life: 0.8, c: '#E0892B' });
              sfx.point();
            }
          }
        } else if (d < pull) {
          const k = magnet ? 0.16 : 0.12;
          f.x += dx * k;
          f.y += dy * k;
        }
      }
      // เก็บไอเทม (เฉพาะหนอนเรา)
      if (!w.isPlayer) return;
      for (const it of g.items) {
        if (Math.hypot(h.x - it.x, h.y - it.y) < w.r + 22) {
          it.gone = true;
          const P = POWERS[it.type];
          g.power[it.type] = P.time;
          g.pops.push({ x: it.x, y: it.y - 24, txt: P.name, life: 1.2, c: P.color, thai: true });
          burst(it.x, it.y, [P.color, '#FFFFFF'], 14);
          sfx.buy();
        }
      }
    };

    const update = (dt) => {
      g.eatSfx -= dt;
      g.shake = Math.max(0, g.shake - dt);
      for (const p of g.parts) { p.x += p.vx * dt; p.y += p.vy * dt; p.vx *= 0.94; p.vy *= 0.94; p.life -= dt; }
      g.parts = g.parts.filter((p) => p.life > 0);
      for (const p of g.pops) { p.y -= 40 * dt; p.life -= dt; }
      g.pops = g.pops.filter((p) => p.life > 0);

      const pl = g.player;
      if (g.mode === 'playing') {
        g.time += dt;
        for (const k in g.power) g.power[k] = Math.max(0, g.power[k] - dt);
        if (pointer) {
          const dx = pointer.x - W / 2;
          const dy = pointer.y - H / 2;
          if (dx * dx + dy * dy > 64) pl.target = Math.atan2(dy, dx);
        }
        if (keys.left) pl.target = pl.angle - 1;
        if (keys.right) pl.target = pl.angle + 1;
      }

      for (const w of g.worms) {
        if (!w.alive) continue;
        if (w.isPlayer && g.mode !== 'playing') continue;
        if (!w.isPlayer) botThink(w, dt);
        moveWorm(w, dt);
        eat(w);
      }

      // ชนกันหรือยัง?
      for (const w of g.worms) {
        if (!w.alive) continue;
        if (w.isPlayer && g.mode !== 'playing') continue;
        const h = w.segs[0];
        if (Math.hypot(h.x, h.y) > WORLD_R - w.r * 0.5) { killWorm(w, null); continue; }
        if (w.isPlayer && pw('shield')) continue; // มีโล่ = ชนตัวคนอื่นแล้วไม่เป็นไร
        const o = hitWorm(w, h.x, h.y, w.r * 0.7);
        if (o) killWorm(w, o);
      }

      g.worms = g.worms.filter((w) => w.alive || w.isPlayer);
      g.food = g.food.filter((f) => !f.gone);
      while (g.food.length < FOOD_COUNT) scatterFood();
      g.items = g.items.filter((it) => !it.gone);
      if (g.items.length < ITEM_COUNT && Math.random() < dt * 0.5) scatterItem();
      if (g.worms.length - 1 < BOTS && Math.random() < dt * 0.8) spawnBot();

      // กล้องตามงูเรา และซูมออกเมื่อตัวใหญ่ขึ้น
      if (pl.alive) {
        const h = pl.segs[0];
        g.cam.x += (h.x - g.cam.x) * Math.min(1, dt * 12);
        g.cam.y += (h.y - g.cam.y) * Math.min(1, dt * 12);
      }
      const zWant = Math.max(0.55, 1 - (pl.len - START_LEN) * 0.0022);
      g.cam.z += (zWant - g.cam.z) * Math.min(1, dt * 2);
    };

    // ── วาด ──
    const drawWorm = (w, view) => {
      const segs = w.segs;
      const r = w.r;
      const inView = (s) => s.x > view.x0 - r && s.x < view.x1 + r && s.y > view.y0 - r && s.y < view.y1 + r;
      // เส้นขอบ
      ctx.fillStyle = w.boost && Math.floor(g.time * 20) % 2 ? '#FFFFFF' : INK;
      for (let i = segs.length - 1; i >= 0; i--) {
        const s = segs[i];
        if (!inView(s)) continue;
        ctx.beginPath();
        ctx.arc(s.x, s.y, r + 2.5, 0, Math.PI * 2);
        ctx.fill();
      }
      // ลายตัว
      for (let i = segs.length - 1; i >= 0; i--) {
        const s = segs[i];
        if (!inView(s)) continue;
        ctx.fillStyle = Math.floor(i / 4) % 2 ? w.skin[1] : w.skin[0];
        ctx.beginPath();
        ctx.arc(s.x, s.y, r, 0, Math.PI * 2);
        ctx.fill();
      }
      // หัว + ตา
      const h = segs[0];
      ctx.fillStyle = w.skin[0];
      ctx.beginPath();
      ctx.arc(h.x, h.y, r, 0, Math.PI * 2);
      ctx.fill();
      const ca = Math.cos(w.angle);
      const sa = Math.sin(w.angle);
      for (const side of [-1, 1]) {
        const ex = h.x + ca * r * 0.35 - sa * r * 0.48 * side;
        const ey = h.y + sa * r * 0.35 + ca * r * 0.48 * side;
        ctx.fillStyle = '#FFFFFF';
        ctx.beginPath();
        ctx.arc(ex, ey, r * 0.42, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = INK;
        ctx.beginPath();
        ctx.arc(ex + ca * r * 0.16, ey + sa * r * 0.16, r * 0.22, 0, Math.PI * 2);
        ctx.fill();
      }
      // แก้มชมพู
      ctx.fillStyle = 'rgba(255,93,108,0.45)';
      for (const side of [-1, 1]) {
        ctx.beginPath();
        ctx.arc(h.x - ca * r * 0.15 - sa * r * 0.75 * side, h.y - sa * r * 0.15 + ca * r * 0.75 * side, r * 0.2, 0, Math.PI * 2);
        ctx.fill();
      }
      // ชื่อ
      if (!w.isPlayer) text(ctx, w.name, h.x, h.y - r - 14, { size: 9, align: 'center', color: INK });
    };

    const draw = () => {
      const { cam } = g;
      const z = cam.z;
      const view = { x0: cam.x - W / 2 / z, x1: cam.x + W / 2 / z, y0: cam.y - H / 2 / z, y1: cam.y + H / 2 / z };

      ctx.save();
      if (g.shake > 0) ctx.translate(rand(-6, 6), rand(-6, 6));
      ctx.fillStyle = '#9C8CC9';
      ctx.fillRect(-10, -10, W + 20, H + 20);

      ctx.save();
      ctx.translate(W / 2, H / 2);
      ctx.scale(z, z);
      ctx.translate(-cam.x, -cam.y);

      // พื้นสนาม (ตาราง)
      ctx.save();
      ctx.beginPath();
      ctx.arc(0, 0, WORLD_R, 0, Math.PI * 2);
      ctx.fillStyle = '#E4D8FF';
      ctx.fill();
      ctx.clip();
      const T = 64;
      ctx.fillStyle = '#D9CBFA';
      for (let ty = Math.floor(view.y0 / T); ty * T < view.y1; ty++) {
        for (let tx = Math.floor(view.x0 / T); tx * T < view.x1; tx++) {
          if ((tx + ty) % 2 === 0) ctx.fillRect(tx * T, ty * T, T, T);
        }
      }
      ctx.restore();
      ctx.lineWidth = 10;
      ctx.strokeStyle = '#FF5D6C';
      ctx.setLineDash([30, 20]);
      ctx.beginPath();
      ctx.arc(0, 0, WORLD_R, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);

      // ผลไม้
      const now = performance.now() / 1000;
      for (const f of g.food) {
        if (f.x < view.x0 - 20 || f.x > view.x1 + 20 || f.y < view.y0 - 20 || f.y > view.y1 + 20) continue;
        const img = FRUIT_IMG[f.k];
        const size = f.apple ? 30 : 11 + f.v * 7; // ผลไม้ค่ามาก = ลูกใหญ่
        const sc = (size / Math.max(img.width, img.height)) * (1 + 0.08 * Math.sin(now * 4 + f.ph));
        const iw = img.width * sc;
        const ih = img.height * sc;
        ctx.drawImage(img, f.x - iw / 2, f.y - ih / 2 + (f.apple ? Math.sin(now * 3 + f.ph) * 2 : 0), iw, ih);
      }

      // ไอเทมพลังพิเศษ: ฟองกลมเรืองแสง + ไอคอน
      for (const it of g.items) {
        if (it.x < view.x0 - 40 || it.x > view.x1 + 40 || it.y < view.y0 - 40 || it.y > view.y1 + 40) continue;
        const P = POWERS[it.type];
        const bob = Math.sin(now * 3 + it.ph) * 4;
        const r = 20 + Math.sin(now * 6 + it.ph) * 2;
        ctx.globalAlpha = 0.3;
        ctx.fillStyle = P.color;
        ctx.beginPath();
        ctx.arc(it.x, it.y + bob, r + 8, 0, Math.PI * 2);
        ctx.fill();
        ctx.globalAlpha = 1;
        ctx.fillStyle = INK;
        ctx.beginPath();
        ctx.arc(it.x, it.y + bob, r, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = P.color;
        ctx.lineWidth = 3;
        ctx.stroke();
        const img = ICON_IMG[it.type];
        const s = 26 / Math.max(img.width, img.height);
        ctx.drawImage(img, it.x - (img.width * s) / 2, it.y + bob - (img.height * s) / 2, img.width * s, img.height * s);
      }

      // งู (งูเราอยู่บนสุด)
      for (const w of g.worms) if (w.alive && !w.isPlayer) drawWorm(w, view);
      if (g.player.alive) {
        drawWorm(g.player, view);
        const h = g.player.segs[0];
        // โล่ = วงฟองรอบหัว (กะพริบตอนใกล้หมด)
        if (pw('shield') && (g.power.shield > 2 || Math.floor(now * 8) % 2)) {
          ctx.strokeStyle = POWERS.shield.color;
          ctx.lineWidth = 4;
          ctx.globalAlpha = 0.85;
          ctx.beginPath();
          ctx.arc(h.x, h.y, g.player.r + 12 + Math.sin(now * 8) * 2, 0, Math.PI * 2);
          ctx.stroke();
          ctx.globalAlpha = 1;
        }
        // แม่เหล็ก = วงประรอบหัว บอกระยะดูด
        if (pw('magnet')) {
          ctx.strokeStyle = 'rgba(255,93,108,0.5)';
          ctx.lineWidth = 2;
          ctx.setLineDash([8, 10]);
          ctx.beginPath();
          ctx.arc(h.x, h.y, g.player.r + 170, now * 0.8, now * 0.8 + Math.PI * 2);
          ctx.stroke();
          ctx.setLineDash([]);
        }
      }

      for (const p of g.parts) {
        ctx.fillStyle = p.c;
        ctx.fillRect(p.x, p.y, p.s, p.s);
      }
      for (const p of g.pops) {
        text(ctx, p.txt, p.x, p.y, p.thai
          ? { size: 18, align: 'center', color: p.c, shadow: INK, font: THAI_FONT }
          : { size: 14, align: 'center', color: p.c, shadow: '#fff' });
      }
      ctx.restore();

      drawHud();
      ctx.restore();
    };

    const drawHud = () => {
      const pl = g.player;
      // คะแนน
      text(ctx, `LEN ${Math.floor(pl.alive ? pl.len : g.bestLen)}`, 16, 24, { size: 14, color: INK, shadow: '#fff' });
      text(ctx, `HI ${Math.max(best, Math.floor(g.bestLen))}`, 16, 48, { size: 10, color: INK });
      if (g.kills) text(ctx, `KO ${g.kills}`, 16, 68, { size: 10, color: '#FF5D6C' });

      // พลังที่กำลังใช้อยู่ + หลอดเวลา
      let py = 90;
      for (const k in POWERS) {
        if (!pw(k)) continue;
        const P = POWERS[k];
        const img = ICON_IMG[k];
        const s = 22 / Math.max(img.width, img.height);
        ctx.drawImage(img, 16, py, img.width * s, img.height * s);
        ctx.fillStyle = INK;
        ctx.fillRect(44, py + 4, 104, 14);
        ctx.fillStyle = P.color;
        ctx.fillRect(46, py + 6, 100 * (g.power[k] / P.time), 10);
        py += 28;
      }

      // อันดับ
      const top = g.worms.filter((w) => w.alive).sort((a, b) => b.len - a.len).slice(0, 5);
      panel(ctx, W - 186, 10, 172, 26 + top.length * 18);
      text(ctx, 'TOP 5', W - 100, 26, { size: 10, align: 'center', color: '#FF5D6C' });
      top.forEach((w, i) => {
        const y = 46 + i * 18;
        const c = w.isPlayer ? '#3FAE6A' : INK;
        text(ctx, `${i + 1}.${w.name}`, W - 176, y, { size: 8, color: c });
        text(ctx, String(Math.floor(w.len)), W - 22, y, { size: 8, color: c, align: 'right' });
      });

      // แผนที่เล็ก
      const mx = W - 60;
      const my = H - 60;
      const mr = 46;
      ctx.fillStyle = 'rgba(42,27,77,0.55)';
      ctx.beginPath();
      ctx.arc(mx, my, mr, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#FFFFFF';
      ctx.lineWidth = 2;
      ctx.stroke();
      for (const it of g.items) {
        ctx.fillStyle = POWERS[it.type].color;
        ctx.fillRect(mx + (it.x / WORLD_R) * mr - 1, my + (it.y / WORLD_R) * mr - 1, 2, 2);
      }
      for (const w of g.worms) {
        if (!w.alive) continue;
        const h = w.segs[0];
        ctx.fillStyle = w.isPlayer ? '#FFFFFF' : w.skin[0];
        const s = w.isPlayer ? 6 : 3;
        ctx.fillRect(mx + (h.x / WORLD_R) * mr - s / 2, my + (h.y / WORLD_R) * mr - s / 2, s, s);
      }

      // ปุ่มพุ่ง (มือถือ)
      if (touchUI && g.mode === 'playing') {
        ctx.fillStyle = boostTouch !== null ? 'rgba(255,212,94,0.9)' : 'rgba(255,255,255,0.6)';
        ctx.beginPath();
        ctx.arc(BOOST_BTN.x, BOOST_BTN.y, BOOST_BTN.r, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = INK;
        ctx.lineWidth = 3;
        ctx.stroke();
        text(ctx, 'พุ่ง!', BOOST_BTN.x, BOOST_BTN.y + 1, { size: 16, align: 'center', font: THAI_FONT });
      }

      if (g.mode === 'ready') {
        panel(ctx, 150, 100, 500, 280);
        text(ctx, 'WORM RUSH', W / 2, 138, { size: 22, align: 'center', color: '#6BD66B', shadow: INK });
        text(ctx, 'ขยับเมาส์ / ลากนิ้ว = บังคับหนอน', W / 2, 180, { size: 17, align: 'center', font: THAI_FONT });
        text(ctx, 'กดค้าง / SPACE = พุ่ง (ตัวจะสั้นลง)', W / 2, 208, { size: 17, align: 'center', font: THAI_FONT });
        text(ctx, 'กินผลไม้ให้ตัวยาว อย่าเอาหัวชนตัวคนอื่น!', W / 2, 236, { size: 17, align: 'center', font: THAI_FONT, color: '#FF5D6C' });
        text(ctx, 'เก็บไอเทมในฟองกลม:', W / 2, 268, { size: 16, align: 'center', font: THAI_FONT });
        ['double', 'magnet', 'speed', 'shield'].forEach((k, i) => {
          const x = 205 + i * 120;
          const img = ICON_IMG[k];
          const s = 18 / Math.max(img.width, img.height);
          ctx.drawImage(img, x - 30, 290, img.width * s, img.height * s);
          text(ctx, ['×2', 'แม่เหล็ก', 'เร็ว', 'โล่'][i], x - 6, 300, { size: 15, font: THAI_FONT });
        });
        text(ctx, 'คลิกหรือแตะจอเพื่อเริ่ม', W / 2, 346, { size: 17, align: 'center', font: THAI_FONT, color: '#3FAE6A' });
      } else if (g.mode === 'over') {
        panel(ctx, 200, 130, 400, 190);
        text(ctx, 'GAME OVER', W / 2, 164, { size: 20, align: 'center', color: '#FF5D6C', shadow: INK });
        text(ctx, g.killedBy ? `ชน ${g.killedBy} เข้าให้แล้ว!` : 'ตกขอบสนาม!', W / 2, 202, { size: 17, align: 'center', font: THAI_FONT });
        text(ctx, g.newBest ? `NEW BEST! ${Math.floor(g.bestLen)}` : `LENGTH ${Math.floor(g.bestLen)}  KO ${g.kills}`, W / 2, 240, { size: 13, align: 'center' });
        text(ctx, 'คลิก / SPACE เพื่อเล่นอีกครั้ง', W / 2, 284, { size: 17, align: 'center', font: THAI_FONT });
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

    // ── ควบคุม ──
    const onKeyDown = (e) => {
      const c = e.code;
      if (c === 'ArrowLeft' || c === 'KeyA') { keys.left = true; e.preventDefault(); }
      else if (c === 'ArrowRight' || c === 'KeyD') { keys.right = true; e.preventDefault(); }
      else if (c === 'Space' || c === 'Enter' || c === 'ArrowUp' || c === 'KeyW') {
        e.preventDefault();
        if (g.mode === 'playing') keys.boost = true;
        else if (!e.repeat) start();
      }
    };
    const onKeyUp = (e) => {
      const c = e.code;
      if (c === 'ArrowLeft' || c === 'KeyA') keys.left = false;
      else if (c === 'ArrowRight' || c === 'KeyD') keys.right = false;
      else if (c === 'Space' || c === 'Enter' || c === 'ArrowUp' || c === 'KeyW') keys.boost = false;
    };
    const onPointerDown = (e) => {
      e.preventDefault();
      const p = toGame(cvs, e, W, H);
      if (e.pointerType !== 'mouse') touchUI = true;
      if (g.mode !== 'playing') {
        pointer = p;
        start();
        return;
      }
      if (e.pointerType !== 'mouse' && Math.hypot(p.x - BOOST_BTN.x, p.y - BOOST_BTN.y) < BOOST_BTN.r + 10) {
        boostTouch = e.pointerId;
        return;
      }
      pointer = p;
      if (e.pointerType === 'mouse') { mouseDown = true; ignoreDown = false; }
    };
    const onPointerMove = (e) => {
      if (e.pointerId === boostTouch) return;
      if (e.pointerType === 'mouse' || e.buttons) pointer = toGame(cvs, e, W, H);
    };
    const onPointerUp = (e) => {
      if (e.pointerId === boostTouch) boostTouch = null;
      if (e.pointerType === 'mouse') { mouseDown = false; ignoreDown = false; }
    };

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    cvs.addEventListener('pointerdown', onPointerDown);
    cvs.addEventListener('pointermove', onPointerMove);
    window.addEventListener('pointerup', onPointerUp);
    window.addEventListener('pointercancel', onPointerUp);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      cvs.removeEventListener('pointerdown', onPointerDown);
      cvs.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerup', onPointerUp);
      window.removeEventListener('pointercancel', onPointerUp);
    };
  }, []);

  return (
    <canvas
      ref={ref}
      style={{ aspectRatio: `${W} / ${H}`, width: `min(100%, calc((100svh - var(--game-chrome, 250px)) * ${W / H}))`, margin: '0 auto', touchAction: 'none', cursor: 'crosshair' }}
      aria-label="เกม Worm Rush: บังคับหนอนด้วยเมาส์ กินอาหารให้ตัวยาว หลบงูตัวอื่น"
      role="img"
    />
  );
}
