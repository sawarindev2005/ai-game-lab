// ─────────────────────────────────────────────────────────────
//  ★ รายการเกมทั้งหมด ★
//  อยากเพิ่มเกมใหม่: สร้างโฟลเดอร์ใน src/games/ แล้วเพิ่มอีก 1 ก้อน {…} ในลิสต์นี้
// ─────────────────────────────────────────────────────────────
import DinoJump from './DinoJump/DinoJump.jsx';
import FruitCatch from './FruitCatch/FruitCatch.jsx';
import WormRush from './WormRush/WormRush.jsx';
import RoadSmash from './RoadSmash/RoadSmash.jsx';
import { lazy } from 'react';
// เกม 3 มิติไฟล์ใหญ่ (มี three.js) → โหลดเฉพาะตอนกดเล่น
const BlockLand = lazy(() => import('./BlockLand/BlockLand.jsx'));
import { DINO, DINO_PALETTES, APPLE, FRUIT_PAL, WORM, WORM_PAL, TRUCK, TRUCK_PAL, GRASS_BLOCK, GRASS_BLOCK_PAL } from '../lib/sprites.js';

export const GAMES = [
  {
    id: 'dino-jump',
    title: 'Dino Jump',
    thai: 'ไดโนกระโดด',
    desc: 'พาไดโนวิ่งให้ไกลที่สุด กระโดดข้ามกระบองเพชร ระวังนกบิน และเก็บไข่ทองเป็นโบนัส!',
    level: 2,
    levelText: 'ปานกลาง',
    controls: 'กด Space / ↑ หรือแตะจอ = กระโดด (กดค้าง = กระโดดสูงขึ้น)',
    color: '#7FD8FF',
    thumb: { rows: DINO.jump, pal: DINO_PALETTES.green },
    component: DinoJump,
  },
  {
    id: 'fruit-catch',
    title: 'Fruit Catch',
    thai: 'ไดโนเก็บผลไม้',
    desc: 'ขยับไดโนรับผลไม้ที่ตกลงมา เก็บติดกันได้คอมโบ แต่อย่ารับอุกกาบาตนะ!',
    level: 3,
    levelText: 'ท้าทาย',
    controls: 'กด ← → (หรือ A / D) หรือลากนิ้ว/เมาส์บนจอ = ขยับไดโน',
    color: '#FF8FB1',
    thumb: { rows: APPLE, pal: FRUIT_PAL },
    component: FruitCatch,
  },
  {
    id: 'worm-rush',
    title: 'Worm Rush',
    thai: 'หนอนหิวโหย',
    desc: 'บังคับหนอนด้วยเมาส์ กินอาหารให้ตัวยาวที่สุด ล่อให้หนอนตัวอื่นชนตัวเรา แต่อย่าเอาหัวไปชนใครเด็ดขาด!',
    level: 3,
    levelText: 'ท้าทาย',
    controls: 'ขยับเมาส์ / ลากนิ้ว = เลี้ยว · กดค้าง / Space = พุ่ง (ตัวจะสั้นลง) · ← → ก็เลี้ยวได้',
    color: '#C9E9B8',
    thumb: { rows: WORM, pal: WORM_PAL },
    component: WormRush,
  },
  {
    id: 'road-smash',
    title: 'Road Smash',
    thai: 'ซิ่งชนซอมบี้',
    desc: 'ขับรถชนซอมบี้เก็บเงิน เอาไปแต่งรถ (เครื่องยนต์ ล้อ ถังน้ำมัน กันชนหนาม ไนตรัส ปืน) แล้วฝ่าไปให้ถึงเส้นชัยทั้ง 4 ด่าน!',
    level: 4,
    levelText: 'ยากสุด',
    controls: '↑ = เร่ง · ↓ = เบรก · ← → = เอียงรถตอนลอย · Space = ไนตรัส (มือถือ/เมาส์ กดปุ่มบนจอได้)',
    color: '#FFB35E',
    thumb: { rows: TRUCK, pal: TRUCK_PAL },
    component: RoadSmash,
  },
  {
    id: 'block-land',
    title: 'Block Land 3D',
    thai: 'ดินแดนบล็อก 3 มิติ',
    desc: 'โลกบล็อกสามมิติ! ขุดดิน ตัดไม้ หาแร่ในถ้ำ คราฟต์เครื่องมือ สร้างบ้าน ปลูกข้าว เลี้ยงไก่ ระวังวุ้นม่วงตอนกลางคืน มีโหมดเอาชีวิตรอดและสร้างสรรค์ เซฟโลกไว้เล่นต่อได้',
    level: 3,
    levelText: 'ท้าทาย',
    controls: 'คลิกที่จอเพื่อเริ่ม · WASD = เดิน · เมาส์ = มอง · Space = กระโดด · Shift = วิ่ง · คลิกซ้ายค้าง = ขุด/ตี · คลิกขวา = วาง/ใช้/กิน · E = กระเป๋า+คราฟต์ · Esc = หยุด',
    color: '#9FD4FF',
    thumb: { rows: GRASS_BLOCK, pal: GRASS_BLOCK_PAL },
    component: BlockLand,
  },
];

export const findGame = (id) => GAMES.find((g) => g.id === id);
