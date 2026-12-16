import { useEffect, useRef, useState } from 'react';
import PixelSprite from '../../components/PixelSprite.jsx';
import PixelDino from '../../components/PixelDino.jsx';
import {
  DINO, DINO_PALETTES, EGG, EGG_PAL, APPLE, FRUIT_PAL, STAR, STAR_PAL, HEART, HEART_PAL,
} from '../../lib/sprites.js';
import { sfx } from '../../lib/sound.js';
import { useTokens } from '../../lib/theme.js';
import { loadBest, saveBest } from '../shared.js';
import './DinoMemory.css';

// ── รูปบนการ์ด (เพิ่ม/เปลี่ยนรูปได้ที่นี่) ──
const PICTURES = [
  { id: 'green', name: 'ไดโนเขียว', rows: DINO.walk1, pal: DINO_PALETTES.green, dino: true },
  { id: 'pink', name: 'ไดโนชมพู', rows: DINO.walk1, pal: DINO_PALETTES.pink, dino: true },
  { id: 'blue', name: 'ไดโนฟ้า', rows: DINO.walk1, pal: DINO_PALETTES.blue, dino: true },
  { id: 'yellow', name: 'ไดโนเหลือง', rows: DINO.walk1, pal: DINO_PALETTES.yellow, dino: true },
  { id: 'egg', name: 'ไข่ทอง', rows: EGG, pal: EGG_PAL },
  { id: 'apple', name: 'แอปเปิ้ล', rows: APPLE, pal: FRUIT_PAL },
  { id: 'star', name: 'ดาว', rows: STAR, pal: STAR_PAL },
  { id: 'heart', name: 'หัวใจ', rows: HEART, pal: HEART_PAL },
];

// ── ระดับความยาก ──
const LEVELS = {
  easy: { label: 'ง่าย', pairs: 6, cols: 4, rows: 3 },
  hard: { label: 'ท้าทาย', pairs: 8, cols: 4, rows: 4 },
};
const FLIP_BACK_MS = 800; // ถ้าไม่ใช่คู่ การ์ดจะคว่ำกลับหลังกี่มิลลิวินาที
const bestKey = (level) => `agl-memory-best-${level}`;

// สลับลำดับแบบสุ่ม
function shuffle(list) {
  const a = [...list];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

function makeDeck(pairs) {
  const pics = shuffle(PICTURES).slice(0, pairs);
  return shuffle([...pics, ...pics]).map((pic, i) => ({ key: `${i}-${pic.id}`, pic, open: false, done: false }));
}

const clock = (s) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;

export default function DinoMemory() {
  const tk = useTokens();
  const [level, setLevel] = useState(null); // null = หน้าเลือกระดับ
  const [cards, setCards] = useState([]);
  const [picked, setPicked] = useState([]); // การ์ดที่เปิดอยู่ (ยังไม่ได้เช็กคู่)
  const [moves, setMoves] = useState(0);
  const [seconds, setSeconds] = useState(0);
  const [won, setWon] = useState(false);
  const [newBest, setNewBest] = useState(false);
  const timer = useRef();

  useEffect(() => () => clearTimeout(timer.current), []);

  // นาฬิกาเดินระหว่างเล่น
  useEffect(() => {
    if (!level || won) return;
    const id = setInterval(() => setSeconds((s) => s + 1), 1000);
    return () => clearInterval(id);
  }, [level, won]);

  const start = (lv) => {
    clearTimeout(timer.current);
    setLevel(lv);
    setCards(makeDeck(LEVELS[lv].pairs));
    setPicked([]);
    setMoves(0);
    setSeconds(0);
    setWon(false);
    setNewBest(false);
    sfx.start();
  };

  const flip = (i) => {
    const card = cards[i];
    if (picked.length === 2 || card.open || card.done) return;
    sfx.click();
    const opened = cards.map((c, j) => (j === i ? { ...c, open: true } : c));
    const nowPicked = [...picked, i];
    setCards(opened);
    setPicked(nowPicked);
    if (nowPicked.length < 2) return;

    // เปิดครบ 2 ใบแล้ว: เช็กว่าเป็นคู่ไหม
    const [a, b] = nowPicked;
    const turn = moves + 1;
    setMoves(turn);
    if (opened[a].pic.id === opened[b].pic.id) {
      const matched = opened.map((c, j) => (j === a || j === b ? { ...c, done: true } : c));
      setCards(matched);
      setPicked([]);
      if (matched.every((c) => c.done)) {
        // ชนะ! บันทึกสถิติ (เปิดน้อยครั้งที่สุด = ดีที่สุด)
        const prev = loadBest(bestKey(level));
        if (!prev || turn < prev) {
          saveBest(bestKey(level), turn);
          setNewBest(true);
        }
        setWon(true);
        setTimeout(() => sfx.start(), 200);
      } else {
        sfx.coin();
      }
    } else {
      timer.current = setTimeout(() => {
        setCards((cs) => cs.map((c, j) => (j === a || j === b ? { ...c, open: false } : c)));
        setPicked([]);
        sfx.miss();
      }, FLIP_BACK_MS);
    }
  };

  // ── หน้าเลือกระดับ ──
  if (!level) {
    return (
      <div className="memory">
        <div className="mem-start">
          <PixelDino scale={5} />
          <h2>ไดโนจับคู่การ์ด</h2>
          <p>เปิดการ์ดทีละ 2 ใบ หาคู่ที่เหมือนกันให้ครบ ยิ่งเปิดน้อยครั้งยิ่งเก่ง!</p>
          <div className="mem-levels">
            {Object.entries(LEVELS).map(([key, lv]) => {
              const best = loadBest(bestKey(key));
              return (
                <button key={key} className={`px-btn ${key === 'hard' ? 'px-btn-alt' : ''}`} onClick={() => start(key)}>
                  {lv.label} · {lv.pairs} คู่
                  {best ? <small>สถิติ {best} ครั้ง</small> : null}
                </button>
              );
            })}
          </div>
        </div>
      </div>
    );
  }

  const lv = LEVELS[level];
  const found = cards.filter((c) => c.done).length / 2;
  return (
    <div className="memory">
      <div className="mem-hud">
        <span>เปิดไป <b>{moves}</b> ครั้ง</span>
        <span>เวลา <b>{clock(seconds)}</b></span>
        <span>เจอแล้ว <b>{found}/{lv.pairs}</b> คู่</span>
        <span className="mem-hud-btns">
          <button className="px-btn px-btn-small" onClick={() => start(level)}>เริ่มใหม่</button>
          <button className="px-btn px-btn-small px-btn-alt" onClick={() => setLevel(null)}>เปลี่ยนระดับ</button>
        </span>
      </div>

      <div
        className="mem-grid"
        style={{ gridTemplateColumns: `repeat(${lv.cols}, 1fr)`, maxWidth: `min(var(--grid-cap, 560px), calc((100svh - var(--game-chrome, 250px) - 80px) * ${lv.cols / lv.rows}))` }}
      >
        {cards.map((c, i) => {
          const shown = c.open || c.done;
          const pal = c.pic.dino ? { ...c.pic.pal, D: tk.ink, K: tk.ink } : c.pic.pal;
          return (
            <button
              key={c.key}
              className={`mem-card ${shown ? 'open' : ''} ${c.done ? 'done' : ''}`}
              onClick={() => flip(i)}
              aria-label={shown ? `การ์ดใบที่ ${i + 1}: ${c.pic.name}` : `การ์ดใบที่ ${i + 1} ยังไม่เปิด`}
              aria-disabled={c.done}
            >
              <span className="mem-inner">
                <span className="mem-face mem-back" aria-hidden="true">?</span>
                <span className="mem-face mem-front" aria-hidden="true">
                  <PixelSprite rows={c.pic.rows} pal={pal} scale={4} />
                </span>
              </span>
            </button>
          );
        })}
      </div>

      {won && (
        <div className="mem-win" role="dialog" aria-label="ชนะแล้ว">
          <div className="px-card mem-win-box">
            <PixelDino scale={5} jumping />
            <h2>เก่งมาก! เจอครบทุกคู่</h2>
            <p>เปิดไป <b>{moves}</b> ครั้ง · เวลา <b>{clock(seconds)}</b></p>
            {newBest && <p className="mem-new-best">★ สถิติใหม่! ★</p>}
            <div className="mem-levels">
              <button className="px-btn" onClick={() => start(level)}>เล่นอีกครั้ง</button>
              <button className="px-btn px-btn-alt" onClick={() => setLevel(null)}>เปลี่ยนระดับ</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
