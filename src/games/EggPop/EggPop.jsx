import { useEffect, useRef, useState } from 'react';
import PixelSprite from '../../components/PixelSprite.jsx';
import PixelDino from '../../components/PixelDino.jsx';
import PixelIcon from '../../components/PixelIcon.jsx';
import { DINO_HEAD, DINO_PALETTES, EGG_SHELL, EGG_SHELL_PAL, BOMB, BOMB_PAL } from '../../lib/sprites.js';
import { sfx } from '../../lib/sound.js';
import { useTokens } from '../../lib/theme.js';
import { loadBest, saveBest, rand } from '../shared.js';
import './EggPop.css';

// ── ตั้งค่าเกม (ลองเปลี่ยนตัวเลขดูได้!) ──
const GAME_SECONDS = 30; // เวลาเล่น
const POINTS = { dino: 10, gold: 30, bomb: -20 };
const BOMB_CHANCE = 0.18; // โอกาสออกระเบิด
const GOLD_CHANCE = 0.06; // โอกาสออกไดโนทอง
const BEST_KEY = 'agl-eggpop-best';
// ปุ่มตัวเลขบนคีย์บอร์ด เรียงแบบแป้นตัวเลข (7 8 9 อยู่แถวบน)
const KEYS = ['7', '8', '9', '4', '5', '6', '1', '2', '3'];

const emptyHoles = () => Array.from({ length: 9 }, () => ({ kind: null, until: 0, hit: false }));

export default function EggPop() {
  const tk = useTokens();
  const [, redraw] = useState(0);
  const g = useRef({ mode: 'ready', holes: emptyHoles(), score: 0, combo: 0, startAt: 0, nextSpawn: 0, pops: [], best: loadBest(BEST_KEY), newBest: false, shakeUntil: 0 });

  const start = () => {
    const now = performance.now();
    Object.assign(g.current, { mode: 'playing', holes: emptyHoles(), score: 0, combo: 0, startAt: now, nextSpawn: now + 600, pops: [], newBest: false });
    sfx.start();
    redraw((n) => n + 1);
  };

  const finish = () => {
    const s = g.current;
    s.mode = 'over';
    s.holes = emptyHoles();
    if (s.score > s.best) {
      s.best = s.score;
      s.newBest = true;
      saveBest(BEST_KEY, s.score);
    }
    sfx.over();
  };

  // ── วนทุก 50 มิลลิวินาที: ไดโนโผล่ / หลบ / นับเวลา ──
  useEffect(() => {
    const id = setInterval(() => {
      const s = g.current;
      const now = performance.now();
      s.pops = s.pops.filter((p) => p.until > now);
      if (s.mode !== 'playing') { redraw((n) => n + 1); return; }

      const elapsed = (now - s.startAt) / 1000;
      if (elapsed >= GAME_SECONDS) { finish(); redraw((n) => n + 1); return; }

      // ไดโนที่หมดเวลาก็หลบลงไข่ (ถ้ากดไม่ทัน คอมโบหาย)
      s.holes.forEach((h) => {
        if (h.kind && now > h.until) {
          if (!h.hit && h.kind !== 'bomb') s.combo = 0;
          Object.assign(h, { kind: null, hit: false });
        }
      });

      // โผล่ตัวใหม่: ยิ่งเล่นนาน ยิ่งเร็วและโผล่พร้อมกันหลายตัว
      const maxUp = elapsed < 10 ? 1 : elapsed < 20 ? 2 : 3;
      const up = s.holes.filter((h) => h.kind).length;
      if (now >= s.nextSpawn && up < maxUp) {
        const free = s.holes.map((h, i) => (h.kind ? -1 : i)).filter((i) => i >= 0);
        const i = free[Math.floor(Math.random() * free.length)];
        const r = Math.random();
        const kind = r < BOMB_CHANCE ? 'bomb' : r < BOMB_CHANCE + GOLD_CHANCE ? 'gold' : 'dino';
        const stay = Math.max(0.55, 1.1 - elapsed * 0.018) * (kind === 'bomb' ? 1.3 : 1);
        Object.assign(s.holes[i], { kind, until: now + stay * 1000, hit: false });
        s.nextSpawn = now + rand(350, 800) * Math.max(0.55, 1 - elapsed * 0.015);
      }
      redraw((n) => n + 1);
    }, 50);
    return () => clearInterval(id);
  }, []);

  // ── กดไข่ ──
  const whack = (i) => {
    const s = g.current;
    if (s.mode !== 'playing') return;
    const h = s.holes[i];
    if (!h.kind || h.hit) return;
    const now = performance.now();
    h.hit = true;
    h.until = Math.min(h.until, now + 260); // โดนแล้วรีบหลบ
    let pts;
    if (h.kind === 'bomb') {
      pts = POINTS.bomb;
      s.combo = 0;
      s.shakeUntil = now + 320;
      sfx.hit();
    } else {
      s.combo += 1;
      const mult = Math.min(3, 1 + Math.floor(s.combo / 5));
      pts = POINTS[h.kind] * mult;
      if (h.kind === 'gold') sfx.coin();
      else if (s.combo % 5 === 0) sfx.point();
      else sfx.catch();
    }
    s.score = Math.max(0, s.score + pts);
    s.pops.push({ hole: i, text: pts > 0 ? `+${pts}` : `${pts}`, bad: pts < 0, until: now + 600, id: now });
    redraw((n) => n + 1);
  };

  // ปุ่มตัวเลข 1–9 บนคีย์บอร์ด
  useEffect(() => {
    const onKey = (e) => {
      const i = KEYS.indexOf(e.key);
      if (i >= 0) { e.preventDefault(); whack(i); }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  const s = g.current;
  const now = performance.now();
  const timeLeft = s.mode === 'playing' ? Math.max(0, GAME_SECONDS - (now - s.startAt) / 1000) : GAME_SECONDS;
  const mult = Math.min(3, 1 + Math.floor(s.combo / 5));
  const dinoPal = { ...DINO_PALETTES[tk.dino], D: tk.ink, K: tk.ink };
  const goldPal = { ...DINO_PALETTES.yellow, D: tk.ink, K: tk.ink, B: '#FFFFFF' };

  return (
    <div className={`eggpop ${now < s.shakeUntil ? 'shake' : ''}`}>
      <div className="ep-hud">
        <span>คะแนน <b>{s.score}</b></span>
        {mult > 1 && <span className="ep-combo">คอมโบ x{mult}</span>}
        <span>สถิติ <b>{s.best}</b></span>
      </div>
      <div className="ep-timer" role="progressbar" aria-label="เวลาที่เหลือ" aria-valuemin={0} aria-valuemax={GAME_SECONDS} aria-valuenow={Math.ceil(timeLeft)}>
        <div style={{ width: `${(timeLeft / GAME_SECONDS) * 100}%` }} className={timeLeft < 6 ? 'low' : ''} />
        <span>{Math.ceil(timeLeft)} วิ</span>
      </div>

      <div className="ep-grid">
        {s.holes.map((h, i) => (
          <button
            key={i}
            className={`ep-hole ${h.kind ? 'up' : ''} ${h.hit ? 'hit' : ''} ep-${h.kind ?? 'none'}`}
            onPointerDown={(e) => { e.preventDefault(); whack(i); }}
            onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); whack(i); } }}
            aria-label={`ไข่ช่องที่ ${KEYS[i]}${h.kind === 'bomb' ? ' มีระเบิด!' : h.kind ? ' มีไดโน!' : ''}`}
          >
            <span className="ep-key" aria-hidden="true">{KEYS[i]}</span>
            <span className="ep-window" aria-hidden="true">
              <span className="ep-pop">
                {h.kind === 'bomb' ? (
                  <PixelSprite rows={BOMB} pal={BOMB_PAL} scale={4} className="ep-bomb" />
                ) : (
                  <PixelSprite rows={DINO_HEAD} pal={h.kind === 'gold' ? goldPal : dinoPal} scale={4} />
                )}
              </span>
            </span>
            <span className="ep-shell" aria-hidden="true">
              <PixelSprite rows={EGG_SHELL} pal={{ ...EGG_SHELL_PAL, D: tk.ink }} scale={4} />
            </span>
            {s.pops.filter((p) => p.hole === i).map((p) => (
              <span key={p.id} className={`ep-pop-text ${p.bad ? 'bad' : ''}`} aria-hidden="true">{p.text}</span>
            ))}
          </button>
        ))}
      </div>

      {s.mode !== 'playing' && (
        <div className="ep-overlay">
          <div className="px-card ep-box">
            {s.mode === 'ready' ? (
              <>
                <PixelDino scale={5} />
                <h2>ไดโนโผล่จากไข่</h2>
                <p>ไดโนจะโผล่ออกมาจากไข่ กดให้ทันภายใน {GAME_SECONDS} วินาที!</p>
                <ul className="ep-legend">
                  <li><PixelSprite rows={DINO_HEAD} pal={dinoPal} scale={2} /> ไดโน <b>+{POINTS.dino}</b></li>
                  <li><PixelSprite rows={DINO_HEAD} pal={goldPal} scale={2} /> ไดโนทอง <b>+{POINTS.gold}</b></li>
                  <li><PixelSprite rows={BOMB} pal={BOMB_PAL} scale={2} /> ระเบิด <b>{POINTS.bomb}</b> อย่ากด!</li>
                </ul>
                <button className="px-btn px-btn-pixel" onClick={start}><PixelIcon name="PLAY" />START</button>
              </>
            ) : (
              <>
                <PixelDino scale={5} jumping={s.newBest} />
                <h2>หมดเวลา!</h2>
                <p>ได้ <b>{s.score}</b> คะแนน</p>
                {s.newBest ? <p className="ep-new-best">★ สถิติใหม่! ★</p> : <p>สถิติ {s.best} คะแนน</p>}
                <button className="px-btn" onClick={start}>เล่นอีกครั้ง</button>
              </>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
