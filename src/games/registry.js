// ─────────────────────────────────────────────────────────────
//  ★ รายการเกมทั้งหมด ★
//  อยากเพิ่มเกมใหม่: สร้างโฟลเดอร์ใน src/games/ แล้วเพิ่มอีก 1 ก้อน {…} ในลิสต์นี้
//  hidden: true = ไม่แสดงในเมนูเกม (แต่ยังเปิดผ่านลิงก์ #/games/<id> ได้)
//  card = สีการ์ดในหน้าเลือกเกม แยกโหมดมืด/สว่าง (accent = สีขอบ+ป้ายชื่อ, thumb = สีพื้นรูปเกม)
// ─────────────────────────────────────────────────────────────
import DinoMemory from './DinoMemory/DinoMemory.jsx';
import EggPop from './EggPop/EggPop.jsx';
import DinoJump from './DinoJump/DinoJump.jsx';
import FruitCatch from './FruitCatch/FruitCatch.jsx';
import WormRush from './WormRush/WormRush.jsx';
import RoadSmash from './RoadSmash/RoadSmash.jsx';
import CoinRun from './CoinRun/CoinRun.jsx';
import { lazy } from 'react';
import {
  DINO, DINO_HEAD, APPLE, FRUIT_PAL, STAR, STAR_PAL, WORM, WORM_PAL, TRUCK, TRUCK_PAL, GRASS_BLOCK, GRASS_BLOCK_PAL,
  COIN, COIN_PAL,
} from '../lib/sprites.js';
// เกม 3 มิติไฟล์ใหญ่ (มี three.js) → โหลดเฉพาะตอนกดเล่น
const BlockLand = lazy(() => import('./BlockLand/BlockLand.jsx'));

export const GAMES = [
  {
    id: 'dino-memory',
    title: 'Dino Memory',
    thai: 'ไดโนจับคู่การ์ด',
    desc: 'เปิดการ์ดทีละ 2 ใบ หาคู่ไดโนที่เหมือนกันให้ครบ ยิ่งเปิดน้อยครั้งยิ่งเก่ง!',
    level: 1,
    levelText: 'ง่าย',
    controls: 'คลิกหรือแตะการ์ดเพื่อเปิด (หรือกด Tab แล้ว Enter)',
    card: { dark: { accent: '#FFD45E', thumb: '#2C4C7A' }, light: { accent: '#FFC93C', thumb: '#CFEFFF' } },
    thumb: { rows: STAR, pal: STAR_PAL },
    component: DinoMemory,
  },
  {
    id: 'worm-rush',
    title: 'Worm Rush',
    thai: 'หนอนหิวโหย',
    desc: 'บังคับหนอนด้วยเมาส์ กินผลไม้ให้ตัวยาวที่สุด เก็บไอเทม ×2 แม่เหล็ก วิ่งเร็ว และโล่ ล่อให้หนอนตัวอื่นชนตัวเรา แต่อย่าเอาหัวไปชนใครเด็ดขาด!',
    level: 3,
    levelText: 'ท้าทาย',
    controls: 'ขยับเมาส์ / ลากนิ้ว = เลี้ยว · กดค้าง / Space = พุ่ง (ตัวจะสั้นลง) · ← → ก็เลี้ยวได้',
    card: { dark: { accent: '#8BEA7E', thumb: '#4A2350' }, light: { accent: '#7ED957', thumb: '#FFE3D6' } },
    thumb: { rows: WORM, pal: WORM_PAL },
    component: WormRush,
  },
  {
    id: 'dino-jump',
    title: 'Dino Jump',
    thai: 'ไดโนกระโดด',
    desc: 'พาไดโนวิ่งให้ไกลที่สุด กระโดดข้ามกระบองเพชร ระวังนกบิน และเก็บไข่ทองเป็นโบนัส!',
    level: 2,
    levelText: 'ปานกลาง',
    controls: 'กด Space / ↑ หรือแตะจอ = กระโดด (กดค้าง = กระโดดสูงขึ้น)',
    card: { dark: { accent: '#7FD8FF', thumb: '#4B2F86' }, light: { accent: '#4DA8FF', thumb: '#E3F4FF' } },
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
    card: { dark: { accent: '#FF8A7A', thumb: '#2F5A3A' }, light: { accent: '#FF8A6B', thumb: '#E6F7D9' } },
    thumb: { rows: APPLE, pal: FRUIT_PAL },
    component: FruitCatch,
    hidden: true, // ลบบรรทัดนี้ถ้าอยากให้กลับมาในเมนู
  },
  {
    id: 'road-smash',
    title: 'Road Smash',
    thai: 'ซิ่งชนซอมบี้',
    desc: 'ขับรถชนซอมบี้เก็บเงิน เอาไปแต่งรถ (เครื่องยนต์ ล้อ ถังน้ำมัน กันชนหนาม ไนตรัส ปืน) แล้วฝ่าไปให้ถึงเส้นชัยทั้ง 4 ด่าน!',
    level: 4,
    levelText: 'ยากสุด',
    controls: '↑ = เร่ง · ↓ = เบรก · ← → = เอียงรถตอนลอย · Space = ไนตรัส (มือถือ/เมาส์ กดปุ่มบนจอได้)',
    card: { dark: { accent: '#FF8A7A', thumb: '#1F4E5A' }, light: { accent: '#FF8A6B', thumb: '#D6F5EA' } },
    thumb: { rows: TRUCK, pal: TRUCK_PAL },
    component: RoadSmash,
  },
  {
    id: 'egg-pop',
    title: 'Egg Pop',
    thai: 'ไดโนโผล่จากไข่',
    desc: 'ไดโนโผล่ออกมาจากไข่ กดให้ทันใน 30 วินาที เจอไดโนทองได้โบนัส แต่อย่ากดระเบิดนะ!',
    level: 2,
    levelText: 'ปานกลาง',
    controls: 'คลิกหรือแตะไดโนที่โผล่มา (บนคอมกดเลข 1–9 ได้ เรียงแบบแป้นตัวเลข)',
    card: { dark: { accent: '#FF8FB1', thumb: '#5A2C4E' }, light: { accent: '#FF8FB1', thumb: '#FFE3EE' } },
    thumb: { rows: DINO_HEAD, pal: 'theme-dino' }, // dino colour follows dark/light mode
    component: EggPop,
  },
  {
    id: 'coin-run',
    title: 'Coin Run',
    thai: 'บล็อกบอยวิ่งเก็บเหรียญ',
    desc: 'พาบล็อกบอยวิ่งเก็บเหรียญ กระโดดข้ามเสาหินและบอลหนาม สไลด์ลอดบอลหนามที่ห้อยโซ่ ยิ่งวิ่งนานยิ่งเร็วขึ้นเรื่อยๆ!',
    level: 2,
    levelText: 'ปานกลาง',
    controls: 'Space / ↑ หรือแตะจอ = กระโดด (กดค้าง = สูงขึ้น) · ↓ / S หรือปุ่ม "สไลด์" มุมซ้ายล่าง = สไลด์ (กดลงตอนลอย = ดิ่งลงพื้น)',
    card: { dark: { accent: '#FFB347', thumb: '#3A2C6E' }, light: { accent: '#FFB238', thumb: '#FFF1CC' } },
    thumb: { rows: COIN[0], pal: COIN_PAL },
    component: CoinRun,
  },
  {
    id: 'block-land',
    title: 'Block Land 3D',
    thai: 'ดินแดนบล็อก 3 มิติ',
    desc: 'โลกบล็อกสามมิติ! ขุดดิน ตัดไม้ หาแร่ในถ้ำ คราฟต์เครื่องมือ สร้างบ้าน ปลูกข้าว เลี้ยงไก่ ระวังวุ้นม่วงตอนกลางคืน มีโหมดเอาชีวิตรอดและสร้างสรรค์ เซฟโลกไว้เล่นต่อได้',
    level: 3,
    levelText: 'ท้าทาย',
    controls: 'คลิกที่จอเพื่อเริ่ม · WASD = เดิน · เมาส์ = มอง · Space = กระโดด · Shift = วิ่ง · คลิกซ้ายค้าง = ขุด/ตี · คลิกขวา = วาง/ใช้/กิน · E = กระเป๋า+คราฟต์ · Esc = หยุด',
    card: { dark: { accent: '#9FD4FF', thumb: '#2A4A5E' }, light: { accent: '#4DA8FF', thumb: '#DDF1FF' } },
    thumb: { rows: GRASS_BLOCK, pal: GRASS_BLOCK_PAL },
    component: BlockLand,
    hidden: true, // ลบบรรทัดนี้ถ้าอยากให้กลับมาในเมนู
  },
];

export const findGame = (id) => GAMES.find((g) => g.id === id);
