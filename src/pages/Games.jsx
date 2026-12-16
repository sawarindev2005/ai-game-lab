import { Link } from 'react-router-dom';
import PixelSprite from '../components/PixelSprite.jsx';
import PixelDino from '../components/PixelDino.jsx';
import PixelIcon from '../components/PixelIcon.jsx';
import { GAMES } from '../games/registry.js';
import { sfx } from '../lib/sound.js';
import { useTheme, useTokens } from '../lib/theme.js';
import { DINO_PALETTES } from '../lib/sprites.js';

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

// สีการ์ดของแต่ละเกมมาจาก card ใน registry.js (ถ้าไม่ได้ใส่ ใช้สีม่วงกลางๆ)
const DEFAULT_CARD = { dark: { accent: '#B79CFF', thumb: '#33275E' }, light: { accent: '#7FD8FF', thumb: '#EEF3F8' } };

export default function Games() {
  const tk = useTokens();
  const theme = useTheme();
  return (
    <section className="section page">
      <div className="page-head">
        <PixelDino color="yellow" scale={5} />
        <div>
          <p className="kicker">SELECT GAME</p>
          <h1 className="page-title">เลือกเกมที่อยากเล่น</h1>
          <p className="page-lead">ลองเล่นแล้วสังเกตดูว่า เกมมีอะไรบ้าง? ขยับยังไง? นับคะแนนยังไง? เดี๋ยวเราจะสั่ง AI ทำเกมของเราเอง!</p>
        </div>
      </div>

      <div className="game-grid">
        {GAMES.filter((g) => !g.hidden).map((g) => {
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
                  <PixelSprite rows={g.thumb.rows} pal={g.thumb.pal === 'theme-dino' ? { ...DINO_PALETTES[tk.dino], D: tk.ink, K: tk.ink } : g.thumb.pal} scale={g.thumb.rows[0].length > 12 ? 6 : 10} className="float" />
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
