import { useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import PixelDino from '../components/PixelDino.jsx';
import PixelSprite from '../components/PixelSprite.jsx';
import PixelHills from '../components/PixelHills.jsx';
import PixelIcon from '../components/PixelIcon.jsx';
import { CLOUD, sunRows, EGG, STAR, STAR_PAL, TROPHY, TROPHY_PAL } from '../lib/sprites.js';
import { useTokens } from '../lib/theme.js';
import { sfx } from '../lib/sound.js';

const TAGLINE = 'มาสร้างเกมของตัวเองด้วย AI กันเถอะ!';
const SAYINGS = [
  'สวัสดีน้องๆ!',
  'วันนี้เรามาสร้างเกมกัน!',
  'AI ช่วยเขียนโค้ดได้นะ',
  'กดฉันอีกสิ!',
  'HTML · CSS · JS ไปเลย!',
  'พร้อมยัง? PRESS START!',
  'อย่าลืมส่งผลงานน้า',
];

// Split Thai text into whole characters (so vowels stay with their letters)
const graphemes = (s) =>
  typeof Intl !== 'undefined' && Intl.Segmenter
    ? [...new Intl.Segmenter('th', { granularity: 'grapheme' }).segment(s)].map((x) => x.segment)
    : Array.from(s);

function Typewriter({ text }) {
  const parts = useMemo(() => graphemes(text), [text]);
  const [n, setN] = useState(0);
  useEffect(() => {
    if (n >= parts.length) return;
    const id = setTimeout(() => setN(n + 1), 70);
    return () => clearTimeout(id);
  }, [n, parts.length]);
  return (
    <p className="hero-tagline">
      <span className="sr-only">{text}</span>
      <span aria-hidden="true">{parts.slice(0, n).join('')}</span>
      <span className="caret" aria-hidden="true">▌</span>
    </p>
  );
}

function Stars() {
  const stars = useMemo(() => {
    let seed = 7;
    const rnd = () => ((seed = (seed * 9301 + 49297) % 233280) / 233280);
    return Array.from({ length: 46 }, () => ({
      left: rnd() * 100,
      top: rnd() * 42,
      size: rnd() > 0.8 ? 6 : 3,
      delay: rnd() * 3,
    }));
  }, []);
  return (
    <div className="stars" aria-hidden="true">
      {stars.map((s, i) => (
        <i key={i} style={{ left: `${s.left}%`, top: `${s.top}%`, width: s.size, height: s.size, animationDelay: `${s.delay}s` }} />
      ))}
    </div>
  );
}

function HeroDino() {
  const [jumping, setJumping] = useState(false);
  const [say, setSay] = useState(SAYINGS[0]);
  const idx = useRef(0);
  const timer = useRef();
  useEffect(() => () => clearTimeout(timer.current), []);

  const poke = () => {
    if (jumping) return;
    sfx.jump();
    idx.current = (idx.current + 1) % SAYINGS.length;
    setSay(SAYINGS[idx.current]);
    setJumping(true);
    timer.current = setTimeout(() => setJumping(false), 650);
  };

  return (
    <div className="hero-dino-wrap">
      <div className="bubble" key={say}>{say}</div>
      <button className={`hero-dino ${jumping ? 'jump' : ''}`} onClick={poke} aria-label="กดไดโนเสาร์ให้กระโดด">
        <PixelDino scale={9} jumping={jumping} speed={170} />
      </button>
      <div className="dino-shadow" />
    </div>
  );
}

const STEPS = [
  { n: 1, icon: 'dino', title: 'ลองเล่นเกม', text: 'เข้าเมนู “เกม” ลองเล่นเกมตัวอย่าง แล้วคิดว่าอยากทำเกมแบบไหน' },
  { n: 2, icon: 'star', title: 'สั่ง AI สร้างเกม', text: 'เขียน Prompt ให้ชัด: เกมอะไร เล่นยังไง หน้าตาแบบไหน ไฟล์ .html ไฟล์เดียว' },
  { n: 3, icon: 'trophy', title: 'ส่งผลงาน', text: 'เกมเสร็จแล้ว เข้าเมนู “ส่งผลงาน” กรอกฟอร์ม แล้วโชว์ให้เพื่อนลองเล่น' },
];

const BODY = [
  { tag: 'HTML', color: 'var(--tag-1)', title: 'โครงกระดูก', text: 'บอกว่าในเกมมีอะไรบ้าง ปุ่ม หัวข้อ จอเกม' },
  { tag: 'CSS', color: 'var(--tag-2)', title: 'เสื้อผ้า', text: 'แต่งสี ขนาด ตำแหน่ง ให้เกมสวยเป็นสไตล์เรา' },
  { tag: 'JS', color: 'var(--tag-3)', title: 'สมอง + กล้ามเนื้อ', text: 'ทำให้เกมขยับได้ นับคะแนน ตอบสนองเวลากด' },
];

export default function Home() {
  const tk = useTokens();
  const stepIcon = {
    dino: <PixelDino scale={3} />,
    star: <PixelSprite rows={STAR} pal={{ ...STAR_PAL, D: tk.ink }} scale={6} />,
    trophy: <PixelSprite rows={TROPHY} pal={{ ...TROPHY_PAL, D: tk.ink }} scale={5} />,
  };
  return (
    <>
      <section className="hero">
        {tk.stars && <Stars />}
        <div className="sun" aria-hidden="true">
          <PixelSprite rows={sunRows(16)} pal={tk.sun} scale={8} />
        </div>
        <div className="cloud c1" aria-hidden="true"><PixelSprite rows={CLOUD} pal={tk.cloud} scale={7} /></div>
        <div className="cloud c2" aria-hidden="true"><PixelSprite rows={CLOUD} pal={tk.cloud} scale={5} /></div>
        <div className="cloud c3" aria-hidden="true"><PixelSprite rows={CLOUD} pal={tk.cloud} scale={4} /></div>

        <div className="hero-text">
          <p className="hero-kicker">★ INSERT COIN ★</p>
          <h1 className="hero-title">
            <span>AI</span> <span>GAME</span> <span>LAB</span>
          </h1>
          <Typewriter text={TAGLINE} />
          <div className="hero-buttons">
            <Link to="/games" className="px-btn px-btn-pixel blink-soft" onClick={() => sfx.start()}><PixelIcon name="PLAY" />PRESS START</Link>
            <Link to="/submit" className="px-btn px-btn-alt" onClick={() => sfx.click()}><PixelIcon name="CUP" />ส่งผลงาน</Link>
          </div>
        </div>

        <PixelHills className="hills-far" color={tk.far} height={220} base={110} amp1={60} amp2={26} f1={3} f2={7} phase={1} />
        <PixelHills className="hills-near" color={tk.near} height={150} base={60} amp1={34} amp2={18} f1={2} f2={6} phase={2.4} />

        <div className="ground" aria-hidden="true" />

        <div className="walker w1" aria-hidden="true"><PixelDino color={tk.dino2} scale={4} speed={150} /></div>
        <div className="walker w2" aria-hidden="true"><PixelDino color={tk.dino3} scale={3} speed={130} /></div>
        <div className="egg" aria-hidden="true"><PixelSprite rows={EGG} pal={tk.egg} scale={5} /></div>

        <HeroDino />
      </section>

      <section className="section">
        <h2 className="section-title">วันนี้เราจะทำอะไร?</h2>
        <div className="steps">
          {STEPS.map((s) => (
            <div className="px-card step" key={s.n}>
              <div className="step-num">{s.n}</div>
              <div className="step-icon" aria-hidden="true">{stepIcon[s.icon]}</div>
              <h3>{s.title}</h3>
              <p>{s.text}</p>
            </div>
          ))}
        </div>
      </section>

      <section className="section section-alt">
        <h2 className="section-title">เกม 1 เกม มีร่างกายเหมือนคน</h2>
        <div className="body-cards">
          {BODY.map((b) => (
            <div className="px-card body-card" key={b.tag}>
              <span className="tag" style={{ background: b.color }}>{b.tag}</span>
              <h3>{b.title}</h3>
              <p>{b.text}</p>
            </div>
          ))}
        </div>
        <div className="cta-row">
          <Link to="/games" className="px-btn px-btn-big"><PixelIcon name="GAMEPAD" size={3} />ไปเล่นเกมกัน!</Link>
        </div>
      </section>
    </>
  );
}
