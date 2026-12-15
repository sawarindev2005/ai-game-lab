import { useEffect, useState } from 'react';
import PixelSprite from './PixelSprite.jsx';
import { DINO, DINO_PALETTES, blinkPalette } from '../lib/sprites.js';

// A pixel dino that walks (2 frames) and blinks now and then
export default function PixelDino({ color = 'green', scale = 6, walking = true, jumping = false, flip = false, speed = 180, title, className }) {
  const [frame, setFrame] = useState(0);
  const [blink, setBlink] = useState(false);

  useEffect(() => {
    if (!walking) return;
    const id = setInterval(() => setFrame((f) => 1 - f), speed);
    return () => clearInterval(id);
  }, [walking, speed]);

  useEffect(() => {
    let t1, t2;
    const loop = () => {
      t1 = setTimeout(() => {
        setBlink(true);
        t2 = setTimeout(() => { setBlink(false); loop(); }, 140);
      }, 1800 + Math.random() * 2600);
    };
    loop();
    return () => { clearTimeout(t1); clearTimeout(t2); };
  }, []);

  const rows = jumping ? DINO.jump : frame ? DINO.walk2 : DINO.walk1;
  const base = DINO_PALETTES[color] ?? DINO_PALETTES.green;
  return <PixelSprite rows={rows} pal={blink ? blinkPalette(base) : base} scale={scale} flip={flip} title={title} className={className} />;
}
