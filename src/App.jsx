import { useEffect } from 'react';
import { Routes, Route, useLocation, Link } from 'react-router-dom';
import NavBar from './components/NavBar.jsx';
import PixelDino from './components/PixelDino.jsx';
import Home from './pages/Home.jsx';
import Games from './pages/Games.jsx';
import Play from './pages/Play.jsx';
import Submit from './pages/Submit.jsx';
import PixelIcon from './components/PixelIcon.jsx';

export default function App() {
  const { pathname } = useLocation();
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [pathname]);
  return (
    <div className="app">
      <NavBar />
      <main>
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/games" element={<Games />} />
          <Route path="/games/:id" element={<Play />} />
          <Route path="/submit" element={<Submit />} />
          <Route path="*" element={<Home />} />
        </Routes>
      </main>
      <footer className="footer">
        <div className="footer-dino" aria-hidden="true"><PixelDino scale={3} speed={150} /></div>
        <nav className="footer-links">
          <Link to="/">หน้าแรก</Link>
          <Link to="/games"><PixelIcon name="GAMEPAD" />เกม</Link>
          <Link to="/submit"><PixelIcon name="CUP" />ส่งผลงาน</Link>
        </nav>
        <p><PixelIcon name="DINO_MINI" />AI GAME LAB · ทำเกมด้วย HTML + CSS + JS + AI</p>
      </footer>
    </div>
  );
}
