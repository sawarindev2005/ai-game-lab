import { useEffect, useRef } from 'react';
import {
  DINO, DINO_PALETTES, CACTUS, CACTUS_PAL, ROCK, ROCK_PAL, BIRD, BIRD_PAL,
  EGG, EGG_PAL, CLOUD, sunRows, drawSprite, blinkPalette,
} from '../../lib/sprites.js';
import { sfx } from '../../lib/sound.js';
import {
  setupCanvas, text, panel, makeHills, drawHills, rand, overlap,
  loadBest, saveBest, pad5, THAI_FONT, gameTheme, skyGradient, drawStars,
} from '../shared.js';

// ── game settings (ลองเปลี่ยนตัวเลขดูได้!) ──
const W = 800;
const H = 300;
const GROUND = 258; // y of the ground line
const S = 3; // pixel size of sprites
const DX = 70; // dino x
const DW = DINO.walk1[0].length * S;
const DH = DINO.walk1.length * S;
const JUMP_POWER = 820;
const GRAVITY = 3000;
const GRAVITY_HOLD = 1700; // lighter gravity while the button is held = higher jump
const START_SPEED = 340;
const MAX_SPEED = 820;
const BEST_KEY = 'agl-dinojump-best';
const SUN = sunRows(10);

export default function DinoJump() {
  const ref = useRef(null);

  useEffect(() => {
    const cvs = ref.current;
    const ctx = setupCanvas(cvs, W, H);
    let best = loadBest(BEST_KEY);
    let g;
    const farHills = makeHills(60, 46, 22, 10, 2, 5, 0.5);
    const nearHills = makeHills(50, 24, 12, 6, 3, 7, 2);
    const clouds = [
      { x: 120, y: 50, s: 4 },
      { x: 460, y: 34, s: 3 },
      { x: 720, y: 70, s: 3 },
    ];

    const newGame = (mode) => {
      g = {
        mode, time: 0, score: 0, speed: START_SPEED,
        y: 0, vy: 0, holding: false, anim: 0, blink: 0,
        obs: [], eggs: [], pops: [],
        nextObs: 1.2, nextEgg: rand(3, 5), scroll: 0, overAt: 0, milestone: 100, newBest: false,
      };
    };
    newGame('ready');

    const press = () => {
      if (g.mode === 'ready') {
        g.mode = 'playing';
        sfx.start();
      } else if (g.mode === 'over') {
        if (performance.now() - g.overAt < 600) return;
        newGame('playing');
        sfx.start();
      }
      if (g.mode === 'playing' && g.y === 0) {
        g.vy = JUMP_POWER;
        g.y = 0.01;
        sfx.jump();
      }
      g.holding = true;
    };
    const release = () => { g.holding = false; };

    const spawnObstacle = () => {
      const r = Math.random();
      if (g.score > 150 && r < 0.3) {
        const high = Math.random() < 0.5;
        g.obs.push({ kind: 'bird', x: W + 20, bottom: high ? 64 : 16, w: BIRD[0][0].length * S, h: BIRD[0].length * S });
      } else if (r < 0.55) {
        const n = g.score > 300 && Math.random() < 0.45 ? 2 : 1;
        g.obs.push({ kind: 'cactus', n, x: W + 20, bottom: 0, w: CACTUS[0].length * S * n, h: CACTUS.length * S });
      } else {
        g.obs.push({ kind: 'rock', x: W + 20, bottom: 0, w: ROCK[0].length * S, h: ROCK.length * S });
      }
      g.nextObs = Math.max(280 / g.speed, rand(0.75, 1.55));
    };

    const dinoBox = () => ({ x: DX + 14, y: GROUND - g.y - DH + 6, w: DW - 26, h: DH - 10 });
    const objBox = (o) => ({ x: o.x + 5, y: GROUND - o.bottom - o.h + 5, w: o.w - 10, h: o.h - 8 });

    const update = (dt) => {
      g.anim += dt;
      g.blink -= dt;
      if (g.blink < -3) g.blink = 0.15;
      if (g.mode !== 'playing') return;

      g.time += dt;
      g.speed = Math.min(MAX_SPEED, START_SPEED + g.time * 12);
      g.scroll += g.speed * dt;
      g.score += g.speed * dt * 0.05;
      if (g.score >= g.milestone) {
        g.milestone += 100;
        sfx.point();
      }

      // dino physics
      if (g.y > 0) {
        const grav = g.holding && g.vy > 0 ? GRAVITY_HOLD : GRAVITY;
        g.y += g.vy * dt;
        g.vy -= grav * dt;
        if (g.y <= 0) { g.y = 0; g.vy = 0; }
      }

      // spawn
      g.nextObs -= dt;
      if (g.nextObs <= 0) spawnObstacle();
      g.nextEgg -= dt;
      if (g.nextEgg <= 0) {
        g.eggs.push({ x: W + 20, bottom: rand(70, 130), w: EGG[0].length * S, h: EGG.length * S });
        g.nextEgg = rand(3.5, 7);
      }

      // move things
      for (const o of g.obs) o.x -= g.speed * dt * (o.kind === 'bird' ? 1.15 : 1);
      for (const e of g.eggs) e.x -= g.speed * dt;
      g.obs = g.obs.filter((o) => o.x + o.w > -20);
      g.eggs = g.eggs.filter((e) => e.x + e.w > -20 && !e.taken);
      for (const p of g.pops) { p.y -= 40 * dt; p.life -= dt; }
      g.pops = g.pops.filter((p) => p.life > 0);

      // collisions
      const d = dinoBox();
      for (const e of g.eggs) {
        if (overlap(d, objBox(e))) {
          e.taken = true;
          g.score += 50;
          g.pops.push({ x: e.x, y: GROUND - e.bottom - 20, life: 0.8, txt: '+50' });
          sfx.coin();
        }
      }
      for (const o of g.obs) {
        if (overlap(d, objBox(o))) {
          g.mode = 'over';
          g.overAt = performance.now();
          if (g.score > best) {
            best = Math.floor(g.score);
            saveBest(BEST_KEY, best);
            g.newBest = true;
          }
          sfx.hit();
          setTimeout(() => sfx.over(), 250);
          break;
        }
      }
    };

    const draw = () => {
      const th = gameTheme(); // dark or light colours

      // sky
      ctx.fillStyle = skyGradient(ctx, th.sky, GROUND);
      ctx.fillRect(0, 0, W, H);
      drawStars(ctx, th.stars, W, 150, g.anim);
      drawSprite(ctx, SUN, th.sun, 600, 26, 3);

      for (const c of clouds) {
        const cx = ((c.x - g.scroll * 0.08 * (c.s / 4)) % (W + 120) + W + 120) % (W + 120) - 80;
        drawSprite(ctx, CLOUD, th.cloud, cx, c.y, c.s);
      }
      drawHills(ctx, farHills, 16, g.scroll * 0.15, GROUND, th.far, W);
      drawHills(ctx, nearHills, 12, g.scroll * 0.35, GROUND, th.near, W);

      // ground
      ctx.fillStyle = th.sand;
      ctx.fillRect(0, GROUND, W, H - GROUND);
      ctx.fillStyle = th.sandLine;
      ctx.fillRect(0, GROUND, W, 3);
      ctx.fillStyle = th.pebble;
      for (let i = 0; i < 24; i++) {
        const px = ((i * 71 - g.scroll) % W + W) % W;
        ctx.fillRect(px, GROUND + 10 + ((i * 13) % 28), (i % 3) * 3 + 6, 3);
      }

      // eggs + obstacles
      for (const e of g.eggs) {
        const bob = Math.sin(g.anim * 6 + e.x * 0.05) * 3;
        drawSprite(ctx, EGG, EGG_PAL, e.x, GROUND - e.bottom - e.h + bob, S);
      }
      for (const o of g.obs) {
        const top = GROUND - o.bottom - o.h;
        if (o.kind === 'cactus') {
          for (let k = 0; k < o.n; k++) drawSprite(ctx, CACTUS, CACTUS_PAL, o.x + k * CACTUS[0].length * S, top, S);
        } else if (o.kind === 'rock') {
          drawSprite(ctx, ROCK, ROCK_PAL, o.x, top, S);
        } else {
          drawSprite(ctx, BIRD[Math.floor(g.anim * 6) % 2], BIRD_PAL, o.x, top, S, true);
        }
      }

      // dino
      const dinoPal = { ...DINO_PALETTES[th.dino], D: th.ink, K: th.ink };
      const pal = g.blink > 0 && g.mode !== 'over' ? blinkPalette(dinoPal) : dinoPal;
      let rows = Math.floor(g.anim * 10) % 2 ? DINO.walk2 : DINO.walk1;
      if (g.mode === 'ready') rows = DINO.walk1;
      if (g.y > 0) rows = DINO.jump;
      if (g.mode === 'over') rows = DINO.hurt;
      ctx.fillStyle = th.shadow;
      const shadowW = Math.max(20, DW - 20 - g.y * 0.15);
      ctx.fillRect(DX + (DW - shadowW) / 2, GROUND + 4, shadowW, 5);
      drawSprite(ctx, rows, pal, DX, GROUND - g.y - DH, S);

      for (const p of g.pops) text(ctx, p.txt, p.x, p.y, { size: 12, color: '#E0892B', shadow: '#fff' });

      // HUD
      text(ctx, `HI ${pad5(Math.max(best, g.score))}  ${pad5(g.score)}`, W - 16, 24, { size: 14, align: 'right', color: th.hud });

      if (g.mode === 'ready') {
        panel(ctx, 220, 70, 360, 110, th.panel, th.panelLine);
        text(ctx, 'DINO JUMP', W / 2, 104, { size: 20, align: 'center', color: '#3FAE6A', shadow: th.panelInk });
        text(ctx, 'กด SPACE หรือแตะจอเพื่อเริ่ม', W / 2, 148, { size: 18, align: 'center', font: THAI_FONT, color: th.panelInk });
      } else if (g.mode === 'over') {
        panel(ctx, 210, 62, 380, 132, th.panel, th.panelLine);
        text(ctx, 'GAME OVER', W / 2, 94, { size: 20, align: 'center', color: '#FF5D6C', shadow: th.panelInk });
        text(ctx, g.newBest ? `NEW BEST! ${pad5(g.score)}` : `SCORE ${pad5(g.score)}`, W / 2, 128, { size: 12, align: 'center', color: th.panelInk });
        text(ctx, 'แตะจอ / SPACE เพื่อเล่นอีกครั้ง', W / 2, 162, { size: 17, align: 'center', font: THAI_FONT, color: th.panelInk });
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

    const JUMP_KEYS = ['Space', 'ArrowUp', 'KeyW'];
    const onKeyDown = (e) => {
      if (!JUMP_KEYS.includes(e.code)) return;
      e.preventDefault();
      if (!e.repeat) press();
    };
    const onKeyUp = (e) => { if (JUMP_KEYS.includes(e.code)) release(); };
    const onPointerDown = (e) => { e.preventDefault(); press(); };

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    cvs.addEventListener('pointerdown', onPointerDown);
    window.addEventListener('pointerup', release);
    window.addEventListener('pointercancel', release);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      cvs.removeEventListener('pointerdown', onPointerDown);
      window.removeEventListener('pointerup', release);
      window.removeEventListener('pointercancel', release);
    };
  }, []);

  return <canvas ref={ref} style={{ aspectRatio: `${W} / ${H}`, width: `min(100%, calc((100svh - var(--game-chrome, 250px)) * ${W / H}))`, margin: "0 auto" }} aria-label="เกม Dino Jump: กด Space หรือแตะจอเพื่อกระโดด" role="img" />;
}
