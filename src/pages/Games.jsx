import { useState } from 'react';
import { Link } from 'react-router-dom';
import PixelSprite from '../components/PixelSprite.jsx';
import PixelDino from '../components/PixelDino.jsx';
import PixelIcon from '../components/PixelIcon.jsx';
import { DEFAULT_CARD, thumbPal } from '../components/GameMini.jsx';
import { GAMES } from '../games/registry.js';
import { sfx } from '../lib/sound.js';
import { useTheme, useTokens } from '../lib/theme.js';

// ช่องความยาก 4 ช่อง สีตามระดับ (--lv-1 ถึง --lv-4 อยู่ใน global.css)
function Level({ level, text }) {
  return (
    <div className="level" style={{ '--lv': `var(--lv-${level})` }}>
      <span className="level-label">ความยาก</span>
      <span className="level-pips" aria-hidden="true">
        {[1, 2, 3, 4].map((i) => <i key={i} className={i <= level ? 'on' : ''} />)}
      </span>
      <span className="level-text">{text}</span>
    </div>
  );
}

// ปุ่มกรองตามความยาก (0 = ทั้งหมด)
const FILTERS = [
  { level: 0, label: 'ทั้งหมด' },
  { level: 1, label: 'ง่าย' },
  { level: 2, label: 'ปานกลาง' },
  { level: 3, label: 'ท้าทาย' },
  { level: 4, label: 'ยากสุด' },
];

export default function Games() {
  const tk = useTokens();
  const theme = useTheme();
  const [filter, setFilter] = useState(0);
  const all = GAMES.filter((g) => !g.hidden);
  const shown = filter ? all.filter((g) => g.level === filter) : all;

  return (
    <section className="section page">
      <div className="page-head banner">
        <PixelDino color="yellow" scale={5} />
        <div>
          <p className="kicker">★ SELECT GAME ★</p>
          <h1 className="page-title">เลือกเกมที่อยากเล่น</h1>
          <p className="page-lead">ลองเล่นแล้วสังเกตดูว่า เกมมีอะไรบ้าง? ขยับยังไง? นับคะแนนยังไง? เดี๋ยวเราจะสั่ง AI ทำเกมของเราเอง!</p>
        </div>
        <div className="banner-count" aria-label={`มี ${all.length} เกม`}>
          <b>{all.length}</b>
          <span>เกม</span>
        </div>
      </div>

      <div className="filters" role="group" aria-label="กรองตามความยาก">
        {FILTERS.map((f) => {
          const n = f.level ? all.filter((g) => g.level === f.level).length : all.length;
          if (!n) return null;
          return (
            <button
              key={f.level}
              className={`chip ${filter === f.level ? 'on' : ''}`}
              style={f.level ? { '--lv': `var(--lv-${f.level})` } : undefined}
              aria-pressed={filter === f.level}
              onClick={() => { setFilter(f.level); sfx.click(); }}
            >
              {f.label}<i>{n}</i>
            </button>
          );
        })}
      </div>

      <div className="game-grid">
        {shown.map((g) => {
          const c = (g.card || DEFAULT_CARD)[theme];
          return (
            <Link key={g.id} to={`/games/${g.id}`} className="px-card game-card" style={{ '--accent': c.accent, '--thumb': c.thumb }} onClick={() => sfx.click()}>
              <div className="game-thumb">
                <span className="game-tag">{g.title}</span>
                {g.isNew && <span className="new-badge">ใหม่!</span>}
                {/* รูปเล็กๆ ตกแต่งรอบรูปหลัก (thumb.extras ใน registry.js) */}
                {g.thumb.extras?.map((e, i) => (
                  <PixelSprite
                    key={i}
                    rows={e.rows}
                    pal={e.pal}
                    scale={e.scale || 4}
                    className={`thumb-extra ${e.anim || 'float'}`}
                    style={{ left: e.x, top: e.y, animationDelay: e.delay, rotate: e.rot }}
                  />
                ))}
                <span className="thumb-main">
                  <PixelSprite rows={g.thumb.rows} pal={thumbPal(g, tk)} scale={g.thumb.rows[0].length > 12 ? 6 : 10} className="float" />
                  {g.thumb.slash && <span className="thumb-slash" />}
                </span>
              </div>
              <div className="game-info">
                <h2>{g.thai}</h2>
                <p>{g.desc}</p>
                <Level level={g.level} text={g.levelText} />
                <span className="px-btn"><PixelIcon name="PLAY" />เล่นเลย</span>
              </div>
            </Link>
          );
        })}

        <div className="game-card soon">
          <div className="game-thumb"><span className="q">?</span></div>
          <div className="game-info">
            <h2>เกมของน้องอาจมาอยู่ตรงนี้!</h2>
            <p>ทำเกมเจ๋งๆ แล้วส่งผลงานมา เกมที่ดีที่สุดจะได้ขึ้นมาอยู่ในเมนูนี้</p>
            <Link to="/submit" className="px-btn px-btn-alt"><PixelIcon name="CUP" />ส่งผลงาน</Link>
          </div>
        </div>
      </div>
    </section>
  );
}
