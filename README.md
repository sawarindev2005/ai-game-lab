# 🦖 AI GAME LAB

เว็บไซต์สำหรับคลาส **"สร้างเกมด้วย AI"** ธีม retro pixel ไดโนเสาร์
มี 3 เมนู: **หน้าแรก** · **🎮 เกม** (เกมตัวอย่างให้น้องลองเล่น) · **🏆 ส่งผลงาน** (ลิงก์ไป Google Form)

ทำด้วย React + Vite, ภาพ pixel ทั้งหมดวาดด้วยโค้ด ไม่มีไฟล์รูป, เสียง 8-bit สร้างด้วย Web Audio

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

## ➕ เพิ่มเกมใหม่ (2 ขั้น)

1. สร้างโฟลเดอร์ใหม่ใน `src/games/` เช่น `src/games/MyGame/MyGame.jsx`
   ดูตัวอย่างได้จาก `src/games/DinoJump/DinoJump.jsx` (เกมคือ `<canvas>` + `useEffect` ที่วน loop วาดภาพ)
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
  color: '#FFD45E',         // สีพื้นหลังรูปการ์ด
  thumb: { rows: DINO.walk1, pal: DINO_PALETTES.yellow }, // รูปบนการ์ด (sprite จาก src/lib/sprites.js)
  component: MyGame,
},
```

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
| `src/styles/global.css` | สีและสไตล์ทั้งเว็บ (สีหลักอยู่บนสุดใน `:root`) |
