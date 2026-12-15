// ─────────────────────────────────────────────────────────────
//  ★ รายการเกมทั้งหมด ★
//  อยากเพิ่มเกมใหม่: สร้างโฟลเดอร์ใน src/games/ แล้วเพิ่มอีก 1 ก้อน {…} ในลิสต์นี้
//  hidden: true = ไม่แสดงในเมนูเกม (แต่ยังเปิดผ่านลิงก์ #/games/<id> ได้)
// ─────────────────────────────────────────────────────────────
import DinoMemory from './DinoMemory/DinoMemory.jsx';
import EggPop from './EggPop/EggPop.jsx';
import DinoJump from './DinoJump/DinoJump.jsx';
import FruitCatch from './FruitCatch/FruitCatch.jsx';
import { DINO, DINO_HEAD, APPLE, FRUIT_PAL, STAR, STAR_PAL } from '../lib/sprites.js';

export const GAMES = [
  {
    id: 'dino-memory',
    title: 'Dino Memory',
    thai: 'ไดโนจับคู่การ์ด',
    desc: 'เปิดการ์ดทีละ 2 ใบ หาคู่ไดโนที่เหมือนกันให้ครบ ยิ่งเปิดน้อยครั้งยิ่งเก่ง!',
    level: 1,
    levelText: 'ง่าย',
    controls: 'คลิกหรือแตะการ์ดเพื่อเปิด (หรือกด Tab แล้ว Enter)',
    thumb: { rows: STAR, pal: STAR_PAL },
    component: DinoMemory,
  },
  {
    id: 'egg-pop',
    title: 'Egg Pop',
    thai: 'ไดโนโผล่จากไข่',
    desc: 'ไดโนโผล่ออกมาจากไข่ กดให้ทันใน 30 วินาที เจอไดโนทองได้โบนัส แต่อย่ากดระเบิดนะ!',
    level: 2,
    levelText: 'ปานกลาง',
    controls: 'คลิกหรือแตะไดโนที่โผล่มา (บนคอมกดเลข 1–9 ได้ เรียงแบบแป้นตัวเลข)',
    thumb: { rows: DINO_HEAD, pal: 'theme-dino' }, // dino colour follows dark/light mode
    component: EggPop,
  },
  {
    id: 'dino-jump',
    title: 'Dino Jump',
    thai: 'ไดโนกระโดด',
    desc: 'พาไดโนวิ่งให้ไกลที่สุด กระโดดข้ามกระบองเพชร ระวังนกบิน และเก็บไข่ทองเป็นโบนัส!',
    level: 2,
    levelText: 'ปานกลาง',
    controls: 'กด Space / ↑ หรือแตะจอ = กระโดด (กดค้าง = กระโดดสูงขึ้น)',
    thumb: { rows: DINO.jump, pal: 'theme-dino' },
    component: DinoJump,
    hidden: true, // ลบบรรทัดนี้ถ้าอยากให้กลับมาในเมนู
  },
  {
    id: 'fruit-catch',
    title: 'Fruit Catch',
    thai: 'ไดโนเก็บผลไม้',
    desc: 'ขยับไดโนรับผลไม้ที่ตกลงมา เก็บติดกันได้คอมโบ แต่อย่ารับอุกกาบาตนะ!',
    level: 3,
    levelText: 'ท้าทาย',
    controls: 'กด ← → (หรือ A / D) หรือลากนิ้ว/เมาส์บนจอ = ขยับไดโน',
    thumb: { rows: APPLE, pal: FRUIT_PAL },
    component: FruitCatch,
    hidden: true, // ลบบรรทัดนี้ถ้าอยากให้กลับมาในเมนู
  },
];

export const findGame = (id) => GAMES.find((g) => g.id === id);
