import { Link } from 'react-router-dom';
import PixelSprite from '../components/PixelSprite.jsx';
import PixelDino from '../components/PixelDino.jsx';
import PixelIcon from '../components/PixelIcon.jsx';
import { GAMES } from '../games/registry.js';
import { sfx } from '../lib/sound.js';
import { useTokens } from '../lib/theme.js';
import { DINO_PALETTES } from '../lib/sprites.js';

function Level({ level, text }) {
  return (
    <div className="level" aria-label={`ความยาก: ${text}`}>
      {[1, 2, 3, 4].map((i) => <i key={i} className={i <= level ? 'on' : ''} />)}
      <span>{text}</span>
    </div>
  );
}

export default function Games() {
  const tk = useTokens();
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
        {GAMES.filter((g) => !g.hidden).map((g) => (
          <Link key={g.id} to={`/games/${g.id}`} className="px-card game-card" onClick={() => sfx.click()}>
            <div className="game-thumb">
              <PixelSprite rows={g.thumb.rows} pal={g.thumb.pal === 'theme-dino' ? { ...DINO_PALETTES[tk.dino], D: tk.ink, K: tk.ink } : g.thumb.pal} scale={g.thumb.rows[0].length > 12 ? 6 : 10} className="float" />
            </div>
            <div className="game-info">
              <h2>{g.title}</h2>
              <p className="thai">{g.thai}</p>
              <p>{g.desc}</p>
              <Level level={g.level} text={g.levelText} />
              <span className="px-btn px-btn-small"><PixelIcon name="PLAY" />เล่นเลย</span>
            </div>
          </Link>
        ))}

        <div className="px-card game-card soon">
          <div className="game-thumb"><span className="q">?</span></div>
          <div className="game-info">
            <h2>Coming Soon</h2>
            <p className="thai">เกมของน้องอาจมาอยู่ตรงนี้!</p>
            <p>ทำเกมเจ๋งๆ แล้วส่งผลงานมา เกมที่ดีที่สุดจะได้ขึ้นมาอยู่ในเมนูนี้</p>
            <Link to="/submit" className="px-btn px-btn-small px-btn-alt"><PixelIcon name="CUP" />ส่งผลงาน</Link>
          </div>
        </div>
      </div>
    </section>
  );
}
