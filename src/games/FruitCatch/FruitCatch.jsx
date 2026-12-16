import { useEffect, useRef } from 'react';
import {
  DINO, DINO_PALETTES, APPLE, BANANA, GRAPE, FRUIT_PAL, METEOR, METEOR_PAL,
  STAR, STAR_PAL, HEART, HEART_PAL, HEART_EMPTY_PAL, BASKET, BASKET_PAL,
  CLOUD, drawSprite, blinkPalette,
} from '../../lib/sprites.js';
import { sfx } from '../../lib/sound.js';
import {
  setupCanvas, text, panel, makeHills, drawHills, rand, pick, overlap, toGame,
  loadBest, saveBest, pad5, THAI_FONT, gameTheme, skyGradient, drawStars,
} from '../shared.js';

// ── game settings (ลองเปลี่ยนตัวเลขดูได้!) ──
const W = 800;
const H = 500;
const GROUND = 446;
const S = 3;
const DW = DINO.walk1[0].length * S;
const DH = DINO.walk1.length * S;
const BW = BASKET[0].length * S;
const BH = BASKET.length * S;
const MOVE_SPEED = 470;
const MAX_HEARTS = 3;
const BEST_KEY = 'agl-fruitcatch-best';
const FRUITS = [APPLE, BANANA, GRAPE];

export default function FruitCatch() {
  const ref = useRef(null);

  useEffect(() => {
    const cvs = ref.current;
    const ctx = setupCanvas(cvs, W, H);
    let best = loadBest(BEST_KEY);
    const keys = { left: false, right: false };
    let pointerX = null;
    let g;
    const hills = makeHills(50, 40, 20, 10, 2, 5, 1.2);

    const newGame = (mode) => {
      g = {
        mode, time: 0, score: 0, hearts: MAX_HEARTS, combo: 0,
        x: W / 2 - DW / 2, facingLeft: false, moving: false, anim: 0, blink: 0,
        items: [], parts: [], pops: [], nextItem: 0.8, hurt: 0, shake: 0, overAt: 0, newBest: false,
      };
    };
    newGame('ready');

    const start = () => {
      if (g.mode === 'ready') {
        g.mode = 'playing';
        sfx.start();
      } else if (g.mode === 'over' && performance.now() - g.overAt > 700) {
        newGame('playing');
        sfx.start();
      }
    };

    const burst = (x, y, colors, n = 10) => {
      for (let i = 0; i < n; i++) {
        g.parts.push({ x, y, vx: rand(-160, 160), vy: rand(-260, -60), life: rand(0.4, 0.8), c: pick(colors), s: pick([3, 4, 6]) });
      }
    };

    const spawn = () => {
      const t = g.time;
      const r = Math.random();
      const meteorChance = Math.min(0.34, 0.14 + t * 0.004);
      let kind = 'fruit';
      if (r < 0.05) kind = 'star';
      else if (r < 0.05 + meteorChance) kind = 'meteor';
      const rows = kind === 'fruit' ? pick(FRUITS) : kind === 'meteor' ? METEOR : STAR;
      const s = 4;
      const w = rows[0].length * s;
      g.items.push({
        kind, rows, s, w, h: rows.length * s,
        pal: kind === 'fruit' ? FRUIT_PAL : kind === 'meteor' ? METEOR_PAL : STAR_PAL,
        x: rand(10, W - w - 10), y: -40,
        vy: Math.min(480, rand(150, 210) + t * 3.2),
        vx: kind === 'meteor' ? rand(-30, 30) : 0,
      });
      g.nextItem = Math.max(0.32, rand(0.7, 1.05) - t * 0.009);
    };

    const basketBox = () => ({ x: g.x + DW / 2 - BW / 2 + 3, y: GROUND - DH - BH + 4, w: BW - 6, h: 14 });

    const endGame = () => {
      g.mode = 'over';
      g.overAt = performance.now();
      if (g.score > best) {
        best = g.score;
        saveBest(BEST_KEY, best);
        g.newBest = true;
      }
      sfx.over();
    };

    const update = (dt) => {
      g.anim += dt;
      g.blink -= dt;
      if (g.blink < -3) g.blink = 0.15;
      for (const p of g.parts) { p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 700 * dt; p.life -= dt; }
      g.parts = g.parts.filter((p) => p.life > 0);
      for (const p of g.pops) { p.y -= 50 * dt; p.life -= dt; }
      g.pops = g.pops.filter((p) => p.life > 0);
      g.shake = Math.max(0, g.shake - dt);
      g.hurt = Math.max(0, g.hurt - dt);
      if (g.mode !== 'playing') return;

      g.time += dt;

      // move dino (keys or pointer/finger)
      let dir = (keys.right ? 1 : 0) - (keys.left ? 1 : 0);
      let step = dir * MOVE_SPEED * dt;
      if (!dir && pointerX !== null) {
        const target = pointerX - DW / 2;
        const diff = target - g.x;
        step = Math.sign(diff) * Math.min(Math.abs(diff), 950 * dt);
        if (Math.abs(diff) > 2) dir = Math.sign(diff);
      }
      g.x = Math.max(0, Math.min(W - DW, g.x + step));
      g.moving = dir !== 0;
      if (dir) g.facingLeft = dir < 0;

      // spawn + fall
      g.nextItem -= dt;
      if (g.nextItem <= 0) spawn();
      const b = basketBox();
      for (const it of g.items) {
        it.y += it.vy * dt;
        it.x += it.vx * dt;
        if (it.done) continue;
        const box = { x: it.x + 4, y: it.y + it.h * 0.4, w: it.w - 8, h: it.h * 0.6 };
        if (overlap(box, b)) {
          it.done = true;
          const cx = it.x + it.w / 2;
          if (it.kind === 'fruit') {
            g.combo += 1;
            const mult = Math.min(5, 1 + Math.floor(g.combo / 5));
            g.score += 10 * mult;
            g.pops.push({ x: cx, y: b.y - 10, txt: `+${10 * mult}`, life: 0.7, c: '#3FAE6A' });
            burst(cx, b.y, ['#FFD45E', '#FF8FB1', '#FFFFFF'], 6);
            if (g.combo % 5 === 0) sfx.point(); else sfx.catch();
          } else if (it.kind === 'star') {
            g.score += 50;
            g.hearts = Math.min(MAX_HEARTS, g.hearts + 1);
            g.pops.push({ x: cx, y: b.y - 10, txt: '+50', life: 0.9, c: '#E0892B' });
            burst(cx, b.y, ['#FFD45E', '#FFFFFF'], 14);
            sfx.coin();
          } else {
            g.hearts -= 1;
            g.combo = 0;
            g.hurt = 0.6;
            g.shake = 0.3;
            burst(cx, b.y, ['#FF7A45', '#FFD45E', '#6E5DA3'], 16);
            sfx.hit();
            if (g.hearts <= 0) endGame();
          }
        } else if (it.y + it.h >= GROUND) {
          it.done = true;
          const cx = it.x + it.w / 2;
          if (it.kind === 'fruit') {
            if (g.combo >= 5) g.pops.push({ x: cx, y: GROUND - 24, txt: 'MISS', life: 0.6, c: '#9C8CC9' });
            g.combo = 0;
            burst(cx, GROUND, ['#FF5D6C', '#FFD45E', '#9B6BFF'], 5);
            sfx.miss();
          } else if (it.kind === 'meteor') {
            burst(cx, GROUND, ['#FF7A45', '#FFD45E', '#6E5DA3'], 10);
          }
        }
      }
      g.items = g.items.filter((it) => !it.done && it.y < H);
    };

    const draw = () => {
      ctx.save();
      if (g.shake > 0) ctx.translate(rand(-5, 5), rand(-5, 5));

      const th = gameTheme(); // dark or light colours
      ctx.fillStyle = skyGradient(ctx, th.sky, GROUND);
      ctx.fillRect(-10, -10, W + 20, H + 20);
      drawStars(ctx, th.stars, W, 260, g.anim);
      drawSprite(ctx, CLOUD, th.cloud, 90, 90, 4);
      drawSprite(ctx, CLOUD, th.cloud, 560, 150, 3);
      drawHills(ctx, hills, 16, g.anim * 8, GROUND, th.near, W);

      // ground
      ctx.fillStyle = th.grass;
      ctx.fillRect(-10, GROUND, W + 20, 12);
      ctx.fillStyle = th.grassSh;
      ctx.fillRect(-10, GROUND + 12, W + 20, 6);
      ctx.fillStyle = th.dirt;
      ctx.fillRect(-10, GROUND + 18, W + 20, H - GROUND);
      ctx.fillStyle = th.grassLine;
      ctx.fillRect(-10, GROUND - 3, W + 20, 3);

      for (const it of g.items) {
        drawSprite(ctx, it.rows, it.kind === 'meteor' ? th.meteor : it.pal, it.x, it.y, it.s);
        if (it.kind === 'meteor') {
          ctx.fillStyle = 'rgba(255,122,69,0.35)';
          ctx.fillRect(it.x + it.w / 2 - 3, it.y - 30, 6, 26);
        }
      }

      // dino + basket
      const base = { ...DINO_PALETTES[th.dino], D: th.ink, K: th.ink };
      const pal = g.blink > 0 ? blinkPalette(base) : base;
      let rows = g.moving && Math.floor(g.anim * 10) % 2 ? DINO.walk2 : DINO.walk1;
      if (g.hurt > 0 || g.mode === 'over') rows = DINO.hurt;
      const flash = g.hurt > 0 && Math.floor(g.hurt * 12) % 2 === 0;
      if (!flash) {
        drawSprite(ctx, rows, pal, g.x, GROUND - DH, S, g.facingLeft);
        drawSprite(ctx, BASKET, { ...BASKET_PAL, D: th.ink }, g.x + DW / 2 - BW / 2, GROUND - DH - BH + 4, S);
      }

      for (const p of g.parts) {
        ctx.fillStyle = p.c;
        ctx.fillRect(p.x, p.y, p.s, p.s);
      }
      for (const p of g.pops) text(ctx, p.txt, p.x, p.y, { size: 12, align: 'center', color: p.c, shadow: '#fff' });

      // HUD
      for (let i = 0; i < MAX_HEARTS; i++) drawSprite(ctx, HEART, i < g.hearts ? HEART_PAL : HEART_EMPTY_PAL, 16 + i * 30, 14, 4);
      text(ctx, `HI ${pad5(Math.max(best, g.score))}  ${pad5(g.score)}`, W - 16, 28, { size: 14, align: 'right', color: th.hud });
      const mult = Math.min(5, 1 + Math.floor(g.combo / 5));
      if (g.mode === 'playing' && g.combo >= 3) {
        text(ctx, `COMBO ${g.combo}${mult > 1 ? `  x${mult}` : ''}`, W / 2, 30, { size: 14, align: 'center', color: '#FF5D6C', shadow: '#fff' });
      }

      if (g.mode === 'ready') {
        panel(ctx, 190, 130, 420, 170, th.panel, th.panelLine);
        text(ctx, 'FRUIT CATCH', W / 2, 168, { size: 20, align: 'center', color: '#FF8FB1', shadow: th.panelInk });
        {
          // "รับผลไม้ [apple]  หลบอุกกาบาต [meteor]" drawn with pixel sprites
          ctx.font = `18px ${THAI_FONT}`;
          const a = 'รับผลไม้', b = 'หลบอุกกาบาต';
          const wa = ctx.measureText(a).width, wb = ctx.measureText(b).width;
          let x = W / 2 - (wa + 6 + 24 + 22 + wb + 6 + 30) / 2;
          text(ctx, a, x, 212, { size: 18, font: THAI_FONT, color: th.panelInk }); x += wa + 6;
          drawSprite(ctx, APPLE, FRUIT_PAL, x, 200, 3); x += 24 + 22;
          text(ctx, b, x, 212, { size: 18, font: THAI_FONT, color: th.panelInk }); x += wb + 6;
          drawSprite(ctx, METEOR, METEOR_PAL, x, 197, 3);
        }
        text(ctx, 'กด SPACE หรือแตะจอเพื่อเริ่ม', W / 2, 256, { size: 18, align: 'center', font: THAI_FONT, color: th.panelInk });
      } else if (g.mode === 'over') {
        panel(ctx, 200, 130, 400, 170, th.panel, th.panelLine);
        text(ctx, 'GAME OVER', W / 2, 166, { size: 20, align: 'center', color: '#FF5D6C', shadow: th.panelInk });
        text(ctx, g.newBest ? `NEW BEST! ${pad5(g.score)}` : `SCORE ${pad5(g.score)}`, W / 2, 208, { size: 13, align: 'center', color: th.panelInk });
        text(ctx, 'แตะจอ / SPACE เพื่อเล่นอีกครั้ง', W / 2, 254, { size: 18, align: 'center', font: THAI_FONT, color: th.panelInk });
      }
      ctx.restore();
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

    const setKey = (e, down) => {
      const c = e.code;
      if (c === 'ArrowLeft' || c === 'KeyA') { keys.left = down; e.preventDefault(); }
      else if (c === 'ArrowRight' || c === 'KeyD') { keys.right = down; e.preventDefault(); }
      else if (down && (c === 'Space' || c === 'Enter')) { e.preventDefault(); start(); }
      if (down && (keys.left || keys.right)) { pointerX = null; if (g.mode === 'ready') start(); }
    };
    const onKeyDown = (e) => setKey(e, true);
    const onKeyUp = (e) => setKey(e, false);
    const onPointerDown = (e) => {
      e.preventDefault();
      pointerX = toGame(cvs, e, W, H).x;
      start();
    };
    const onPointerMove = (e) => {
      if (e.pointerType === 'mouse' || e.buttons) pointerX = toGame(cvs, e, W, H).x;
    };
    const onPointerLeave = (e) => { if (e.pointerType === 'mouse') pointerX = null; };

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    cvs.addEventListener('pointerdown', onPointerDown);
    cvs.addEventListener('pointermove', onPointerMove);
    cvs.addEventListener('pointerleave', onPointerLeave);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      cvs.removeEventListener('pointerdown', onPointerDown);
      cvs.removeEventListener('pointermove', onPointerMove);
      cvs.removeEventListener('pointerleave', onPointerLeave);
    };
  }, []);

  return <canvas ref={ref} style={{ aspectRatio: `${W} / ${H}`, width: `min(100%, calc((100svh - var(--game-chrome, 250px)) * ${W / H}))`, margin: "0 auto" }} aria-label="เกม Fruit Catch: ขยับไดโนรับผลไม้ หลบอุกกาบาต" role="img" />;
}
