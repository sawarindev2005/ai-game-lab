import { useState } from 'react';
import PixelSprite from '../components/PixelSprite.jsx';
import PixelDino from '../components/PixelDino.jsx';
import PixelIcon from '../components/PixelIcon.jsx';
import { TROPHY, TROPHY_PAL } from '../lib/sprites.js';
import { sfx } from '../lib/sound.js';
import { useTokens } from '../lib/theme.js';

export const FORM_URL =
  'https://docs.google.com/forms/d/e/1FAIpQLScpU1tlkQ-fU12VJbvEaPDOea4BMxFDYx29DYJxV3-7eJp1hA/viewform';

const CHECKS = [
  'เปิดเกมแล้วเล่นได้จริง ไม่ขึ้นจอขาว',
  'ตั้งชื่อเกมของตัวเองแล้ว',
  'เซฟเป็นไฟล์ .html เรียบร้อย',
  'ลองให้เพื่อนเล่นแล้ว 1 คน',
];

export default function Submit() {
  const tk = useTokens();
  const [done, setDone] = useState(() => CHECKS.map(() => false));
  const [embed, setEmbed] = useState(false);
  const count = done.filter(Boolean).length;
  const all = count === CHECKS.length;

  const toggle = (i) => {
    sfx.click();
    const next = done.map((v, j) => (j === i ? !v : v));
    if (next.every(Boolean)) sfx.coin();
    setDone(next);
  };

  return (
    <section className="section page">
      <div className="submit">
        <div className="submit-hero">
          <div className={`trophy-dino ${all ? 'party' : ''}`}>
            <PixelSprite rows={TROPHY} pal={{ ...TROPHY_PAL, D: tk.ink }} scale={7} className="trophy" />
            <PixelDino scale={7} jumping={all} />
          </div>
          {all && <p className="yay"><PixelIcon name="SPARKLE" />เยี่ยมมาก! พร้อมส่งแล้ว<PixelIcon name="SPARKLE" className="flip" /></p>}
        </div>

        <div className="submit-body">
          <p className="kicker">MISSION COMPLETE?</p>
          <h1 className="page-title">ส่งผลงานเกมของเรา</h1>
          <p className="page-lead">ทำเกมเสร็จแล้วใช่ไหม? เช็กให้ครบ แล้วกดปุ่มไปกรอกฟอร์มได้เลย</p>

          <div className="px-card checklist">
            <div className="progress" aria-label={`เช็กแล้ว ${count} จาก ${CHECKS.length}`}>
              <div style={{ width: `${(count / CHECKS.length) * 100}%` }} />
            </div>
            {CHECKS.map((c, i) => (
              <label key={c} className={`check ${done[i] ? 'on' : ''}`}>
                <input type="checkbox" checked={done[i]} onChange={() => toggle(i)} />
                <span className="box" aria-hidden="true">{done[i] ? <PixelIcon name="CHECK" /> : null}</span>
                {c}
              </label>
            ))}
          </div>

          <div className="submit-buttons">
            <a href={FORM_URL} target="_blank" rel="noopener noreferrer" className="px-btn px-btn-big" onClick={() => sfx.start()}>
              <PixelIcon name="PENCIL" size={3} />ไปกรอกฟอร์มส่งงาน
            </a>
            <button className="px-btn px-btn-alt" onClick={() => setEmbed(!embed)}>
              {embed ? 'ซ่อนฟอร์ม' : 'กรอกในหน้านี้'}
            </button>
          </div>
        </div>
      </div>

      {embed && (
        <div className="px-card form-embed">
          <iframe src={`${FORM_URL}?embedded=true`} title="แบบฟอร์มส่งผลงาน" loading="lazy">
            กำลังโหลด…
          </iframe>
          <p className="hint">ฟอร์มไม่ขึ้น? กดปุ่ม “ไปกรอกฟอร์มส่งงาน” ด้านบนแทนได้เลย</p>
        </div>
      )}
    </section>
  );
}
