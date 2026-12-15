import PixelSprite from './PixelSprite.jsx';
import { ICONS } from '../lib/icons.js';

// A small colourful pixel icon (used instead of emoji). size = pixel size.
export default function PixelIcon({ name, size = 2, className = '', title }) {
  const icon = ICONS[name];
  return <PixelSprite rows={icon.rows} pal={icon.pal} scale={size} className={`px-icon ${className}`} title={title} />;
}
