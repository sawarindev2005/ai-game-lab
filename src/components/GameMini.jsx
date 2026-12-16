import { Link } from 'react-router-dom';
import PixelSprite from './PixelSprite.jsx';
import PixelIcon from './PixelIcon.jsx';
import { useTheme, useTokens } from '../lib/theme.js';
import { DINO_PALETTES } from '../lib/sprites.js';
import { sfx } from '../lib/sound.js';

// สีการ์ดของแต่ละเกมมาจาก card ใน registry.js (ถ้าไม่ได้ใส่ ใช้สีม่วงกลางๆ)
export const DEFAULT_CARD = { dark: { accent: '#B79CFF', thumb: '#33275E' }, light: { accent: '#7FD8FF', thumb: '#EEF3F8' } };

// สีรูปเกม: 'theme-dino' = ไดโนเปลี่ยนสีตามโหมดมืด/สว่าง
export const thumbPal = (game, tk) =>
  game.thumb.pal === 'theme-dino' ? { ...DINO_PALETTES[tk.dino], D: tk.ink, K: tk.ink } : game.thumb.pal;

// การ์ดเกมขนาดเล็ก (ใช้ในหน้าแรก และ "เล่นเกมอื่นต่อ" ใต้จอเกม)
export default function GameMini({ game }) {
  const tk = useTokens();
  const theme = useTheme();
  const c = (game.card || DEFAULT_CARD)[theme];
  const wide = game.thumb.rows[0].length > 12;
  return (
    <Link to={`/games/${game.id}`} className="px-card game-mini" style={{ '--accent': c.accent, '--thumb': c.thumb }} onClick={() => sfx.click()}>
      <span className="mini-thumb">
        {game.isNew && <span className="new-badge small">ใหม่!</span>}
        <PixelSprite rows={game.thumb.rows} pal={thumbPal(game, tk)} scale={wide ? 3 : 5} className="float" />
      </span>
      <span className="mini-info">
        <b>{game.thai}</b>
        <span className="mini-title">{game.title}</span>
        <span className="mini-level" style={{ '--lv': `var(--lv-${game.level})` }}>{game.levelText}</span>
      </span>
      <span className="mini-play" aria-hidden="true"><PixelIcon name="PLAY" /></span>
    </Link>
  );
}
