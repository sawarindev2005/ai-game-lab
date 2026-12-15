import { useEffect, useState } from 'react';
import { isMuted, onMuteChange, setMuted } from '../lib/sound.js';

export default function MuteButton() {
  const [m, setM] = useState(isMuted());
  useEffect(() => onMuteChange(setM), []);
  return (
    <button className="px-btn px-btn-small" onClick={() => setMuted(!m)} aria-pressed={m}>
      {m ? '🔇 เสียงปิด' : '🔊 เสียงเปิด'}
    </button>
  );
}
