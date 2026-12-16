import { useEffect, useState } from 'react';
import PixelIcon from './PixelIcon.jsx';

// ปุ่มขยายเกมเต็มจอ (กด Esc เพื่อออกได้ด้วย)
// target = ref ของกล่องที่จะขยาย
const fsElement = () => document.fullscreenElement || document.webkitFullscreenElement;

export default function FullscreenButton({ target }) {
  const [full, setFull] = useState(false);
  const supported = document.fullscreenEnabled || document.webkitFullscreenEnabled;

  useEffect(() => {
    const onChange = () => setFull(!!fsElement());
    document.addEventListener('fullscreenchange', onChange);
    document.addEventListener('webkitfullscreenchange', onChange);
    return () => {
      document.removeEventListener('fullscreenchange', onChange);
      document.removeEventListener('webkitfullscreenchange', onChange);
    };
  }, []);

  if (!supported) return null; // เช่น iPhone ที่ยังขยายเต็มจอไม่ได้

  const toggle = (e) => {
    e.currentTarget.blur(); // ไม่ให้ปุ่ม Space ของเกมไปกดปุ่มนี้ซ้ำ
    if (fsElement()) {
      (document.exitFullscreen || document.webkitExitFullscreen).call(document);
    } else {
      const el = target.current;
      if (el) (el.requestFullscreen || el.webkitRequestFullscreen).call(el);
    }
  };

  return (
    <button className="px-btn px-btn-small" onClick={toggle} aria-pressed={full}>
      <PixelIcon name={full ? 'EXIT_FULLSCREEN' : 'FULLSCREEN'} />
      {full ? 'ย่อจอ' : 'เต็มจอ'}
    </button>
  );
}
