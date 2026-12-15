import PixelSprite from './PixelSprite.jsx';
import { setTheme, useTheme } from '../lib/theme.js';
import { sfx } from '../lib/sound.js';

const MOON = [
  '..YYYY..',
  '.YYYY...',
  'YYYY....',
  'YYYY....',
  'YYYY....',
  'YYYYY..Y',
  '.YYYYYYY',
  '..YYYYY.',
];
const SUN = [
  'Y..YY..Y',
  '..YYYY..',
  '.YYYYYY.',
  'YYYYYYYY',
  'YYYYYYYY',
  '.YYYYYY.',
  '..YYYY..',
  'Y..YY..Y',
];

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
      <PixelSprite rows={dark ? MOON : SUN} pal={{ Y: dark ? '#2A1B4D' : '#C2410C' }} scale={2} />
      {dark ? 'มืด' : 'สว่าง'}
    </button>
  );
}
