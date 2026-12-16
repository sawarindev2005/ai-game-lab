import { useEffect, useRef } from 'react';
import { ZOMBIE, ZOMBIE_PAL, CACTUS, CACTUS_PAL, sunRows, SUN_PAL, drawSprite } from '../../lib/sprites.js';
import { sfx, engineStart, engineSet, engineStop } from '../../lib/sound.js';
import { setupCanvas, text, panel, rand, pick, toGame, makeHills, drawHills, iconLabel, THAI_FONT, PIXEL_FONT, INK } from '../shared.js';
import { ICONS as PX } from '../../lib/icons.js';

// ─────────────────────────────────────────────────────────────
//  ROAD SMASH: ขับรถชนซอมบี้ เก็บเงิน แต่งรถ แล้วไปให้ถึงเส้นชัย
//  ลองแก้ตัวเลขด้านล่างดูได้!
// ─────────────────────────────────────────────────────────────
const W = 800;
const H = 500;
const G = 900; // แรงโน้มถ่วง
const PX_PER_M = 10; // 10 px = 1 เมตร
const START_X = 150;
const NITRO_ACC = 650;
const SAVE_KEY = 'agl-roadsmash-save';

// ── ด่าน ──
const STAGES = [
  {
    name: 'ทุ่งหญ้าสนธยา', en: 'SUNSET FIELDS', goal: 450, seed: 11, hill: 1.0, bump: 0.2, climb: 0, rampGap: [1300, 2000], density: 1,
    mix: { walker: 8, runner: 1, tank: 1 }, bonus: 400,
    sky: ['#FFB35E', '#FF8FB1'], far: '#B06FA8', near: '#7E5BA0', top: '#6BD66B', soil: '#A2683F', soil2: '#8A5634', prop: 'tree',
  },
  {
    name: 'ทะเลทรายร้อนระอุ', en: 'DUSTY DESERT', goal: 700, seed: 27, hill: 1.25, bump: 0.6, climb: 0.006, rampGap: [1100, 1700], density: 1.15,
    mix: { walker: 6, runner: 3, tank: 2, crate: 2 }, bonus: 800,
    sky: ['#FFE3A0', '#FFC37A'], far: '#E8A15A', near: '#D08A4E', top: '#F5D08A', soil: '#C98A4B', soil2: '#B0763C', prop: 'cactus',
  },
  {
    name: 'เมืองร้างยามค่ำ', en: 'GHOST TOWN', goal: 1000, seed: 43, hill: 1.4, bump: 0.8, climb: 0.012, rampGap: [900, 1500], density: 1.3,
    mix: { walker: 5, runner: 4, tank: 3, crate: 2, brute: 1 }, bonus: 1300,
    sky: ['#2A1B4D', '#6E5DA3'], far: '#3D2E6B', near: '#4A3B7A', top: '#9C8CC9', soil: '#4A3F6B', soil2: '#3D3359', prop: 'lamp', night: true,
  },
  {
    name: 'ภูเขาหิมะ', en: 'FROST PEAK', goal: 1400, seed: 59, hill: 1.7, bump: 1.0, climb: 0.022, rampGap: [800, 1300], density: 1.45,
    mix: { walker: 4, runner: 4, tank: 3, brute: 2, crate: 1 }, bonus: 2000,
    sky: ['#9FD4FF', '#E8F8FF'], far: '#FFFFFF', near: '#C9E2F5', top: '#FFFFFF', soil: '#7FA3C9', soil2: '#6A8DB3', prop: 'pine',
  },
];

// ── อัปเกรด (ระดับ 0–4) ──
const MAX_LV = 4;
const PRICE_MULT = [1, 2, 3.5, 5.5];
const UPGRADES = [
  { key: 'engine', name: 'เครื่องยนต์', desc: 'เร่งแรง วิ่งเร็วขึ้น', base: 150 },
  { key: 'wheels', name: 'ล้อออฟโรด', desc: 'ปีนเนินเก่งขึ้น', base: 100 },
  { key: 'fuel', name: 'ถังน้ำมัน', desc: 'วิ่งได้ไกลขึ้น', base: 120 },
  { key: 'ram', name: 'กันชนหนาม', desc: 'ชนแรง ไม่เสียความเร็ว', base: 120 },
  { key: 'nitro', name: 'ไนตรัส', desc: 'กด SPACE พุ่งแรง!', base: 200 },
  { key: 'gun', name: 'ปืนบนหลังคา', desc: 'ยิงซอมบี้อัตโนมัติ', base: 250 },
];
const priceOf = (u, lv) => Math.round((u.base * PRICE_MULT[lv]) / 10) * 10;

const statsOf = (up) => ({
  accel: 260 + up.engine * 85,
  top: 330 + up.engine * 75,
  fuel: 10 + up.fuel * 5,
  hill: 1 - up.wheels * 0.13,
  wheelR: 12 + up.wheels * 1.5,
  ram: up.ram,
  nitro: up.nitro ? 1.5 + up.nitro * 1.1 : 0,
  ammo: up.gun * 6,
  gunRate: 1.0 - up.gun * 0.15,
});

// ── ซอมบี้ ──
const ZTYPES = {
  walker: { hp: 1, s: 3, speed: 25, mass: 1, reward: 20, pal: ZOMBIE_PAL },
  runner: { hp: 1, s: 3, speed: 75, mass: 0.9, reward: 25, pal: { ...ZOMBIE_PAL, G: '#A8D98C', T: '#FF8FB1', P: '#3D2E6B' } },
  tank: { hp: 3, s: 4, speed: 18, mass: 2.2, reward: 50, pal: { ...ZOMBIE_PAL, G: '#7DB86A', T: '#FFD45E', P: '#5A4A80' } },
  brute: { hp: 6, s: 5, speed: 14, mass: 3.4, reward: 100, pal: { ...ZOMBIE_PAL, G: '#6FA86A', T: '#B86B32', P: '#3D2E6B', R: '#FFD45E' } },
  crate: { hp: 2, s: 4, speed: 0, mass: 1.4, reward: 5 },
};
const CRATE = ['DDDDDDDD', 'DOBOOBOD', 'DBOOOOBD', 'DOOBBOOD', 'DOOBBOOD', 'DBOOOOBD', 'DOBOOBOD', 'DDDDDDDD'];
const CRATE_PAL = { D: INK, O: '#E8A15A', B: '#B86B32' };

// ── ไอคอนอัปเกรด ──
const padRows = (rows) => {
  const w = Math.max(...rows.map((r) => r.length));
  return rows.map((r) => r.padEnd(w, '.'));
};
const ICON_PAL = { D: INK, S: '#C9C9D9', W: '#FFFFFF', K: '#3D2E6B', R: '#FF5D6C', B: '#7FD8FF', Y: '#FFD45E', O: '#FF7A45' };
const ICONS = {
  engine: padRows(['..DDDDDD..', '.DSSSSSSD.', 'DDSWSSWSDD', 'DSSSSSSSSD', 'DSSDDDDSSD', 'DSSSSSSSSD', '.DDDDDDDD.']),
  wheels: padRows(['..DDDDD..', '.DKKKKKD.', 'DKKSSSKKD', 'DKSSWSSKD', 'DKSWDWSKD', 'DKSSWSSKD', 'DKKSSSKKD', '.DKKKKKD.', '..DDDDD..']),
  fuel: padRows(['..DDD...', '.DRRD...', 'DDDDDDDD', 'DRRRRRRD', 'DRWRRRRD', 'DRRWRRRD', 'DRRRWRRD', 'DRRRRWRD', 'DRRRRRRD', 'DDDDDDDD']),
  ram: padRows(['DD........', 'DSDDD.....', 'DSSSSDDD..', 'DSSDD.....', 'DSSDDDDD..', 'DSSSSSSSD.', 'DSSDDDDD..', 'DSSDD.....', 'DSSSSDDD..', 'DSDDD.....', 'DD........']),
  nitro: padRows(['..DD..', '.DYOD.', '.DDDD.', 'DBBBBD', 'DBWBBD', 'DBWBBD', 'DBBBBD', 'DBBBBD', 'DBBBBD', '.DDDD.']),
  gun: padRows(['...DDD......', '..DSSSDDDDDD', '.DSSSSSSSSSD', 'DSSSSSDDDDDD', 'DSSDSD......', 'DDD.DD......']),
};

const PAINTS = ['#FF5D6C', '#7FD8FF', '#FFD45E', '#6BD66B', '#B79CFF', '#FFFFFF'];

// ── ช่วยคำนวณ ──
function mulberry32(a) {
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const normAngle = (a) => {
  a = (a + Math.PI) % (Math.PI * 2);
  if (a < 0) a += Math.PI * 2;
  return a - Math.PI;
};
const hash = (n) => {
  const x = Math.sin(n * 127.1) * 43758.5453;
  return x - Math.floor(x);
};

// สร้างพื้นถนนเป็นเนินๆ (ค่า y ยิ่งน้อย = ยิ่งสูง)
const STEP = 10;
function buildTerrain(st) {
  const rng = mulberry32(st.seed);
  const goalX = st.goal * PX_PER_M + START_X;
  const n = Math.ceil((goalX + 2500) / STEP);
  const h = new Float32Array(n);
  const p = [rng() * 6, rng() * 6, rng() * 6, rng() * 6];
  for (let i = 0; i < n; i++) {
    const x = i * STEP;
    const ease = Math.min(1, Math.max(0, (x - 300) / 900));
    const y =
      55 * st.hill * Math.sin(x / 320 + p[0]) +
      30 * st.hill * Math.sin(x / 140 + p[1]) +
      14 * st.hill * Math.sin(x / 610 + p[2]) +
      9 * st.bump * Math.sin(x / 34 + p[3]);
    h[i] = ease * y - Math.max(0, x - 600) * st.climb;
  }
  // ทางลาดกระโดด
  const ramps = [];
  let rx = 1400 + rng() * 400;
  while (rx < goalX - 400) {
    const len = 200 + rng() * 80;
    const rh = 55 + rng() * 40 * st.hill;
    const i0 = Math.floor(rx / STEP);
    const i1 = Math.floor((rx + len) / STEP);
    const baseAt = h[Math.min(n - 1, i1 + 1)];
    for (let i = i0; i <= i1 && i < n; i++) {
      const t = (i - i0) / (i1 - i0);
      h[i] = Math.min(h[i], h[i0] + (baseAt - h[i0]) * t - rh * t);
    }
    ramps.push([rx, rx + len]);
    rx += st.rampGap[0] + rng() * (st.rampGap[1] - st.rampGap[0]);
  }
  const ground = (x) => {
    const f = x / STEP;
    const i = Math.max(0, Math.min(n - 2, Math.floor(f)));
    const t = Math.max(0, Math.min(1, f - i));
    return h[i] + (h[i + 1] - h[i]) * t;
  };
  // ความชันของพื้นที่ล้อเพิ่งวิ่งผ่านมา (ไม่มองข้ามหน้าผาไปข้างหน้า)
  const slope = (x, dir = 1) => (dir >= 0 ? (ground(x) - ground(x - 8)) / 8 : (ground(x + 8) - ground(x)) / 8);
  return { ground, slope, ramps, goalX };
}

const defaultSave = () => ({
  money: 0, up: { engine: 0, wheels: 0, fuel: 0, ram: 0, nitro: 0, gun: 0 }, unlocked: 0, cleared: [], best: [0, 0, 0, 0], paint: 0, runs: 0,
});
const loadSave = () => {
  try {
    const s = JSON.parse(localStorage.getItem(SAVE_KEY));
    if (s && s.up) return { ...defaultSave(), ...s, up: { ...defaultSave().up, ...s.up } };
  } catch { /* ignore */ }
  return defaultSave();
};
const writeSave = (s) => {
  try { localStorage.setItem(SAVE_KEY, JSON.stringify(s)); } catch { /* ignore */ }
};

export default function RoadSmash() {
  const ref = useRef(null);

  useEffect(() => {
    const cvs = ref.current;
    const ctx = setupCanvas(cvs, W, H);
    let save = loadSave();
    let mode = 'garage'; // garage | drive | result
    let stageSel = Math.min(save.unlocked, STAGES.length - 1);
    let run = null;
    let result = null;
    let buttons = [];
    let holdZones = [];
    const holds = new Map(); // pointerId → 'gas' | 'brake' | 'tiltL' | 'tiltR' | 'nitro'
    const keys = { gas: false, brake: false, tiltL: false, tiltR: false, nitro: false };
    let clock = 0;
    let resetArm = 0;
    let garageParts = [];
    const terrains = {};
    const getTerrain = (i) => (terrains[i] ||= buildTerrain(STAGES[i]));
    const bgCache = STAGES.map((st, i) => ({
      far: makeHills(40, st.night ? 150 : 120, st.night ? 70 : 50, 25, 2, 5, i * 1.3),
      near: makeHills(60, 70, 30, 15, 3, 7, i * 2.1 + 0.5),
    }));
    const sun = sunRows(16);

    const holding = (k) => keys[k] || [...holds.values()].includes(k);

    // ── เริ่ม / จบรอบ ──
    const startRun = () => {
      if (stageSel > save.unlocked) return;
      const st = STAGES[stageSel];
      const tr = getTerrain(stageSel);
      const s = statsOf(save.up);
      const zombies = [];
      const total = Object.values(st.mix).reduce((a, b) => a + b, 0);
      const pickType = () => {
        let r = Math.random() * total;
        for (const [k, v] of Object.entries(st.mix)) {
          r -= v;
          if (r <= 0) return k;
        }
        return 'walker';
      };
      let x = 650;
      while (x < tr.goalX - 150) {
        x += rand(170, 380) / st.density;
        if (tr.ramps.some(([a, b]) => x > a - 80 && x < b + 260)) continue;
        const horde = Math.random() < 0.12 + stageSel * 0.05 ? Math.floor(rand(3, 6)) : 1;
        for (let i = 0; i < horde; i++) {
          const type = horde > 1 && i > 0 ? pick(['walker', 'walker', 'runner']) : pickType();
          const zt = ZTYPES[type];
          zombies.push({ x: x + i * 30, y: 0, type, hp: zt.hp, state: 'walk', anim: rand(0, 1), cool: 0, rot: 0, life: 3 });
        }
        x += horde * 30;
      }
      run = {
        st, tr, s, zombies, parts: [], pops: [], tracers: [],
        car: {
          x: START_X, y: tr.ground(START_X), vx: 0, vy: 0, angle: 0, angVel: 0, onGround: true,
          fuel: s.fuel, nitro: s.nitro, ammo: s.ammo, gunCd: 0.5, wheelRot: 0, stillT: 0, crashed: false,
        },
        cam: { x: 0, y: tr.ground(START_X) - H * 0.62 },
        money: 0, kills: 0, maxX: START_X, shake: 0, end: null, endT: 0, nitroSfx: 0, time: 0,
      };
      mode = 'drive';
      engineStart();
      sfx.start();
    };

    const endRun = (reason) => {
      if (run.end) return;
      run.end = reason;
      run.endT = reason === 'win' ? 2.2 : reason === 'crash' ? 1.6 : 1.0;
      if (reason === 'win') sfx.win();
      else if (reason === 'fuel' || reason === 'stuck') sfx.over();
    };

    const finishRun = () => {
      engineStop();
      const st = run.st;
      const dist = Math.floor((run.maxX - START_X) / PX_PER_M);
      const win = run.end === 'win';
      const firstClear = win && !save.cleared.includes(stageSel);
      const distMoney = Math.min(dist, st.goal);
      const bonus = firstClear ? st.bonus : 0;
      const prevBest = save.best[stageSel] || 0;
      save.money += run.money + distMoney + bonus;
      save.best[stageSel] = Math.max(prevBest, Math.min(dist, st.goal));
      save.runs += 1;
      if (firstClear) {
        save.cleared.push(stageSel);
        save.unlocked = Math.max(save.unlocked, Math.min(STAGES.length - 1, stageSel + 1));
      }
      writeSave(save);
      result = {
        reason: run.end, dist, kills: run.kills, zombieMoney: run.money, distMoney, bonus, newBest: dist > prevBest && prevBest > 0,
        win, last: stageSel === STAGES.length - 1, stage: stageSel,
      };
      if (win && stageSel < STAGES.length - 1) stageSel += 1;
      mode = 'result';
    };

    const toGarage = () => {
      mode = 'garage';
      sfx.click();
    };

    const buy = (u) => {
      const lv = save.up[u.key];
      if (lv >= MAX_LV) return;
      const price = priceOf(u, lv);
      if (save.money < price) {
        sfx.miss();
        return;
      }
      save.money -= price;
      save.up[u.key] = lv + 1;
      writeSave(save);
      sfx.buy();
      for (let i = 0; i < 16; i++) {
        garageParts.push({ x: 400 + rand(-90, 90), y: 230 + rand(-40, 10), vx: rand(-120, 120), vy: rand(-260, -80), life: rand(0.5, 0.9), c: pick(['#FFD45E', '#FFFFFF', '#7FD8FF']), s: pick([4, 6]) });
      }
    };

    // ── อนุภาค ──
    const burst = (x, y, colors, n = 12, power = 1) => {
      for (let i = 0; i < n; i++) {
        run.parts.push({ x, y, vx: rand(-160, 220) * power, vy: rand(-320, -60) * power, life: rand(0.5, 1), c: pick(colors), s: pick([4, 5, 6]), g: true });
      }
    };

    const carBox = (c) => {
      const r = run.s.wheelR;
      const pts = [[-54, 0], [62, 0], [-54, -r - 48], [62, -r - 48]];
      let x0 = Infinity, x1 = -Infinity, y0 = Infinity, y1 = -Infinity;
      const ca = Math.cos(c.angle), sa = Math.sin(c.angle);
      for (const [lx, ly] of pts) {
        const wx = c.x + lx * ca - ly * sa;
        const wy = c.y + lx * sa + ly * ca;
        x0 = Math.min(x0, wx); x1 = Math.max(x1, wx); y0 = Math.min(y0, wy); y1 = Math.max(y1, wy);
      }
      return { x0, x1, y0, y1 };
    };
    const carPoint = (c, lx, ly) => ({
      x: c.x + lx * Math.cos(c.angle) - ly * Math.sin(c.angle),
      y: c.y + lx * Math.sin(c.angle) + ly * Math.cos(c.angle),
    });

    const killZombie = (z, vx, byGun = false) => {
      const zt = ZTYPES[z.type];
      z.state = 'fly';
      z.fvx = vx * rand(0.9, 1.3) + rand(20, 120);
      z.fvy = -rand(260, 480) - Math.abs(vx) * 0.25;
      z.spin = rand(-14, 14);
      z.bounces = 0;
      run.kills += 1;
      run.money += zt.reward;
      const h = 14 * zt.s;
      run.pops.push({ x: z.x, y: z.y - h - 10, txt: `+$${zt.reward}`, life: 0.9, c: '#FFD45E' });
      if (z.type === 'crate') burst(z.x, z.y - h / 2, ['#E8A15A', '#B86B32', '#FFD45E'], 12);
      else burst(z.x, z.y - h / 2, ['#8CC97A', '#5FA34E', '#3D2E6B', '#C4F0A8'], byGun ? 8 : 14);
      if (z.type === 'crate') sfx.thud();
      else sfx.splat();
      run.shake = Math.max(run.shake, 0.08 + zt.mass * 0.04);
    };

    // ── อัปเดตตอนขับ ──
    const updateDrive = (dt) => {
      const { car: c, tr, s } = run;
      run.time += dt;
      run.shake = Math.max(0, run.shake - dt);

      if (run.end) {
        run.endT -= dt;
        if (run.endT <= 0) {
          finishRun();
          return;
        }
      }
      const alive = !c.crashed && run.end !== 'win';
      const gas = alive && holding('gas') && c.fuel > 0;
      const brake = alive && holding('brake');
      const nitroOn = alive && holding('nitro') && c.nitro > 0;
      const tilt = alive ? (holding('tiltR') ? 1 : 0) - (holding('tiltL') ? 1 : 0) : 0;
      if (gas) {
        c.fuel = Math.max(0, c.fuel - dt);
        run.started = true;
      }
      if (nitroOn) {
        c.nitro = Math.max(0, c.nitro - dt);
        run.nitroSfx -= dt;
        if (run.nitroSfx <= 0) { sfx.nitro(); run.nitroSfx = 0.3; }
        const p = carPoint(c, -58, -s.wheelR - 28);
        for (let i = 0; i < 2; i++) run.parts.push({ x: p.x, y: p.y + rand(-3, 3), vx: -Math.cos(c.angle) * 300 + rand(-40, 40), vy: -Math.sin(c.angle) * 300 + rand(-40, 40), life: rand(0.15, 0.3), c: pick(['#7FD8FF', '#FFFFFF', '#FFD45E']), s: pick([4, 6]) });
      } else run.nitroSfx = 0;

      if (c.onGround) {
        const dir = c.vx >= 0 ? 1 : -1;
        const th = Math.atan(tr.slope(c.x, dir));
        let ax = gas ? s.accel : 0;
        let grav = G * Math.sin(th);
        if (grav < 0) grav *= s.hill;
        ax += grav;
        if (nitroOn) ax += NITRO_ACC;
        if (brake) ax += c.vx > 5 ? -520 : c.vx > -70 ? -160 : 0;
        ax -= c.vx * 0.22;
        if (c.crashed) ax -= c.vx * 3;
        c.vx += ax * dt;
        const top = s.top + (nitroOn ? 160 : 0);
        if (c.vx > top) c.vx -= (c.vx - top) * Math.min(1, dt * 3);

        let nx = c.x + c.vx * dt;
        let gy = tr.ground(nx);
        if (gy < c.y - 14) {
          // ข้างหน้าเป็นกำแพงสูงชัน (เช่น ด้านหลังทางลาด) → ชนแล้วหยุด
          nx = c.x;
          gy = c.y;
          if (Math.abs(c.vx) > 120) sfx.thud();
          c.vx = -c.vx * 0.2;
        }
        const vy = c.vx * Math.max(-1.5, Math.min(1.5, tr.slope(c.x, dir)));
        const by = c.y + vy * dt + 0.5 * G * dt * dt;
        if (by < gy - 1.2) {
          // พื้นหายไปจากใต้ล้อ → ลอย!
          c.onGround = false;
          c.vy = vy;
          c.angVel = 0;
          c.x = nx;
          c.y = by;
        } else {
          c.x = nx;
          c.y = gy;
          c.vy = c.vx * Math.max(-1.5, Math.min(1.5, tr.slope(nx, dir)));
          const want = Math.atan((tr.ground(c.x + 32) - tr.ground(c.x - 32)) / 64);
          c.angle += normAngle(want - c.angle) * Math.min(1, dt * 14);
        }
        // ถ้าล้อยังติดพื้นแล้วมีควัน
        if (gas && Math.random() < 0.4) {
          const p = carPoint(c, -50, -s.wheelR - 10);
          run.parts.push({ x: p.x, y: p.y, vx: rand(-60, -20), vy: rand(-60, -20), life: rand(0.3, 0.6), c: 'rgba(255,255,255,0.7)', s: pick([5, 7]) });
        }
      } else {
        c.vy += G * dt;
        if (nitroOn) {
          c.vx += Math.cos(c.angle) * NITRO_ACC * dt;
          c.vy += Math.sin(c.angle) * NITRO_ACC * dt;
        }
        c.angVel += tilt * 9 * dt;
        c.angVel *= Math.max(0, 1 - 2.5 * dt);
        if (!tilt && c.vx > 60) c.angle += normAngle(Math.atan2(c.vy, c.vx) - c.angle) * dt * 0.7;
        c.angle += c.angVel * dt;
        c.x += c.vx * dt;
        c.y += c.vy * dt;
        const gy = tr.ground(c.x);
        if (c.y >= gy) {
          const th = Math.atan((tr.ground(c.x + 32) - tr.ground(c.x - 32)) / 64);
          const diff = normAngle(c.angle - th);
          c.y = gy;
          c.onGround = true;
          c.angVel = 0;
          if (Math.abs(diff) > 1.25 && !c.crashed) {
            // ลงผิดท่า รถพัง!
            c.crashed = true;
            c.vx *= 0.3;
            run.shake = 0.6;
            sfx.crash();
            burst(c.x, c.y - 30, ['#FF7A45', '#FFD45E', '#3D2E6B', '#C9C9D9'], 26, 1.3);
            endRun('crash');
          } else {
            const v = c.vx * Math.cos(th) + c.vy * Math.sin(th);
            c.vx = v * Math.cos(th) * (1 - Math.min(0.45, Math.abs(diff) * 0.45));
            if (c.vy > 380) {
              sfx.thud();
              run.shake = Math.max(run.shake, 0.15);
              burst(c.x, c.y, [run.st.top, run.st.soil], 8, 0.6);
            }
          }
        }
      }
      // กำแพงกันถอยหลังเลยจุดเริ่ม
      if (c.x < START_X - 100) {
        c.x = START_X - 100;
        c.vx = Math.max(0, c.vx);
        if (c.onGround) c.y = tr.ground(c.x);
      }
      c.wheelRot += (c.vx * dt) / s.wheelR;
      run.maxX = Math.max(run.maxX, c.x);

      // ปืน
      if (s.ammo > 0 && c.ammo > 0 && alive) {
        c.gunCd -= dt;
        if (c.gunCd <= 0) {
          const target = run.zombies.find((z) => z.state === 'walk' && z.x > c.x + 70 && z.x < c.x + 460);
          if (target) {
            c.gunCd = s.gunRate;
            c.ammo -= 1;
            const m = carPoint(c, -14 + 20, -s.wheelR - 46);
            const zt = ZTYPES[target.type];
            run.tracers.push({ x1: m.x, y1: m.y, x2: target.x, y2: target.y - 7 * zt.s, life: 0.08 });
            sfx.shoot();
            target.hp -= 1.5;
            if (target.hp <= 0) killZombie(target, 200, true);
            else {
              target.x += 10;
              burst(target.x, target.y - 7 * zt.s, ['#8CC97A', '#3D2E6B'], 4, 0.5);
            }
          }
        }
      }

      // ซอมบี้
      const box = carBox(c);
      for (const z of run.zombies) {
        const zt = ZTYPES[z.type];
        const zh = (z.type === 'crate' ? 8 : 14) * zt.s;
        const zw = (z.type === 'crate' ? 8 : 6) * zt.s;
        if (z.state === 'walk') {
          z.cool -= dt;
          if (z.x - c.x < 700) z.x -= zt.speed * dt;
          z.anim += dt * (0.8 + zt.speed / 40);
          z.y = tr.ground(z.x);
          if (z.type !== 'crate' && Math.abs(z.x - c.x) < 500 && Math.random() < dt * 0.05) sfx.groan();
          if (z.cool <= 0 && box.x1 > z.x - zw / 2 && box.x0 < z.x + zw / 2 && box.y1 > z.y - zh && box.y0 < z.y) {
            const speed = Math.hypot(c.vx, c.vy);
            const dmg = Math.max(0.35, speed / 150) * (1 + 0.5 * s.ram);
            if (dmg >= z.hp) {
              killZombie(z, c.vx);
              c.vx *= 1 - Math.min(0.5, zt.mass * 0.08 * (1 - 0.17 * s.ram));
            } else {
              z.hp -= dmg;
              z.cool = 0.35;
              z.x += 16;
              c.vx = -Math.min(90, Math.max(30, c.vx * 0.3));
              run.shake = 0.2;
              sfx.thud();
              burst(z.x, z.y - zh / 2, z.type === 'crate' ? ['#E8A15A', '#B86B32'] : ['#8CC97A', '#3D2E6B'], 6, 0.6);
            }
          }
        } else if (z.state === 'fly') {
          z.fvy += G * dt;
          z.x += z.fvx * dt;
          z.y += z.fvy * dt;
          z.rot += z.spin * dt;
          const gy = tr.ground(z.x);
          if (z.y > gy && z.fvy > 0) {
            z.y = gy;
            z.bounces += 1;
            z.fvy *= -0.35;
            z.fvx *= 0.5;
            z.spin *= 0.5;
            if (z.bounces >= 3) {
              z.state = 'down';
              z.rot = Math.PI / 2;
            }
          }
        } else {
          z.life -= dt;
          z.y = tr.ground(z.x);
        }
      }
      run.zombies = run.zombies.filter((z) => z.x > run.cam.x - 300 && z.life > 0);

      for (const p of run.parts) {
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        if (p.g) p.vy += G * 0.8 * dt;
        p.life -= dt;
      }
      run.parts = run.parts.filter((p) => p.life > 0);
      for (const p of run.pops) { p.y -= 50 * dt; p.life -= dt; }
      run.pops = run.pops.filter((p) => p.life > 0);
      for (const t of run.tracers) t.life -= dt;
      run.tracers = run.tracers.filter((t) => t.life > 0);

      // จบรอบ?
      if (!run.end) {
        if (c.x >= tr.goalX) {
          endRun('win');
          for (let i = 0; i < 40; i++) run.parts.push({ x: c.x + rand(-100, 200), y: c.y - rand(80, 240), vx: rand(-100, 100), vy: rand(-200, 50), life: rand(1, 2), c: pick(['#FFD45E', '#FF8FB1', '#7FD8FF', '#6BD66B']), s: 6, g: true });
        } else if (run.started && c.onGround && Math.abs(c.vx) < 10) {
          c.stillT += dt;
          if (c.fuel <= 0 && c.stillT > 0.8) endRun('fuel');
          else if (c.stillT > 5) endRun('stuck');
        } else c.stillT = 0;
        // น้ำมันหมดแล้วไหลไปมาอยู่ในหลุมนานเกิน
        if (c.fuel <= 0 && Math.abs(c.vx) < 80) {
          run.noFuelT = (run.noFuelT || 0) + dt;
          if (run.noFuelT > 4 && !run.end) endRun('fuel');
        }
      }

      // กล้อง
      const camX = c.x - W * 0.3 + Math.max(0, c.vx) * 0.25;
      const camY = c.y - H * 0.6;
      run.cam.x += (camX - run.cam.x) * Math.min(1, dt * 5);
      run.cam.y += (camY - run.cam.y) * Math.min(1, dt * 4);

      engineSet(Math.min(1, Math.abs(c.vx) / (s.top + 160)), gas ? 1 : nitroOn ? 1 : 0.1);
    };

    // ── วาดรถ ──
    const drawCar = (cx, cy, angle, up, paint, { wheelRot = 0, scale = 1, nitro = false, crashed = false } = {}) => {
      const r = 12 + up.wheels * 1.5;
      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(angle);
      ctx.scale(scale, scale);
      const box = (x, y, w, h, fill) => {
        ctx.fillStyle = INK;
        ctx.fillRect(x - 2, y - 2, w + 4, h + 4);
        ctx.fillStyle = fill;
        ctx.fillRect(x, y, w, h);
      };
      const by = -r - 6; // ขอบล่างตัวรถ

      // ไนตรัส (ถังท้ายรถ)
      if (up.nitro) {
        for (let i = 0; i < Math.min(2, up.nitro); i++) box(-50, by - 30 - i * 9, 22, 6, '#7FD8FF');
        if (nitro) {
          const fl = 18 + Math.random() * 16;
          ctx.fillStyle = '#FFD45E';
          ctx.fillRect(-56 - fl, by - 28, fl, 8);
          ctx.fillStyle = '#FFFFFF';
          ctx.fillRect(-56 - fl * 0.5, by - 26, fl * 0.5, 4);
        }
      }
      // ตัวรถ
      box(-52, by - 20, 104, 20, paint);
      box(4, by - 44, 32, 24, paint);
      box(36, by - 30, 16, 10, paint);
      // กระบะท้าย
      ctx.fillStyle = INK;
      ctx.fillRect(-52, by - 26, 4, 6);
      ctx.fillRect(-4, by - 26, 4, 6);
      ctx.fillRect(-52, by - 26, 52, 3);
      // หน้าต่าง + คนขับไดโน
      ctx.fillStyle = crashed ? '#9C8CC9' : '#BFE9FF';
      ctx.fillRect(10, by - 39, 21, 14);
      ctx.fillStyle = '#6BD66B';
      ctx.fillRect(14, by - 35, 10, 10);
      ctx.fillRect(20, by - 37, 8, 6);
      ctx.fillStyle = INK;
      ctx.fillRect(24, by - 35, 2, 2);
      ctx.fillStyle = '#FFFFFF';
      ctx.fillRect(27, by - 38, 3, 6);
      // แถบข้างรถ
      ctx.fillStyle = 'rgba(255,255,255,0.45)';
      ctx.fillRect(-48, by - 14, 96, 3);
      // ไฟหน้า
      ctx.fillStyle = '#FFD45E';
      ctx.fillRect(48, by - 18, 5, 6);
      // ถังน้ำมันสำรอง
      for (let i = 0; i < up.fuel; i++) box(-46 + i * 11, by - 34, 8, 9, '#FF5D6C');
      // ท่อไอเสีย
      for (let i = 0; i < up.engine; i++) box(38 + (i % 2) * 6, by - 38 - Math.floor(i / 2) * 2, 3, 8, '#C9C9D9');
      // ปืน
      if (up.gun) {
        box(-14, by - 50, 16, 7, '#6E5DA3');
        box(2, by - 48, 14 + up.gun * 4, 3, '#C9C9D9');
        box(-12, by - 44, 4, 4, '#6E5DA3');
      }
      // กันชนหนาม
      if (up.ram) {
        box(52, by - 24, 6, 26, '#C9C9D9');
        ctx.fillStyle = '#C9C9D9';
        const n = up.ram + 1;
        for (let i = 0; i < n; i++) {
          const sy = by - 22 + (i * 24) / n;
          const len = 6 + up.ram * 2;
          ctx.fillStyle = INK;
          ctx.beginPath();
          ctx.moveTo(57, sy - 1);
          ctx.lineTo(58 + len + 2, sy + 2.5);
          ctx.lineTo(57, sy + 6);
          ctx.fill();
          ctx.fillStyle = '#E8E8F0';
          ctx.beginPath();
          ctx.moveTo(58, sy + 0.5);
          ctx.lineTo(58 + len, sy + 2.5);
          ctx.lineTo(58, sy + 4.5);
          ctx.fill();
        }
      } else box(50, by - 8, 6, 8, '#C9C9D9');
      // ล้อ
      for (const wx of [-32, 32]) {
        ctx.save();
        ctx.translate(wx, -r);
        ctx.fillStyle = INK;
        ctx.beginPath();
        ctx.arc(0, 0, r + 1, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#3D2E6B';
        ctx.beginPath();
        ctx.arc(0, 0, r - 1, 0, Math.PI * 2);
        ctx.fill();
        ctx.rotate(wheelRot);
        ctx.fillStyle = '#C9C9D9';
        ctx.fillRect(-r * 0.45, -r * 0.45, r * 0.9, r * 0.9);
        ctx.fillStyle = INK;
        ctx.fillRect(-2, -r * 0.45, 4, r * 0.9);
        ctx.restore();
      }
      if (crashed) {
        ctx.fillStyle = 'rgba(42,27,77,0.6)';
        for (let i = 0; i < 3; i++) ctx.fillRect(-30 + i * 25 + Math.sin(clock * 9 + i) * 4, by - 60 - ((clock * 40 + i * 20) % 50), 8, 8);
      }
      ctx.restore();
    };

    // ── วาดฉาก ──
    const drawWorld = () => {
      const { st, tr, car: c, cam } = run;
      const sky = ctx.createLinearGradient(0, 0, 0, H);
      sky.addColorStop(0, st.sky[0]);
      sky.addColorStop(1, st.sky[1]);
      ctx.fillStyle = sky;
      ctx.fillRect(-10, -10, W + 20, H + 20);
      if (st.night) {
        ctx.fillStyle = '#FFFFFF';
        for (let i = 0; i < 40; i++) {
          const sx = (hash(i) * 900 - cam.x * 0.02) % 820;
          ctx.fillRect((sx + 820) % 820, hash(i + 50) * 230, 2, 2);
        }
        ctx.fillStyle = '#FFF7DA';
        ctx.beginPath();
        ctx.arc(620, 90, 34, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = st.sky[0];
        ctx.beginPath();
        ctx.arc(604, 80, 30, 0, Math.PI * 2);
        ctx.fill();
      } else {
        drawSprite(ctx, sun, st.prop === 'pine' ?{ Y: '#FFFFFF', O: '#FFF7DA', P: '#E8F8FF' } : SUN_PAL, 560, 70, 5);
      }
      const bg = bgCache[STAGES.indexOf(st)];
      const yShift = Math.max(-80, Math.min(80, -(cam.y - (tr.ground(START_X) - H * 0.62)) * 0.08));
      drawHills(ctx, bg.far, st.night ? 30 : 20, cam.x * 0.15, H * 0.72 + yShift, st.far, W);
      if (st.night) {
        // หน้าต่างตึก
        ctx.fillStyle = '#FFD45E';
        for (let i = 0; i < 30; i++) {
          const wx = ((hash(i + 9) * 1200 - cam.x * 0.15) % 1200 + 1200) % 1200 - 100;
          const wy = H * 0.72 + yShift - 20 - hash(i + 3) * 90;
          if (hash(i + Math.floor(clock * 0.5)) > 0.2) ctx.fillRect(wx, wy, 6, 8);
        }
      }
      drawHills(ctx, bg.near, 16, cam.x * 0.4, H * 0.82 + yShift * 1.6, st.near, W);

      ctx.save();
      const sh = run.shake > 0 ? run.shake * 22 : 0;
      ctx.translate(-Math.round(cam.x) + rand(-sh, sh), -Math.round(cam.y) + rand(-sh, sh));
      const x0 = cam.x - 40;
      const x1 = cam.x + W + 40;

      // ของประดับข้างทาง
      const GAP = 260;
      for (let k = Math.floor(x0 / GAP); k * GAP < x1 + 100; k++) {
        if (hash(k + st.seed) < 0.45) continue;
        const px = k * GAP + hash(k * 3) * 120;
        const py = tr.ground(px) + 4;
        drawProp(st.prop, px, py, k);
      }

      // เส้นชัย
      if (tr.goalX > x0 - 60 && tr.goalX < x1 + 60) {
        const gy = tr.ground(tr.goalX);
        for (let i = 0; i < 10; i++) {
          for (let j = 0; j < 2; j++) {
            ctx.fillStyle = (i + j) % 2 ? INK : '#FFFFFF';
            ctx.fillRect(tr.goalX - 8 + j * 8, gy - 120 + i * 12, 8, 12);
          }
        }
        ctx.fillStyle = '#FF5D6C';
        ctx.fillRect(tr.goalX - 4, gy - 150, 50, 28);
        text(ctx, 'GOAL', tr.goalX + 21, gy - 136, { size: 10, align: 'center', color: '#FFFFFF' });
      }

      // ซอมบี้ที่ล้มแล้ว (อยู่หลังรถ)
      for (const z of run.zombies) if (z.state === 'down') drawZombie(z);

      // ถนน
      const COL = 8;
      for (let x = Math.floor(x0 / COL) * COL; x < x1; x += COL) {
        const gy = Math.round(tr.ground(x + COL / 2));
        ctx.fillStyle = st.soil;
        ctx.fillRect(x, gy, COL, cam.y + H - gy + 40);
        ctx.fillStyle = st.soil2;
        if (hash(Math.floor(x / COL)) > 0.7) ctx.fillRect(x, gy + 24 + hash(x) * 60, COL, COL);
        ctx.fillStyle = st.top;
        ctx.fillRect(x, gy, COL, 8);
        ctx.fillStyle = INK;
        ctx.fillRect(x, gy - 2, COL, 3);
      }

      for (const z of run.zombies) if (z.state === 'walk') drawZombie(z);
      drawCar(c.x, c.y, c.angle, save.up, PAINTS[save.paint], {
        wheelRot: c.wheelRot, nitro: holding('nitro') && c.nitro > 0 && !c.crashed, crashed: c.crashed,
      });
      for (const z of run.zombies) if (z.state === 'fly') drawZombie(z);

      for (const t of run.tracers) {
        ctx.strokeStyle = '#FFD45E';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(t.x1, t.y1);
        ctx.lineTo(t.x2, t.y2);
        ctx.stroke();
      }
      for (const p of run.parts) {
        ctx.fillStyle = p.c;
        ctx.fillRect(p.x, p.y, p.s, p.s);
      }
      for (const p of run.pops) text(ctx, p.txt, p.x, p.y, { size: 12, align: 'center', color: p.c, shadow: INK });
      ctx.restore();
    };

    const drawZombie = (z) => {
      const zt = ZTYPES[z.type];
      const s = zt.s;
      if (z.type === 'crate') {
        if (z.state === 'walk') drawSprite(ctx, CRATE, CRATE_PAL, z.x - 16, z.y - 32, s);
        else {
          ctx.save();
          ctx.translate(z.x, z.y - 16);
          ctx.rotate(z.rot);
          drawSprite(ctx, CRATE, CRATE_PAL, -16, -16, s);
          ctx.restore();
        }
        return;
      }
      const rows = Math.floor(z.anim * 3) % 2 ? ZOMBIE.walk2 : ZOMBIE.walk1;
      const w = 10 * s;
      const h = 14 * s;
      if (z.state === 'walk') {
        drawSprite(ctx, rows, zt.pal, z.x - w / 2, z.y - h + 2, s);
        if (zt.hp > 1 && z.hp < zt.hp) {
          ctx.fillStyle = INK;
          ctx.fillRect(z.x - 14, z.y - h - 8, 28, 6);
          ctx.fillStyle = '#FF5D6C';
          ctx.fillRect(z.x - 13, z.y - h - 7, 26 * Math.max(0, z.hp / zt.hp), 4);
        }
      } else {
        ctx.save();
        ctx.translate(z.x, z.y - (z.state === 'down' ? w / 3 : h / 2));
        ctx.rotate(z.rot);
        if (z.state === 'down') ctx.globalAlpha = Math.min(1, z.life);
        drawSprite(ctx, ZOMBIE.walk1, zt.pal, -w / 2, -h / 2, s);
        ctx.restore();
      }
    };

    const drawProp = (type, x, y, k) => {
      if (type === 'tree') {
        ctx.fillStyle = '#7A4A2A';
        ctx.fillRect(x - 4, y - 40, 8, 40);
        ctx.fillStyle = INK;
        ctx.fillRect(x - 24, y - 78, 48, 42);
        ctx.fillStyle = hash(k) > 0.7 ? '#FF8FB1' : '#3FAE6A';
        ctx.fillRect(x - 22, y - 76, 44, 38);
        ctx.fillStyle = 'rgba(255,255,255,0.25)';
        ctx.fillRect(x - 18, y - 72, 14, 10);
      } else if (type === 'cactus') {
        drawSprite(ctx, CACTUS, CACTUS_PAL, x - 21, y - 54, 3);
      } else if (type === 'lamp') {
        ctx.fillStyle = INK;
        ctx.fillRect(x - 3, y - 110, 6, 110);
        ctx.fillRect(x - 3, y - 110, 26, 6);
        const on = hash(k + Math.floor(clock * 3)) > 0.15;
        ctx.fillStyle = on ? '#FFD45E' : '#6E5DA3';
        ctx.fillRect(x + 14, y - 104, 12, 6);
        if (on) {
          ctx.fillStyle = 'rgba(255,212,94,0.12)';
          ctx.beginPath();
          ctx.moveTo(x + 14, y - 98);
          ctx.lineTo(x + 26, y - 98);
          ctx.lineTo(x + 60, y);
          ctx.lineTo(x - 20, y);
          ctx.fill();
        }
      } else if (type === 'pine') {
        ctx.fillStyle = '#7A4A2A';
        ctx.fillRect(x - 4, y - 20, 8, 20);
        for (let i = 0; i < 3; i++) {
          const w = 44 - i * 12;
          ctx.fillStyle = INK;
          ctx.fillRect(x - w / 2 - 2, y - 36 - i * 20, w + 4, 22);
          ctx.fillStyle = '#3FAE6A';
          ctx.fillRect(x - w / 2, y - 34 - i * 20, w, 18);
          ctx.fillStyle = '#FFFFFF';
          ctx.fillRect(x - w / 2, y - 34 - i * 20, w, 5);
        }
      }
    };

    // ── ปุ่มบนจอ ──
    const button = (x, y, w, h, label, onClick, { fill = '#FFD45E', color = INK, size = 16, font = THAI_FONT, disabled = false, icon } = {}) => {
      panel(ctx, x, y, w, h - 8, disabled ? '#C9C0DD' : fill);
      if (icon) iconLabel(ctx, icon, label, x + w / 2, y + h / 2 - 3, { size, font, color: disabled ? '#7A6E99' : color });
      else text(ctx, label, x + w / 2, y + h / 2, { size, align: 'center', font, color: disabled ? '#7A6E99' : color });
      buttons.push({ x, y, w, h, onClick, disabled });
    };

    const bar = (x, y, w, h, v, color, label) => {
      ctx.fillStyle = INK;
      ctx.fillRect(x - 2, y - 2, w + 4, h + 4);
      ctx.fillStyle = '#5A4A80';
      ctx.fillRect(x, y, w, h);
      ctx.fillStyle = color;
      ctx.fillRect(x, y, w * Math.max(0, Math.min(1, v)), h);
      if (label) text(ctx, label, x - 8, y + h / 2, { size: 14, align: 'right', font: THAI_FONT, color: '#FFFFFF', shadow: INK });
    };

    const drawDriveHud = () => {
      const { car: c, st, s, tr } = run;
      // ความคืบหน้า
      const prog = (c.x - START_X) / (tr.goalX - START_X);
      const best = (save.best[stageSel] * PX_PER_M) / (tr.goalX - START_X);
      bar(200, 14, 400, 10, prog, '#6BD66B');
      if (best > 0) {
        ctx.fillStyle = '#FFD45E';
        ctx.fillRect(200 + 400 * Math.min(1, best) - 2, 8, 4, 22);
      }
      text(ctx, `${Math.max(0, Math.floor((c.x - START_X) / PX_PER_M))}m / ${st.goal}m`, 400, 42, { size: 11, align: 'center', color: '#FFFFFF', shadow: INK });
      text(ctx, `$${run.money}`, 16, 22, { size: 14, color: '#FFD45E', shadow: INK });
      text(ctx, `KO ${run.kills}`, 16, 46, { size: 10, color: '#FFFFFF', shadow: INK });

      // มาตรวัด
      bar(64, H - 118, 110, 12, c.fuel / s.fuel, c.fuel / s.fuel < 0.25 && Math.floor(clock * 6) % 2 ? '#FF5D6C' : '#FF7A45', 'น้ำมัน');
      if (s.nitro) bar(64, H - 96, 110, 12, c.nitro / s.nitro, '#7FD8FF', 'ไนตรัส');
      if (s.ammo) text(ctx, `กระสุน ${c.ammo}`, 18, H - 70, { size: 14, font: THAI_FONT, color: '#FFFFFF', shadow: INK });
      text(ctx, `${Math.max(0, Math.round(c.vx / 5))} km/h`, W - 16, 22, { size: 12, align: 'right', color: '#FFFFFF', shadow: INK });

      // ปุ่มกดค้าง (แตะ/คลิกได้)
      holdZones = [];
      const hz = (id, x, y, w, h, label, col, icon) => {
        const on = holding(id);
        ctx.globalAlpha = on ? 0.95 : 0.6;
        panel(ctx, x, y, w, h - 8, on ? '#FFFFFF' : col);
        ctx.globalAlpha = 1;
        if (icon) iconLabel(ctx, icon, label, x + w / 2, y + h / 2 - 3, { size: 15 });
        else text(ctx, label, x + w / 2, y + h / 2, { size: 15, align: 'center', font: THAI_FONT });
        holdZones.push({ id, x, y, w, h });
      };
      hz('tiltL', 16, H - 58, 64, 46, '⟲ เงย', '#E4D8FF');
      hz('tiltR', 88, H - 58, 64, 46, 'ก้ม ⟳', '#E4D8FF');
      hz('brake', W - 236, H - 58, 72, 46, 'เบรก', '#FF8FB1');
      hz('gas', W - 156, H - 58, 140, 46, 'เร่ง', '#6BD66B', PX.PLAY);
      if (s.nitro) hz('nitro', W - 156, H - 114, 140, 46, 'ไนตรัส!', '#7FD8FF');

      button(W - 110, 34, 94, 34, 'ยอมแพ้', () => { if (!run.end) endRun('quit'); }, { size: 13, fill: '#E4D8FF' });

      if (run.time < 3 && !run.end) {
        panel(ctx, 220, 120, 360, 80);
        text(ctx, st.name, 400, 142, { size: 20, align: 'center', font: THAI_FONT, color: '#FF5D6C' });
        text(ctx, `ไปให้ถึง ${st.goal} เมตร!  กด ↑ เพื่อเร่ง`, 400, 174, { size: 15, align: 'center', font: THAI_FONT });
      }
      if (run.end) {
        const msg = { win: 'ถึงเส้นชัยแล้ว!', crash: 'รถคว่ำ!', fuel: 'น้ำมันหมด!', stuck: 'รถติด ไปต่อไม่ได้!', quit: 'กลับโรงรถ…' }[run.end];
        text(ctx, msg, W / 2, H / 2 - 60, { size: 34, align: 'center', font: THAI_FONT, color: run.end === 'win' ? '#FFD45E' : '#FFFFFF', shadow: INK });
      }
    };

    // ── โรงรถ ──
    const drawGarage = (dt) => {
      // ผนังอิฐ
      ctx.fillStyle = '#6E5DA3';
      ctx.fillRect(0, 0, W, H);
      ctx.fillStyle = '#5E4E93';
      for (let row = 0; row < 14; row++) {
        for (let col = 0; col < 18; col++) {
          const bx = col * 48 + (row % 2) * 24 - 24;
          ctx.fillRect(bx, 56 + row * 18, 44, 14);
        }
      }
      ctx.fillStyle = '#3D2E6B';
      ctx.fillRect(0, 278, W, H - 278);
      ctx.fillStyle = '#4A3B7A';
      for (let i = 0; i < 12; i++) ctx.fillRect(i * 80, 284, 40, 6);
      // ไฟเพดาน
      ctx.fillStyle = INK;
      ctx.fillRect(398, 56, 4, 30);
      ctx.fillStyle = '#FFD45E';
      ctx.fillRect(380, 86, 40, 8);
      ctx.fillStyle = 'rgba(255,247,218,0.10)';
      ctx.beginPath();
      ctx.moveTo(380, 94);
      ctx.lineTo(420, 94);
      ctx.lineTo(560, 282);
      ctx.lineTo(240, 282);
      ctx.fill();

      // รถตัวอย่าง
      const bob = Math.sin(clock * 3) * 1.5;
      ctx.fillStyle = 'rgba(0,0,0,0.25)';
      ctx.fillRect(300, 274, 200, 8);
      drawCar(400, 278 + bob, 0, save.up, PAINTS[save.paint], { scale: 1.7, wheelRot: clock * 0.3, nitro: save.up.nitro > 0 && Math.sin(clock * 2) > 0.6 });
      for (const p of garageParts) {
        p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 600 * dt; p.life -= dt;
        ctx.fillStyle = p.c;
        ctx.fillRect(p.x, p.y, p.s, p.s);
      }
      garageParts = garageParts.filter((p) => p.life > 0);

      // แถบบน
      ctx.fillStyle = INK;
      ctx.fillRect(0, 0, W, 56);
      text(ctx, `$${save.money}`, 18, 28, { size: 18, color: '#FFD45E' });
      const st = STAGES[stageSel];
      const locked = stageSel > save.unlocked;
      button(196, 8, 40, 40, '', () => { stageSel = (stageSel + STAGES.length - 1) % STAGES.length; sfx.click(); }, { size: 16, fill: '#E4D8FF', icon: PX.PLAY_L });
      text(ctx, `ด่าน ${stageSel + 1}: ${st.name}`, 400, 20, { size: 17, align: 'center', font: THAI_FONT, color: locked ? '#9C8CC9' : '#FFFFFF' });
      const goalStr = `เป้าหมาย ${st.goal} m · ดีที่สุด ${save.best[stageSel]} m`;
      if (locked) iconLabel(ctx, PX.LOCK, 'ผ่านด่านก่อนหน้าก่อนนะ', 400, 40, { size: 13, color: '#9C8CC9' });
      else if (save.cleared.includes(stageSel)) iconLabel(ctx, PX.CHECK, goalStr, 400, 40, { size: 13, color: '#C9E9B8' });
      else text(ctx, goalStr, 400, 40, { size: 13, align: 'center', font: THAI_FONT, color: '#C9E9B8' });
      button(564, 8, 40, 40, '', () => { stageSel = (stageSel + 1) % STAGES.length; sfx.click(); }, { size: 16, fill: '#E4D8FF', icon: PX.PLAY });
      button(650, 6, 136, 44, 'ออกรถ!', startRun, { size: 18, fill: '#6BD66B', disabled: locked, icon: PX.PLAY });

      // สีรถ
      panel(ctx, 14, 70, 128, 116, '#FFFBF2');
      text(ctx, 'สีรถ (ฟรี!)', 78, 90, { size: 14, align: 'center', font: THAI_FONT });
      PAINTS.forEach((p, i) => {
        const x = 28 + (i % 3) * 36;
        const y = 106 + Math.floor(i / 3) * 36;
        ctx.fillStyle = INK;
        ctx.fillRect(x - 3, y - 3, 32, 32);
        ctx.fillStyle = p;
        ctx.fillRect(x, y, 26, 26);
        if (save.paint === i) {
          ctx.strokeStyle = '#FFD45E';
          ctx.lineWidth = 3;
          ctx.strokeRect(x - 5, y - 5, 36, 36);
        }
        buttons.push({ x: x - 3, y: y - 3, w: 32, h: 32, onClick: () => { save.paint = i; writeSave(save); sfx.click(); } });
      });

      // ความคืบหน้า
      panel(ctx, 640, 70, 146, 116, '#FFFBF2');
      text(ctx, 'ความคืบหน้า', 713, 90, { size: 14, align: 'center', font: THAI_FONT });
      STAGES.forEach((s2, i) => {
        const y = 112 + i * 18;
        const done = save.cleared.includes(i);
        text(ctx, `${i + 1}`, 654, y, { size: 9, color: i <= save.unlocked ? INK : '#9C8CC9' });
        ctx.fillStyle = INK;
        ctx.fillRect(668, y - 5, 104, 10);
        ctx.fillStyle = done ? '#6BD66B' : '#FF8FB1';
        ctx.fillRect(670, y - 3, 100 * Math.min(1, save.best[i] / s2.goal), 6);
      });
      text(ctx, `เล่นไป ${save.runs} รอบ`, 713, 182 - 4, { size: 11, align: 'center', font: THAI_FONT, color: '#7A6E99' });
      // ล้างเซฟ
      const armed = resetArm > 0;
      text(ctx, armed ? 'กดอีกครั้งเพื่อลบเซฟ!' : 'ล้างเซฟ', 713, 206, { size: 12, align: 'center', font: THAI_FONT, color: armed ? '#FF5D6C' : '#E4D8FF' });
      buttons.push({
        x: 650, y: 196, w: 126, h: 20,
        onClick: () => {
          if (resetArm > 0) { save = defaultSave(); writeSave(save); stageSel = 0; resetArm = 0; sfx.hit(); }
          else { resetArm = 2.5; sfx.click(); }
        },
      });
      resetArm = Math.max(0, resetArm - dt);

      // การ์ดอัปเกรด
      UPGRADES.forEach((u, i) => {
        const x = 13 + i * 130;
        const y = 312;
        const lv = save.up[u.key];
        panel(ctx, x, y, 124, 168, '#FFFBF2');
        const icon = ICONS[u.key];
        const isz = 4;
        drawSprite(ctx, icon, ICON_PAL, x + 62 - (icon[0].length * isz) / 2, y + 38 - (icon.length * isz) / 2, isz);
        text(ctx, u.name, x + 62, y + 76, { size: 15, align: 'center', font: THAI_FONT });
        text(ctx, u.desc, x + 62, y + 96, { size: 11, align: 'center', font: THAI_FONT, color: '#7A6E99' });
        for (let k = 0; k < MAX_LV; k++) {
          ctx.fillStyle = INK;
          ctx.fillRect(x + 24 + k * 20, y + 108, 16, 10);
          ctx.fillStyle = k < lv ? '#6BD66B' : '#D9CDEF';
          ctx.fillRect(x + 26 + k * 20, y + 110, 12, 6);
        }
        if (lv >= MAX_LV) {
          text(ctx, 'MAX', x + 62, y + 146, { size: 13, align: 'center', color: '#3FAE6A' });
        } else {
          const price = priceOf(u, lv);
          const can = save.money >= price;
          button(x + 12, y + 126, 100, 38, `$${price}`, () => buy(u), { size: 11, font: PIXEL_FONT, fill: can ? '#FFD45E' : '#E4D8FF', color: can ? INK : '#7A6E99' });
        }
      });
    };

    const drawResult = () => {
      ctx.fillStyle = 'rgba(42,27,77,0.7)';
      ctx.fillRect(0, 0, W, H);
      const r = result;
      panel(ctx, 190, 70, 420, 340);
      const titles = { win: 'ผ่านด่าน!', crash: 'รถคว่ำ!', fuel: 'น้ำมันหมด', stuck: 'รถติด', quit: 'จบรอบ' };
      text(ctx, r.win && r.last ? 'คุณคือราชาถนนซอมบี้!' : titles[r.reason], 400, 106, { size: 26, align: 'center', font: THAI_FONT, color: r.win ? '#3FAE6A' : '#FF5D6C' });
      const line = (label, val, y, color = INK) => {
        text(ctx, label, 230, y, { size: 16, font: THAI_FONT });
        text(ctx, val, 570, y, { size: 12, align: 'right', color });
      };
      line('ระยะทาง', `${r.dist} m${r.newBest ? ' NEW!' : ''}`, 154, r.newBest ? '#FF5D6C' : INK);
      line(`ชนซอมบี้ (${r.kills} ตัว)`, `$${r.zombieMoney}`, 190);
      line('ค่าระยะทาง', `$${r.distMoney}`, 226);
      if (r.bonus) line('โบนัสผ่านด่าน', `$${r.bonus}`, 262, '#3FAE6A');
      ctx.fillStyle = INK;
      ctx.fillRect(230, 286, 340, 3);
      line('รวม', `$${r.zombieMoney + r.distMoney + r.bonus}`, 308, '#E0892B');
      const tip = r.win
        ? r.last ? 'ผ่านครบทุกด่านแล้ว เก่งมาก!' : 'ด่านใหม่ปลดล็อกแล้ว!'
        : 'เอาเงินไปอัปเกรดรถ แล้วลองใหม่!';
      text(ctx, tip, 400, 342, { size: 15, align: 'center', font: THAI_FONT, color: '#7A6E99' });
      button(290, 362, 220, 44, 'ไปโรงรถ', toGarage, { size: 17, fill: '#6BD66B', icon: PX.WRENCH });
    };

    // ── ลูป ──
    let raf;
    let last = performance.now();
    const loop = (now) => {
      const dt = Math.min(0.033, (now - last) / 1000);
      last = now;
      clock += dt;
      buttons = [];
      if (mode === 'drive') {
        updateDrive(dt);
      }
      if (mode === 'drive') {
        drawWorld();
        drawDriveHud();
      } else if (mode === 'garage') {
        holdZones = [];
        drawGarage(dt);
      } else {
        holdZones = [];
        drawWorld();
        drawResult();
      }
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);

    // ── ควบคุม ──
    const KEYMAP = {
      ArrowUp: 'gas', KeyW: 'gas',
      ArrowDown: 'brake', KeyS: 'brake',
      ArrowLeft: 'tiltL', KeyA: 'tiltL',
      ArrowRight: 'tiltR', KeyD: 'tiltR',
      Space: 'nitro', ShiftLeft: 'nitro', ShiftRight: 'nitro',
    };
    const onKeyDown = (e) => {
      const k = KEYMAP[e.code];
      if (mode === 'drive') {
        if (k) { keys[k] = true; e.preventDefault(); }
        return;
      }
      if (mode === 'garage') {
        if (e.code === 'Enter' || e.code === 'Space') { e.preventDefault(); if (!e.repeat) startRun(); }
        else if (e.code === 'ArrowLeft') { e.preventDefault(); stageSel = (stageSel + STAGES.length - 1) % STAGES.length; sfx.click(); }
        else if (e.code === 'ArrowRight') { e.preventDefault(); stageSel = (stageSel + 1) % STAGES.length; sfx.click(); }
      } else if (mode === 'result' && (e.code === 'Enter' || e.code === 'Space')) {
        e.preventDefault();
        if (!e.repeat) toGarage();
      }
    };
    const onKeyUp = (e) => {
      const k = KEYMAP[e.code];
      if (k) keys[k] = false;
    };
    const hit = (list, p) => {
      for (let i = list.length - 1; i >= 0; i--) {
        const b = list[i];
        if (p.x >= b.x && p.x <= b.x + b.w && p.y >= b.y && p.y <= b.y + b.h) return b;
      }
      return null;
    };
    const onPointerDown = (e) => {
      e.preventDefault();
      const p = toGame(cvs, e, W, H);
      const z = hit(holdZones, p);
      if (z) {
        holds.set(e.pointerId, z.id);
        try { cvs.setPointerCapture(e.pointerId); } catch { /* ignore */ }
        return;
      }
      const b = hit(buttons, p);
      if (b && !b.disabled) b.onClick();
    };
    const onPointerMove = (e) => {
      const p = toGame(cvs, e, W, H);
      if (holds.has(e.pointerId)) {
        const z = hit(holdZones, p);
        if (z) holds.set(e.pointerId, z.id);
        return;
      }
      const b = hit(buttons, p) || hit(holdZones, p);
      cvs.style.cursor = b && !b.disabled ? 'pointer' : 'default';
    };
    const onPointerUp = (e) => holds.delete(e.pointerId);
    const onBlur = () => {
      holds.clear();
      Object.keys(keys).forEach((k) => (keys[k] = false));
    };

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    window.addEventListener('blur', onBlur);
    cvs.addEventListener('pointerdown', onPointerDown);
    cvs.addEventListener('pointermove', onPointerMove);
    cvs.addEventListener('pointerup', onPointerUp);
    cvs.addEventListener('pointercancel', onPointerUp);
    const onMenu = (e) => e.preventDefault();
    cvs.addEventListener('contextmenu', onMenu);
    return () => {
      cvs.removeEventListener('contextmenu', onMenu);
      cancelAnimationFrame(raf);
      engineStop();
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      window.removeEventListener('blur', onBlur);
      cvs.removeEventListener('pointerdown', onPointerDown);
      cvs.removeEventListener('pointermove', onPointerMove);
      cvs.removeEventListener('pointerup', onPointerUp);
      cvs.removeEventListener('pointercancel', onPointerUp);
    };
  }, []);

  return (
    <canvas
      ref={ref}
      style={{ aspectRatio: `${W} / ${H}`, width: `min(100%, calc((100svh - var(--game-chrome, 250px)) * ${W / H}))`, margin: '0 auto', touchAction: 'none' }}
      aria-label="เกม Road Smash: ขับรถชนซอมบี้ อัปเกรดรถ ไปให้ถึงเส้นชัย"
      role="img"
    />
  );
}
