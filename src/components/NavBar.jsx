import { useState } from 'react';
import { NavLink, Link } from 'react-router-dom';
import PixelDino from './PixelDino.jsx';
import ThemeToggle from './ThemeToggle.jsx';

const LINKS = [
  { to: '/', label: 'หน้าแรก', end: true },
  { to: '/games', label: '🎮 เกม' },
  { to: '/submit', label: '🏆 ส่งผลงาน' },
];

export default function NavBar() {
  const [open, setOpen] = useState(false);
  return (
    <header className="nav">
      <Link to="/" className="nav-logo" onClick={() => setOpen(false)}>
        <PixelDino scale={2} speed={260} />
        <span>AI GAME LAB</span>
      </Link>
      {/* phone: theme toggle + menu button side by side */}
      <div className="nav-tools">
        <ThemeToggle />
        <button className="nav-burger px-btn px-btn-small px-btn-alt" aria-expanded={open} aria-label="เมนู" onClick={() => setOpen(!open)}>
          {open ? '✕' : '☰'}
        </button>
      </div>
      <nav className={`nav-links ${open ? 'open' : ''}`}>
        {LINKS.map((l) => (
          <NavLink key={l.to} to={l.to} end={l.end} className="nav-link" onClick={() => setOpen(false)}>
            {l.label}
          </NavLink>
        ))}
        <ThemeToggle />
      </nav>
    </header>
  );
}
