# 🦖 AI GAME LAB

เว็บไซต์สำหรับคลาส **"สร้างเกมด้วย AI"** ธีม retro pixel ไดโนเสาร์
มี 3 เมนู: **หน้าแรก** · **🎮 เกม** (เกมตัวอย่างให้น้องลองเล่น) · **🏆 ส่งผลงาน** (ลิงก์ไป Google Form)

ทำด้วย React + Vite, ภาพ pixel ทั้งหมดวาดด้วยโค้ด ไม่มีไฟล์รูป, เสียง 8-bit สร้างด้วย Web Audio

**เว็บจริง:** https://aigamelab-th.vercel.app

## รันบนเครื่อง

```powershell
npm install
npm run dev
```
แล้วเปิด http://localhost:5173

## สร้างไฟล์ขึ้นเว็บจริง

```powershell
npm run build
```
ได้โฟลเดอร์ `dist/` เอาไปวางที่ไหนก็ได้ เช่น
- **Netlify Drop**: ลากโฟลเดอร์ `dist` ไปวางที่ https://app.netlify.com/drop
- **Vercel / GitHub Pages**: ใช้ `dist` เป็นโฟลเดอร์ output

(เว็บใช้ลิงก์แบบ `#/games` จึงไม่ต้องตั้งค่า server เพิ่ม)

## ขึ้นเว็บบน Vercel

เว็บจริงอยู่ที่ **https://aigamelab-th.vercel.app** (project `ai-game-lab` ใน Vercel, preset Vite, output `dist`)

- Vercel ต่อกับ repo นี้บน GitHub อยู่แล้ว **push ขึ้น branch `main` = เว็บอัปเดตเอง** ภายในไม่ถึงนาที
- ⚠️ **commit จากบัญชีอื่นที่ไม่ใช่เจ้าของ Vercel จะไม่ deploy เอง** (ข้อจำกัดของแพ็กเกจฟรี Hobby)
  ถ้าเพื่อนร่วมทีม push มาแล้วเว็บยังเป็นแบบเก่า ทำอย่างใดอย่างหนึ่ง:
  1. เข้า Vercel → project `ai-game-lab` → **Deployments** → ปุ่ม `⋯` → **Create Deployment** → พิมพ์ `main` → **Deploy to Production**
  2. หรือให้เจ้าของ project push commit ตามอีก 1 ครั้ง Vercel จะ deploy `main` ทั้งหมดรวมงานของเพื่อนด้วย
- เช็กว่าเว็บเป็นตัวล่าสุดไหม: ดูหน้า **Deployments** ว่ารายการบนสุดตรงกับ commit ล่าสุดบน GitHub

## ไอคอน: ใช้พิกเซล ไม่ใช้อิโมจิ

เว็บนี้ไม่ใช้อิโมจิ ใช้ไอคอนพิกเซลที่วาดด้วยโค้ดแทน ให้เข้ากับธีม (ดูทั้งหมดใน `src/lib/icons.js`)

- ในหน้าเว็บ/ปุ่ม: `<PixelIcon name="PLAY" />` (`src/components/PixelIcon.jsx`) ไอคอนมีสีในตัว มีขอบเข้มรอบรูป
- ในเกมแบบ canvas: `iconLabel(ctx, ICONS.PLAY, 'เล่น', x, y)` (`src/games/shared.js`)
- อยากได้ไอคอนใหม่: เพิ่มใน `ICONS` ด้วย `make([แถวตัวอักษร], { ตัวอักษร: สี })` ขอบสีเข้มจะใส่ให้เอง

## ➕ เพิ่มเกมใหม่ (2 ขั้น)

1. สร้างโฟลเดอร์ใหม่ใน `src/games/` เช่น `src/games/MyGame/MyGame.jsx`
   ตัวอย่างที่อ่านง่ายสุด: `src/games/DinoMemory/` (เกมจากปุ่ม HTML ธรรมดา + ไฟล์ .css)
   ตัวอย่างเกมแบบวาดบน `<canvas>`: `src/games/DinoJump/DinoJump.jsx`
2. เปิด `src/games/registry.js` แล้วเพิ่มอีก 1 ก้อนในลิสต์ `GAMES`:

```js
import MyGame from './MyGame/MyGame.jsx';
// ...
{
  id: 'my-game',            // ใช้ในลิงก์ #/games/my-game
  title: 'My Game',
  thai: 'เกมของฉัน',
  desc: 'อธิบายเกมสั้นๆ',
  level: 1,                 // 1–4 ความยาก
  levelText: 'ง่ายสุด',
  controls: 'บอกวิธีเล่น',
  card: {                   // สีการ์ดในหน้าเลือกเกม (ไม่ใส่ก็ได้ จะได้สีม่วงกลางๆ)
    dark:  { accent: '#FFD45E', thumb: '#2C4C7A' },  // accent = สีขอบ+ป้ายชื่อ, thumb = พื้นรูปเกม
    light: { accent: '#FFC93C', thumb: '#CFEFFF' },
  },
  thumb: { rows: DINO.walk1, pal: DINO_PALETTES.yellow }, // รูปบนการ์ด (sprite จาก src/lib/sprites.js)
  component: MyGame,
  // hidden: true,          // ใส่บรรทัดนี้ = ซ่อนจากเมนู (ยังเปิดผ่านลิงก์ได้)
},
```

ตอนนี้เมนูมี **ไดโนจับคู่การ์ด** และ **ไดโนโผล่จากไข่**
ส่วน Dino Jump กับ Fruit Catch ซ่อนไว้ (`hidden: true`) ลบบรรทัดนั้นใน `registry.js` ก็กลับมาในเมนู

> อยากเอาเกม .html ของน้องมาโชว์: วางไฟล์ไว้ใน `public/student-games/ชื่อเกม.html`
> แล้วทำ component เล็กๆ ที่แสดง `<iframe src="./student-games/ชื่อเกม.html" />` ได้เลย

## ไฟล์สำคัญ

| ไฟล์ | ทำอะไร |
| --- | --- |
| `src/pages/Home.jsx` | หน้าแรก (ไดโนกดได้, ข้อความที่ไดโนพูด อยู่ใน `SAYINGS`) |
| `src/pages/Games.jsx` | หน้ารวมเกม |
| `src/pages/Submit.jsx` | หน้าส่งผลงาน + ลิงก์ฟอร์ม (`FORM_URL`) และ checklist (`CHECKS`) |
| `src/games/registry.js` | รายการเกมทั้งหมด |
| `src/lib/sprites.js` | ภาพ pixel ทั้งหมด (ตัวอักษร 1 ตัว = 1 pixel) |
| `src/lib/sound.js` | เสียงเอฟเฟกต์ |
| `src/styles/global.css` | สีและสไตล์ทั้งเว็บ: ชุดสี **มืด** (`data-theme='dark'`) และ **สว่าง** (`data-theme='light'`) อยู่บนสุดของไฟล์ |
| `src/lib/theme.js` | ปุ่มสลับ มืด/สว่าง (เปิดครั้งแรก = มืด, จำโหมดที่เลือกไว้) และสีไดโน/ภูเขา/พระอาทิตย์ของแต่ละโหมด |
| `src/games/shared.js` | สีในเกมของแต่ละโหมด (`GAME_THEMES`) |

## 🌙 / ☀️ โหมดมืด–สว่าง

ปุ่มมุมขวาบนสลับระหว่าง **มืด** (Sunset Purple) และ **สว่าง** (Sunny Meadow) ทั้งเว็บและในเกม
อยากปรับสีโหมดไหน แก้ที่ `global.css` (หน้าเว็บ), `theme.js` (ภาพ pixel) และ `games/shared.js` (ในเกม)
