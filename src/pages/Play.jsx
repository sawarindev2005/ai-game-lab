import { Suspense, useRef } from 'react';
import { Link, useParams } from 'react-router-dom';
import { findGame, GAMES } from '../games/registry.js';
import MuteButton from '../components/MuteButton.jsx';
import FullscreenButton from '../components/FullscreenButton.jsx';
import PixelDino from '../components/PixelDino.jsx';
import PixelIcon from '../components/PixelIcon.jsx';
import GameMini from '../components/GameMini.jsx';

// "เล่นเกมอื่นต่อ": 3 เกมถัดไปในเมนู (วนกลับต้นรายการ)
const nextGames = (game) => {
  const list = GAMES.filter((g) => !g.hidden && g.id !== game.id);
  const start = Math.max(0, GAMES.filter((g) => !g.hidden).findIndex((g) => g.id === game.id));
  return Array.from({ length: Math.min(3, list.length) }, (_, i) => list[(start + i) % list.length]);
};

export default function Play() {
  const { id } = useParams();
  const game = findGame(id);
  const playRef = useRef(null); // กล่องที่ขยายเต็มจอ
  if (!game) {
    return (
      <section className="section page center">
        <div className="lost-dino"><PixelDino scale={6} walking={false} /></div>
        <h1 className="page-title">ไม่เจอเกมนี้</h1>
        <Link to="/games" className="px-btn"><PixelIcon name="PLAY_L" />กลับไปเลือกเกม</Link>
      </section>
    );
  }
  const Game = game.component;
  return (
    <section className="section page play" ref={playRef}>
      <div className="play-bar">
        <Link to="/games" className="px-btn px-btn-small"><PixelIcon name="PLAY_L" />เลือกเกม</Link>
        <div className="play-title marquee">
          <h1>{game.title}</h1>
          <span>{game.thai}</span>
        </div>
        <MuteButton />
      </div>
      <div className={`game-screen frame-${GAMES.indexOf(game) % 2 + 1}`}>
        <Suspense fallback={<p className="center" style={{ color: '#fff', padding: 40 }}>กำลังโหลดเกม…</p>}>
          <Game key={game.id} />
        </Suspense>
      </div>
      <div className="play-foot">
        <p className="controls px-card"><PixelIcon name="JOYSTICK" /><b>วิธีเล่น:</b> {game.controls}</p>
        <FullscreenButton target={playRef} />
      </div>
      <div className="more-games">
        <h2 className="section-title">เล่นเกมอื่นต่อ</h2>
        <div className="mini-grid">
          {nextGames(game).map((g) => <GameMini key={g.id} game={g} />)}
        </div>
      </div>
    </section>
  );
}
