import PixelIcon from './PixelIcon.jsx';
import { setTheme, useTheme } from '../lib/theme.js';
import { sfx } from '../lib/sound.js';


export default function ThemeToggle() {
  const t = useTheme();
  const dark = t === 'dark';
  return (
    <button
      className="px-btn px-btn-small theme-toggle"
      onClick={() => { sfx.click(); setTheme(dark ? 'light' : 'dark'); }}
      aria-label={dark ? 'เปลี่ยนเป็นโหมดสว่าง' : 'เปลี่ยนเป็นโหมดมืด'}
      title={dark ? 'เปลี่ยนเป็นโหมดสว่าง' : 'เปลี่ยนเป็นโหมดมืด'}
    >
      <PixelIcon name={dark ? 'MOON' : 'SUN'} />
      {dark ? 'มืด' : 'สว่าง'}
    </button>
  );
}
