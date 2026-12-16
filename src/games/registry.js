// ─────────────────────────────────────────────────────────────
//  ★ รายการเกมทั้งหมด ★
//  อยากเพิ่มเกมใหม่: สร้างโฟลเดอร์ใน src/games/ แล้วเพิ่มอีก 1 ก้อน {…} ในลิสต์นี้
//  hidden: true = ไม่แสดงในเมนูเกม (แต่ยังเปิดผ่านลิงก์ #/games/<id> ได้)
//  card = สีการ์ดในหน้าเลือกเกม แยกโหมดมืด/สว่าง (accent = สีขอบ+ป้ายชื่อ, thumb = สีพื้นรูปเกม)
//  thumb.extras = รูปเล็กๆ ตกแต่งรอบรูปหลัก { rows, pal, scale, x: '15%', y: 60, anim: 'float'|'spin'|'wobble'|'twinkle', delay, rot }
//  thumb.slash = true → มีเส้นฟันพาดรูปหลัก · isNew: true = ติดป้าย "ใหม่!"
// ─────────────────────────────────────────────────────────────
import DinoMemory from './DinoMemory/DinoMemory.jsx';
import EggPop from './EggPop/EggPop.jsx';
import DinoJump from './DinoJump/DinoJump.jsx';
import FruitCatch from './FruitCatch/FruitCatch.jsx';
import WormRush from './WormRush/WormRush.jsx';
import RoadSmash from './RoadSmash/RoadSmash.jsx';
import CoinRun from './CoinRun/CoinRun.jsx';
import FruitChop from './FruitChop/FruitChop.jsx';
import GemSwap from './GemSwap/GemSwap.jsx';
import Jigsaw from './Jigsaw/Jigsaw.jsx';
import { lazy } from 'react';
import {
  DINO, DINO_HEAD, APPLE, FRUIT_PAL, STAR, STAR_PAL, WORM, WORM_PAL, TRUCK, TRUCK_PAL, GRASS_BLOCK, GRASS_BLOCK_PAL,
  COIN, COIN_PAL, GRAPE, GEM, GEM_PAL, GEM_PALS, BANANA, BOMB, BOMB_PAL, PUZZLE, PUZZLE_PALS,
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
    thumb: {
      rows: COIN[0], pal: COIN_PAL,
      extras: [
        { rows: COIN[0], pal: COIN_PAL, scale: 4, x: '13%', y: 56, anim: 'spin' },
        { rows: COIN[0], pal: COIN_PAL, scale: 3, x: '79%', y: 62, anim: 'spin', delay: '0.4s' },
        { rows: COIN[0], pal: COIN_PAL, scale: 3, x: '22%', y: 124, anim: 'spin', delay: '0.8s' },
        { rows: STAR, pal: STAR_PAL, scale: 2, x: '72%', y: 120, anim: 'twinkle' },
      ],
    },
    isNew: true,
    component: CoinRun,
  },
  {
    id: 'fruit-chop',
    title: 'Fruit Chop',
    thai: 'ฟันผลไม้',
    desc: 'ผลไม้ลอยขึ้นมา! ลากเมาส์หรือนิ้วฟันให้ขาดครึ่ง ฟันหลายลูกในครั้งเดียวได้คอมโบ ระวังระเบิดกับก้อนหิน และอย่าปล่อยให้ผลไม้หล่นพื้น!',
    level: 2,
    levelText: 'ปานกลาง',
    controls: 'กดค้างแล้วลากเมาส์ / ลากนิ้ว ผ่านผลไม้ = ฟัน · ฟันระเบิด = เสียหัวใจ · ฟันหิน = เสียคะแนน',
    card: { dark: { accent: '#FF8FB1', thumb: '#2F5A3A' }, light: { accent: '#FF8FB1', thumb: '#E6F7D9' } },
    thumb: {
      rows: GRAPE, pal: FRUIT_PAL, slash: true,
      extras: [
        { rows: APPLE, pal: FRUIT_PAL, scale: 5, x: '12%', y: 58, anim: 'float', delay: '0.3s', rot: '-12deg' },
        { rows: BANANA, pal: FRUIT_PAL, scale: 5, x: '76%', y: 66, anim: 'float', delay: '0.7s', rot: '18deg' },
        { rows: BOMB, pal: BOMB_PAL, scale: 3, x: '20%', y: 122, anim: 'wobble' },
      ],
    },
    isNew: true,
    component: FruitChop,
  },
  {
    id: 'gem-swap',
    title: 'Gem Swap',
    thai: 'เลื่อนสลับเรียง 3',
    desc: 'ลากอัญมณีสลับกับช่องข้างๆ ให้เรียงสีเดียวกัน 3 อันขึ้นไป เรียง 4 ได้ตัวล้างแถว เรียงรูป L/T ได้ระเบิด เรียง 5 ได้ลูกสายรุ้ง! มี 25 ตา เก็บให้ได้ 3 ดาว',
    level: 1,
    levelText: 'ง่าย',
    controls: 'ลากอัญมณีไปทางช่องข้างๆ = สลับ (หรือคลิก/แตะทีละ 2 ช่องที่อยู่ติดกัน) · เฉยนาน 6 วินาทีจะมีใบ้',
    card: { dark: { accent: '#CDB6FF', thumb: '#3A2C6E' }, light: { accent: '#B79CFF', thumb: '#F1EAFF' } },
    thumb: {
      rows: GEM, pal: GEM_PAL,
      extras: [
        { rows: GEM, pal: GEM_PALS.blue, scale: 4, x: '10%', y: 54, anim: 'float', delay: '0.2s' },
        { rows: GEM, pal: GEM_PALS.green, scale: 4, x: '77%', y: 58, anim: 'float', delay: '0.6s' },
        { rows: GEM, pal: GEM_PALS.pink, scale: 3, x: '20%', y: 122, anim: 'float', delay: '1s' },
        { rows: GEM, pal: GEM_PALS.orange, scale: 3, x: '70%', y: 120, anim: 'float', delay: '1.3s' },
        { rows: STAR, pal: STAR_PAL, scale: 2, x: '62%', y: 36, anim: 'twinkle' },
      ],
    },
    isNew: true,
    component: GemSwap,
  },
  {
    id: 'jigsaw',
    title: 'Jigsaw',
    thai: 'ต่อจิ๊กซอว์',
    desc: 'เลือกภาพ (ไดโนในทุ่งหญ้า อวกาศ ปิกนิกผลไม้) และความยาก 5 ระดับ ตั้งแต่ 3×3 ถึง 8×8 สุดโหด (ชิ้นส่วนหมุนมา!) แล้วลากชิ้นส่วนไปต่อให้เป็นภาพ ใช้เวลาให้น้อยที่สุด!',
    level: 1,
    levelText: 'ง่าย',
    controls: 'ลากชิ้นส่วนไปวางบนกระดาน (วางใกล้ที่ถูกจะดูดเข้าเอง) · กดค้างปุ่ม "ดูภาพ" = ดูภาพเต็ม · ระดับสุดโหด: แตะชิ้น = หมุน 90°',
    card: { dark: { accent: '#7FD8FF', thumb: '#2C4C7A' }, light: { accent: '#4DA8FF', thumb: '#E3F4FF' } },
    thumb: {
      rows: DINO.walk1, pal: 'theme-dino',
      extras: [
        { rows: PUZZLE, pal: PUZZLE_PALS.blue, scale: 4, x: '9%', y: 54, anim: 'wobble' },
        { rows: PUZZLE, pal: PUZZLE_PALS.pink, scale: 4, x: '77%', y: 62, anim: 'float', delay: '0.5s', rot: '15deg' },
        { rows: PUZZLE, pal: PUZZLE_PALS.yellow, scale: 3, x: '73%', y: 126, anim: 'wobble', delay: '0.4s' },
      ],
    },
    isNew: true,
    component: Jigsaw,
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
