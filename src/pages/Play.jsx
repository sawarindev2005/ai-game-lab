import { Suspense } from 'react';
import { Link, useParams } from 'react-router-dom';
import { findGame, GAMES } from '../games/registry.js';
import MuteButton from '../components/MuteButton.jsx';
import PixelDino from '../components/PixelDino.jsx';
import PixelIcon from '../components/PixelIcon.jsx';

export default function Play() {
  const { id } = useParams();
  const game = findGame(id);
  if (!game) {
    return (
      <section className="section page center">
        <div className="lost-dino"><PixelDino scale={6} walking={false} /></div>
        <h1 className="page-title">ไม่เจอเกมนี้</h1>
        <Link to="/games" className="px-btn">← กลับไปเลือกเกม</Link>
      </section>
    );
  }
  const Game = game.component;
  return (
    <section className="section page play">
      <div className="play-bar">
        <Link to="/games" className="px-btn px-btn-small">← เลือกเกม</Link>
        <div className="play-title">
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
      <p className="controls"><PixelIcon name="JOYSTICK" /><b>วิธีเล่น:</b> {game.controls}</p>
    </section>
  );
}
