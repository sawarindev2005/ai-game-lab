import { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { HEART, HEART_PAL, HEART_EMPTY_PAL, drawSprite } from '../../lib/sprites.js';
import { sfx, beep, noise } from '../../lib/sound.js';
import { setupCanvas, text, panel, rand, toGame, iconLabel, THAI_FONT, INK } from '../shared.js';
import { ICONS } from '../../lib/icons.js';
import {
  WX, WY, WZ, CS, SEA, INFO, RECIPES, CREATIVE_ITEMS, buildAtlas, generateWorld, World, buildChunk, chunkKey, idx, tileUV, growTree,
  ATLAS_COLS, TS,
  AIR, GRASS, DIRT, LEAVES, TALLGRASS, FARMLAND, DOOR_B, DOOR_T, TORCH, BED, SAPLING, WHEAT0, WHEAT2, WHEAT3, WATER, BEDROCK,
  SEEDS, WHEAT, APPLE, EGG, JELLY, DOOR, HOE, PLANKS, STONE, GLASS, STONEBRICK, PINK,
} from './world.js';

// ─────────────────────────────────────────────────────────────
//  BLOCK LAND 3D: โลกบล็อกสามมิติ ขุด สร้าง ปลูก เอาตัวรอด!
// ─────────────────────────────────────────────────────────────
const W = 800; // ขนาดหน้าจอ UI (หน่วยเดียวกับเกมอื่นในเว็บ)
const H = 500;
const GRAV = 28;
const JUMP_V = 8.6;
const WALK = 4.3;
const SPRINT = 5.8;
const HW = 0.3; // ครึ่งความกว้างตัวผู้เล่น
const PH = 1.8; // ความสูงตัว
const EYE = 1.62;
const REACH = 5;
const DAY_LEN = 480; // 1 วัน = 8 นาที
const SAVE_KEY = 'agl-blockland3d-save';
const NCX = WX / CS;
const NCZ = WZ / CS;

const VERT = /* glsl */ `
  attribute float shade; attribute float sky; attribute float torch;
  varying vec2 vUv; varying float vShade; varying float vSky; varying float vTorch; varying float vDist;
  void main() {
    vUv = uv; vShade = shade; vSky = sky; vTorch = torch;
    vec4 mv = modelViewMatrix * vec4(position, 1.0);
    vDist = length(mv.xyz);
    gl_Position = projectionMatrix * mv;
  }`;
const FRAG = /* glsl */ `
  uniform sampler2D map; uniform float daylight; uniform vec3 fogColor; uniform float fogNear; uniform float fogFar; uniform float opacity;
  varying vec2 vUv; varying float vShade; varying float vSky; varying float vTorch; varying float vDist;
  void main() {
    vec4 t = texture2D(map, vUv);
    if (t.a < 0.5) discard;
    float s = vSky * daylight;
    float l = max(s, vTorch);
    vec3 c = t.rgb * vShade * (0.05 + 0.95 * l);
    c += t.rgb * vec3(0.35, 0.18, 0.0) * vTorch * (1.0 - s);
    float f = smoothstep(fogNear, fogFar, vDist);
    gl_FragColor = vec4(mix(c, fogColor, f), opacity);
  }`;

const mix = (a, b, t) => a + (b - a) * t;
const mixRGB = (a, b, t) => a.map((v, i) => mix(v, b[i], Math.max(0, Math.min(1, t))));

const readSave = () => {
  try {
    const s = JSON.parse(localStorage.getItem(SAVE_KEY));
    if (s && s.v === 2 && typeof s.seed === 'number') return s;
  } catch { /* ignore */ }
  return null;
};

export default function BlockLand() {
  const wrapRef = useRef(null);
  const glRef = useRef(null);
  const uiRef = useRef(null);

  useEffect(() => {
    const wrap = wrapRef.current;
    const ui = uiRef.current;
    const ctx = setupCanvas(ui, W, H);

    // ── three.js ──
    const renderer = new THREE.WebGLRenderer({ canvas: glRef.current, antialias: false, powerPreference: 'high-performance' });
    renderer.setPixelRatio(Math.min(2, window.devicePixelRatio || 1));
    const scene = new THREE.Scene();
    scene.background = new THREE.Color();
    const camera = new THREE.PerspectiveCamera(72, W / H, 0.05, 400);
    camera.rotation.order = 'YXZ';
    const resize = () => {
      const w = wrap.clientWidth, h = wrap.clientHeight;
      if (!w || !h) return;
      renderer.setSize(w, h, false);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
    };
    const ro = new ResizeObserver(resize);
    ro.observe(wrap);
    resize();

    const atlasCanvas = buildAtlas();
    const atlas = new THREE.CanvasTexture(atlasCanvas);
    atlas.magFilter = THREE.NearestFilter;
    atlas.minFilter = THREE.NearestFilter;
    atlas.generateMipmaps = false;
    const uniforms = {
      map: { value: atlas }, daylight: { value: 1 }, fogColor: { value: new THREE.Vector3(0.6, 0.8, 1) },
      fogNear: { value: 45 }, fogFar: { value: 95 }, opacity: { value: 1 },
    };
    const solidMat = new THREE.ShaderMaterial({ uniforms, vertexShader: VERT, fragmentShader: FRAG, side: THREE.DoubleSide });
    const waterMat = new THREE.ShaderMaterial({
      uniforms: { ...uniforms, opacity: { value: 0.72 } }, vertexShader: VERT, fragmentShader: FRAG,
      side: THREE.DoubleSide, transparent: true, depthWrite: false,
    });

    // สีเฉลี่ยของแต่ละลาย (ใช้กับเศษบล็อก)
    const atlasPx = atlasCanvas.getContext('2d').getImageData(0, 0, atlasCanvas.width, atlasCanvas.height).data;
    const avgColor = {};
    const tileColor = (t) => {
      if (avgColor[t]) return avgColor[t];
      let r = 0, gg = 0, b = 0, n = 0;
      const ox = (t % ATLAS_COLS) * TS, oy = Math.floor(t / ATLAS_COLS) * TS;
      for (let y = 0; y < TS; y++) for (let x = 0; x < TS; x++) {
        const i = ((oy + y) * atlasCanvas.width + ox + x) * 4;
        if (atlasPx[i + 3] < 128) continue;
        r += atlasPx[i]; gg += atlasPx[i + 1]; b += atlasPx[i + 2]; n++;
      }
      return (avgColor[t] = n ? new THREE.Color().setRGB(r / n / 255, gg / n / 255, b / n / 255, THREE.SRGBColorSpace) : new THREE.Color(0xffffff));
    };

    // ไอคอนในกระเป๋า (บล็อกวาดแบบ 3 มิติเอียงๆ)
    const icons = {};
    const iconOf = (id) => {
      if (icons[id]) return icons[id];
      const inf = INFO[id];
      const c = document.createElement('canvas');
      c.width = 32;
      c.height = 32;
      const ic = c.getContext('2d');
      ic.imageSmoothingEnabled = false;
      const tsx = (t) => [(t % ATLAS_COLS) * TS, Math.floor(t / ATLAS_COLS) * TS];
      if (inf.tex && inf.shape === 'cube') {
        const face = (t, a, b, cc, d, e, f, dark) => {
          const [sx, sy] = tsx(t);
          ic.setTransform(a, b, cc, d, e, f);
          ic.drawImage(atlasCanvas, sx, sy, TS, TS, 0, 0, TS, TS);
          if (dark) { ic.fillStyle = `rgba(0,0,0,${dark})`; ic.fillRect(0, 0, TS, TS); }
        };
        face(inf.tex[2], 0.875, -0.4375, 0.875, 0.4375, 2, 9, 0);
        face(inf.tex[1], 0.875, 0.4375, 0, 0.875, 2, 9, 0.2);
        face(inf.tex[4], 0.875, -0.4375, 0, 0.875, 16, 16, 0.38);
      } else {
        const t = inf.icon ?? inf.tex[0];
        const [sx, sy] = tsx(t);
        ic.drawImage(atlasCanvas, sx, sy, TS, TS, 2, 2, 28, 28);
      }
      return (icons[id] = c);
    };
    const drawIcon = (id, x, y, size) => ctx.drawImage(iconOf(id), x, y, size, size);

    // กรอบบล็อกที่เล็ง + รอยแตก
    const highlight = new THREE.LineSegments(
      new THREE.EdgesGeometry(new THREE.BoxGeometry(1.004, 1.004, 1.004)),
      new THREE.LineBasicMaterial({ color: 0x000000, transparent: true, opacity: 0.55 }),
    );
    highlight.visible = false;
    scene.add(highlight);
    const crackCanvas = document.createElement('canvas');
    crackCanvas.width = 16;
    crackCanvas.height = 16;
    const crackTex = new THREE.CanvasTexture(crackCanvas);
    crackTex.magFilter = THREE.NearestFilter;
    crackTex.minFilter = THREE.NearestFilter;
    const crack = new THREE.Mesh(
      new THREE.BoxGeometry(1.006, 1.006, 1.006),
      new THREE.MeshBasicMaterial({ map: crackTex, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -1 }),
    );
    crack.visible = false;
    scene.add(crack);
    let crackStage = -1;
    const drawCrack = (stage) => {
      if (stage === crackStage) return;
      crackStage = stage;
      const cc = crackCanvas.getContext('2d');
      cc.clearRect(0, 0, 16, 16);
      cc.fillStyle = 'rgba(0,0,0,0.7)';
      let x = 8, y = 8;
      const r = mulberry(7);
      for (let i = 0; i < stage * 9; i++) {
        cc.fillRect(x, y, 1, 1);
        x = (x + Math.floor(r() * 3) - 1 + 16) % 16;
        y = (y + Math.floor(r() * 3) - 1 + 16) % 16;
        if (i % 9 === 8) { x = Math.floor(r() * 16); y = Math.floor(r() * 16); }
      }
      crackTex.needsUpdate = true;
    };

    // ดวงอาทิตย์ ดวงจันทร์ ก้อนเมฆ
    const sun = new THREE.Mesh(new THREE.PlaneGeometry(18, 18), new THREE.MeshBasicMaterial({ color: 0xfff1a0 }));
    const moon = new THREE.Mesh(new THREE.PlaneGeometry(12, 12), new THREE.MeshBasicMaterial({ color: 0xe8ecff }));
    scene.add(sun, moon);
    const cloudMat = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.85, depthWrite: false });
    const clouds = new THREE.Group();
    const crng = mulberry(99);
    for (let i = 0; i < 26; i++) {
      const m = new THREE.Mesh(new THREE.BoxGeometry(6 + crng() * 14, 1.5, 4 + crng() * 10), cloudMat);
      m.position.set(crng() * (WX + 120) - 60, WY + 14 + crng() * 4, crng() * (WZ + 120) - 60);
      clouds.add(m);
    }
    scene.add(clouds);

    // ── ของต่างๆ ในเกม ──
    let world = null;
    let g = null;
    let seed = 0;
    let changes = new Map();
    const chunkMeshes = new Map();
    const dirty = new Set();
    const entityMats = []; // [{ mat, base }] ให้สีมืดลงตอนกลางคืน
    const tintMat = (hexColor, extra = {}) => {
      const mat = new THREE.MeshBasicMaterial({ color: hexColor, ...extra });
      entityMats.push({ mat, base: mat.color.clone() });
      return mat;
    };
    // วัสดุมาตรฐานของ three.js ต้องบอกว่าลายเป็นสี sRGB (shader ของบล็อกใช้ค่าสีตรงๆ อยู่แล้ว)
    const atlasSRGB = atlas.clone();
    atlasSRGB.colorSpace = THREE.SRGBColorSpace;
    atlasSRGB.needsUpdate = true;
    const dropMat = tintMat(0xffffff, { map: atlasSRGB, alphaTest: 0.5, side: THREE.DoubleSide });
    const particleGeo = new THREE.BoxGeometry(0.12, 0.12, 0.12);
    const particleMats = new Map();

    const markDirty = (x, z) => {
      const cx = Math.floor(x / CS), cz = Math.floor(z / CS);
      if (cx >= 0 && cz >= 0 && cx < NCX && cz < NCZ) dirty.add(chunkKey(cx, cz));
    };
    const buildMesh = (key) => {
      const cx = key % 100, cz = Math.floor(key / 100);
      const { solid, water } = buildChunk(world, cx, cz);
      const old = chunkMeshes.get(key);
      if (old) {
        for (const m of [old.solid, old.water]) { scene.remove(m); m.geometry.dispose(); }
      }
      const make = (buf, mat) => {
        const geo = new THREE.BufferGeometry();
        geo.setAttribute('position', new THREE.Float32BufferAttribute(buf.pos, 3));
        geo.setAttribute('uv', new THREE.Float32BufferAttribute(buf.uv, 2));
        geo.setAttribute('shade', new THREE.Float32BufferAttribute(buf.shade, 1));
        geo.setAttribute('sky', new THREE.Float32BufferAttribute(buf.sky, 1));
        geo.setAttribute('torch', new THREE.Float32BufferAttribute(buf.torch, 1));
        geo.setIndex(buf.index);
        const m = new THREE.Mesh(geo, mat);
        scene.add(m);
        return m;
      };
      const solidMesh = make(solid, solidMat);
      const waterMesh = make(water, waterMat);
      waterMesh.renderOrder = 1;
      chunkMeshes.set(key, { solid: solidMesh, water: waterMesh });
    };
    const clearWorld = () => {
      for (const { solid, water } of chunkMeshes.values()) {
        for (const m of [solid, water]) { scene.remove(m); m.geometry.dispose(); }
      }
      chunkMeshes.clear();
      dirty.clear();
      if (g) {
        for (const e of [...g.drops, ...g.chickens, ...g.jellies, ...g.parts]) scene.remove(e.mesh);
      }
    };

    // โหลด / สร้างโลก
    const loadWorld = (save, newSeed) => {
      clearWorld();
      seed = save ? save.seed : newSeed;
      const gen = generateWorld(seed);
      changes = new Map(save ? save.changes : []);
      for (const [i, id] of changes) gen.blocks[i] = id;
      world = new World(gen.blocks);
      if (save && save.meta) for (const [i, f, open] of save.meta) world.meta.set(i, { f, open });
      world.computeTorchLight();
      for (let cz = 0; cz < NCZ; cz++) for (let cx = 0; cx < NCX; cx++) buildMesh(chunkKey(cx, cz));
      const growing = new Set();
      for (let i = 0; i < world.blocks.length; i++) {
        const b = world.blocks[i];
        if (b === SAPLING || (b >= WHEAT0 && b <= WHEAT2)) growing.add(i);
      }
      g = {
        mode: save ? save.mode : 'survival',
        spawn: save ? save.spawn : gen.spawn,
        inv: save ? save.inv : Array(36).fill(null),
        sel: 0, selShow: 0,
        p: save
          ? { ...save.p, vx: 0, vy: 0, vz: 0 }
          : { x: gen.spawn.x, y: gen.spawn.y, z: gen.spawn.z, yaw: Math.PI * 0.25, pitch: -0.15, vx: 0, vy: 0, vz: 0 },
        hp: save ? save.hp : 20, food: save ? save.food : 20, time: save ? save.time : DAY_LEN * 0.02,
        foodT: 0, regenT: 0, starveT: 0, hurtT: 0, fade: 0, swing: 0, stepT: 0, walkT: 0,
        mine: null, useCd: 0, attackCd: 0, growing, growT: 0, saveT: 0,
        drops: [], chickens: [], jellies: [], parts: [], toasts: [],
        lastSpace: 0, fly: false, onGround: false, inWater: false, fallStart: null,
      };
      g.creative = g.mode === 'creative';
      while (g.inv.length < 36) g.inv.push(null);
    };

    const saveGame = () => {
      if (!g || !world || screen !== 'play') return;
      try {
        localStorage.setItem(SAVE_KEY, JSON.stringify({
          v: 2, seed, mode: g.mode, changes: [...changes], meta: [...world.meta].map(([i, m]) => [i, m.f, m.open]),
          inv: g.inv, spawn: g.spawn, p: { x: g.p.x, y: g.p.y, z: g.p.z, yaw: g.p.yaw, pitch: g.p.pitch },
          hp: g.hp, food: g.food, time: g.time,
        }));
        hasSave = true;
      } catch { /* ignore */ }
    };

    let screen = 'title'; // title | loading | play
    let pending = null;
    let hasSave = false;
    let locked = false;
    let invOpen = false;
    let cursor = null;
    let mouse = { x: W / 2, y: H / 2 };
    let mining = false;
    let useHeld = false;
    let touchUI = false;
    let buttons = [];
    let holdZones = [];
    const holds = new Map();
    const touchLook = new Map();
    const keys = {};
    let clock = 0;

    // โลกฉากหลังหน้าเริ่ม
    {
      const s = readSave();
      hasSave = !!s;
      loadWorld(s, Math.floor(Math.random() * 1e9));
    }

    const toast = (msg, c = '#FFFFFF') => {
      g.toasts.push({ msg, c, life: 3 });
      if (g.toasts.length > 3) g.toasts.shift();
    };

    // ── กระเป๋า ──
    const addItem = (id, n = 1) => {
      if (g.creative) return true;
      for (const s of g.inv) if (s && s.id === id && s.n < 64) {
        const k = Math.min(n, 64 - s.n);
        s.n += k;
        n -= k;
        if (!n) return true;
      }
      for (let i = 0; i < g.inv.length && n > 0; i++) if (!g.inv[i]) {
        const k = Math.min(64, n);
        g.inv[i] = { id, n: k };
        n -= k;
      }
      return n === 0;
    };
    const countItem = (id) => g.inv.reduce((a, s) => a + (s && s.id === id ? s.n : 0), 0);
    const removeItem = (id, n) => {
      for (let i = g.inv.length - 1; i >= 0 && n > 0; i--) {
        const s = g.inv[i];
        if (s && s.id === id) {
          const k = Math.min(n, s.n);
          s.n -= k;
          n -= k;
          if (!s.n) g.inv[i] = null;
        }
      }
    };
    const useSelected = () => {
      if (g.creative) return;
      const s = g.inv[g.sel];
      if (!s) return;
      s.n -= 1;
      if (!s.n) g.inv[g.sel] = null;
    };
    const canCraft = (r) => g.creative || r.need.every(([id, n]) => countItem(id) >= n);
    const craft = (r) => {
      if (!canCraft(r)) { sfx.miss(); return; }
      if (g.creative) { cursor = { id: r.out[0], n: 64 }; sfx.click(); return; }
      r.need.forEach(([id, n]) => removeItem(id, n));
      if (!addItem(r.out[0], r.out[1])) toast('กระเป๋าเต็ม!', '#FF8FB1');
      sfx.coin();
    };

    // ── แก้ไขบล็อก ──
    const get = (x, y, z) => world.get(x, y, z);
    const setBlock = (x, y, z, id) => {
      if (x < 0 || z < 0 || y < 0 || x >= WX || z >= WZ || y >= WY) return;
      const i = idx(x, y, z);
      const old = world.blocks[i];
      if (old === id) return;
      world.blocks[i] = id;
      changes.set(i, id);
      if (id === SAPLING || (id >= WHEAT0 && id <= WHEAT2)) g.growing.add(i);
      else g.growing.delete(i);
      if (old === DOOR_B) world.meta.delete(i);
      world.updateTop(x, z);
      for (let dz = -1; dz <= 1; dz++) for (let dx = -1; dx <= 1; dx++) markDirty(x + dx, z + dz);
      let lit = INFO[old]?.glow || INFO[id]?.glow;
      if (!lit) {
        for (const [dx, dy, dz] of [[0, 0, 0], [1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]]) {
          if (world.torchAt(x + dx, y + dy, z + dz) > 0) { lit = true; break; }
        }
      }
      if (lit) for (const k of world.computeTorchLight()) dirty.add(k);
    };

    // น้ำไหลเข้าช่องที่เพิ่งขุด (ใต้ระดับน้ำเท่านั้น)
    const flowWater = (x, y, z) => {
      const q = [[x, y, z]];
      let n = 0;
      while (q.length && n < 80) {
        const [cx, cy, cz] = q.shift();
        if (cy > SEA || get(cx, cy, cz) !== AIR) continue;
        const near = [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, 0, 1], [0, 0, -1]].some(([dx, dy, dz]) => get(cx + dx, cy + dy, cz + dz) === WATER);
        if (!near) continue;
        setBlock(cx, cy, cz, WATER);
        n++;
        q.push([cx + 1, cy, cz], [cx - 1, cy, cz], [cx, cy - 1, cz], [cx, cy, cz + 1], [cx, cy, cz - 1]);
      }
    };

    const blockSound = (id, place = false) => {
      const s = INFO[id]?.sound;
      if (s === 'grass') noise(place ? 0.1 : 0.14, 0.14, 700);
      else if (s === 'wood') { noise(0.08, 0.1, 1200); beep(place ? 220 : 180, 0.07, 'triangle', 0.06, 120); }
      else { noise(place ? 0.07 : 0.12, 0.13, 2600); beep(place ? 300 : 260, 0.05, 'square', 0.025, 150); }
    };

    const spawnParticles = (x, y, z, id, n = 10) => {
      const inf = INFO[id];
      const t = inf.tex ? inf.tex[2] : inf.icon;
      const col = tileColor(t);
      const key = col.getHexString();
      let mat = particleMats.get(key);
      if (!mat) { mat = tintMat(col.getHex()); particleMats.set(key, mat); }
      for (let i = 0; i < n; i++) {
        const mesh = new THREE.Mesh(particleGeo, mat);
        mesh.position.set(x + rand(0.2, 0.8), y + rand(0.2, 0.8), z + rand(0.2, 0.8));
        scene.add(mesh);
        g.parts.push({ mesh, vx: rand(-2, 2), vy: rand(1, 4), vz: rand(-2, 2), life: rand(0.4, 0.8) });
      }
    };

    const spawnDrop = (x, y, z, id, n = 1) => {
      if (g.creative) return;
      const inf = INFO[id];
      let geo;
      if (inf.tex && inf.shape === 'cube') {
        geo = new THREE.BoxGeometry(0.25, 0.25, 0.25);
        const uv = geo.attributes.uv;
        for (let f = 0; f < 6; f++) {
          const [u0, v0, u1, v1] = tileUV(inf.tex[f]);
          for (let k = 0; k < 4; k++) {
            const j = f * 4 + k;
            uv.setXY(j, mix(u0, u1, uv.getX(j)), mix(v0, v1, uv.getY(j)));
          }
        }
      } else {
        geo = new THREE.PlaneGeometry(0.4, 0.4);
        const [u0, v0, u1, v1] = tileUV(inf.icon ?? inf.tex[0]);
        const uv = geo.attributes.uv;
        for (let j = 0; j < 4; j++) uv.setXY(j, mix(u0, u1, uv.getX(j)), mix(v0, v1, uv.getY(j)));
      }
      const mesh = new THREE.Mesh(geo, dropMat);
      mesh.position.set(x, y, z);
      scene.add(mesh);
      g.drops.push({ mesh, x, y, z, vx: rand(-1.5, 1.5), vy: 3, vz: rand(-1.5, 1.5), id, n, t: 0 });
    };

    const dropsOf = (id) => {
      if (id === LEAVES) return [Math.random() < 0.1 ? [APPLE, 1] : null, Math.random() < 0.1 ? [SAPLING, 1] : null].filter(Boolean);
      if (id === TALLGRASS) return Math.random() < 0.4 ? [[SEEDS, 1]] : [];
      if (id === WHEAT3) return [[WHEAT, 1], [SEEDS, 1 + Math.floor(Math.random() * 2)]];
      if (id >= WHEAT0 && id <= WHEAT2) return [[SEEDS, 1]];
      if (id === GLASS) return [];
      return [[INFO[id].drop ?? id, 1]];
    };

    const breakBlock = (x, y, z, quiet = false) => {
      const id = get(x, y, z);
      if (!id || id === BEDROCK || id === WATER) return;
      setBlock(x, y, z, AIR);
      spawnParticles(x, y, z, id);
      for (const [d, n] of dropsOf(id)) spawnDrop(x + 0.5, y + 0.5, z + 0.5, d, n);
      if (id === DOOR_B && get(x, y + 1, z) === DOOR_T) setBlock(x, y + 1, z, AIR);
      if (id === DOOR_T && get(x, y - 1, z) === DOOR_B) setBlock(x, y - 1, z, AIR);
      const up = get(x, y + 1, z);
      if (INFO[up]?.ground || up === TORCH || up === DOOR_B) breakBlock(x, y + 1, z, true);
      if (!quiet) blockSound(id);
      flowWater(x, y, z);
    };

    const boxHitsEntity = (x, y, z) => {
      const p = g.p;
      const hit = (ex, ey, ez, hw, h) => ex + hw > x && ex - hw < x + 1 && ey + h > y && ey < y + 1 && ez + hw > z && ez - hw < z + 1;
      return hit(p.x, p.y, p.z, HW, PH) || g.chickens.some((c) => hit(c.x, c.y, c.z, 0.3, 0.7)) || g.jellies.some((j) => hit(j.x, j.y, j.z, 0.45, 0.9));
    };

    const tryPlace = (hit, itemId) => {
      const inf = INFO[itemId];
      const blockId = inf.placeAs ?? (inf.place ? itemId : null);
      if (blockId == null) return false;
      let { x, y, z } = hit;
      if (!INFO[get(x, y, z)]?.replace) { x += hit.nx; y += hit.ny; z += hit.nz; }
      if (x < 0 || z < 0 || y < 1 || x >= WX || z >= WZ || y >= WY - 1) return false;
      const cur = get(x, y, z);
      if (cur !== AIR && !INFO[cur].replace) return false;
      const binf = INFO[blockId];
      if (binf.ground && !binf.ground.includes(get(x, y - 1, z))) {
        toast(blockId === WHEAT0 ? 'ปลูกบนดินไถเท่านั้น (ใช้จอบคลิกขวาที่ดิน)' : 'ต้องวางบนดินหรือหญ้า', '#FF8FB1');
        return false;
      }
      if (blockId === TORCH && !world.solid(x, y - 1, z) && ![[1, 0], [-1, 0], [0, 1], [0, -1]].some(([dx, dz]) => world.solid(x + dx, y, z + dz))) return false;
      if (blockId === DOOR_B) {
        const above = get(x, y + 1, z);
        if ((above !== AIR && !INFO[above].replace) || !world.solid(x, y - 1, z)) { toast('ประตูต้องมีที่ว่างสูง 2 ช่อง', '#FF8FB1'); return false; }
        if (boxHitsEntity(x, y, z) || boxHitsEntity(x, y + 1, z)) return false;
        const lx = -Math.sin(g.p.yaw), lz = -Math.cos(g.p.yaw);
        const f = Math.abs(lz) > Math.abs(lx) ? (lz < 0 ? 0 : 2) : lx > 0 ? 1 : 3;
        world.meta.set(idx(x, y, z), { f, open: false });
        setBlock(x, y, z, DOOR_B);
        setBlock(x, y + 1, z, DOOR_T);
      } else {
        if (binf.solid && boxHitsEntity(x, y, z)) return false;
        setBlock(x, y, z, blockId);
      }
      useSelected();
      blockSound(blockId, true);
      g.swing = 0.25;
      return true;
    };

    const eat = (id) => {
      if (!g.creative && g.food >= 20) { toast('ยังอิ่มอยู่เลย'); return; }
      g.food = Math.min(20, g.food + INFO[id].food);
      useSelected();
      [520, 440, 560].forEach((fr, i) => noise(0.06, 0.1, 1500 + fr, i * 0.09));
      g.swing = 0.3;
      toast(`ง่ำๆ อร่อย! (${INFO[id].name})`, '#C9E9B8');
    };

    const daylight = () => {
      const t = (g.time % DAY_LEN) / DAY_LEN;
      if (t < 0.55) return 1;
      if (t < 0.65) return 1 - ((t - 0.55) / 0.1) * 0.82;
      if (t < 0.92) return 0.18;
      return 0.18 + ((t - 0.92) / 0.08) * 0.82;
    };
    const isNight = () => daylight() < 0.5;

    const useAt = (hit) => {
      const s = g.inv[g.sel];
      if (hit) {
        const id = get(hit.x, hit.y, hit.z);
        if (id === DOOR_B || id === DOOR_T) {
          const by = id === DOOR_T ? hit.y - 1 : hit.y;
          const m = world.meta.get(idx(hit.x, by, hit.z)) || { f: 0, open: false };
          m.open = !m.open;
          world.meta.set(idx(hit.x, by, hit.z), m);
          markDirty(hit.x, hit.z);
          beep(m.open ? 260 : 200, 0.1, 'triangle', 0.07, m.open ? 330 : 140);
          return;
        }
        if (id === BED) {
          g.spawn = { x: hit.x + 0.5, y: hit.y + 1, z: hit.z + 0.5 };
          if (isNight()) {
            g.time = (Math.floor(g.time / DAY_LEN) + 1) * DAY_LEN + DAY_LEN * 0.01;
            g.fade = 1.2;
            for (const j of g.jellies) scene.remove(j.mesh);
            g.jellies = [];
            toast('หลับฝันดี… เช้าแล้ว! (ตั้งจุดเกิดที่เตียงแล้ว)', '#FFD45E');
            sfx.point();
          } else toast('ตั้งจุดเกิดที่เตียงแล้ว (นอนได้ตอนกลางคืน)', '#FFD45E');
          return;
        }
        if (s && s.id === HOE) {
          const above = get(hit.x, hit.y + 1, hit.z);
          if ((id === GRASS || id === DIRT) && (above === AIR || above === TALLGRASS)) {
            if (above === TALLGRASS) setBlock(hit.x, hit.y + 1, hit.z, AIR);
            setBlock(hit.x, hit.y, hit.z, FARMLAND);
            noise(0.12, 0.14, 600);
            g.swing = 0.25;
          }
          return;
        }
      }
      if (s && INFO[s.id].food) { eat(s.id); return; }
      if (hit && s) tryPlace(hit, s.id);
    };

    // ── การมอง / เล็ง ──
    const lookDir = () => {
      const { yaw, pitch } = g.p;
      return [-Math.sin(yaw) * Math.cos(pitch), Math.sin(pitch), -Math.cos(yaw) * Math.cos(pitch)];
    };
    const raycast = () => {
      const ox = g.p.x, oy = g.p.y + EYE, oz = g.p.z;
      const [dx, dy, dz] = lookDir();
      let x = Math.floor(ox), y = Math.floor(oy), z = Math.floor(oz);
      const sx = Math.sign(dx), sy = Math.sign(dy), sz = Math.sign(dz);
      const BIG = 1e30;
      const tdx = dx ? Math.abs(1 / dx) : BIG, tdy = dy ? Math.abs(1 / dy) : BIG, tdz = dz ? Math.abs(1 / dz) : BIG;
      let tx = !dx ? BIG : dx > 0 ? (x + 1 - ox) * tdx : (ox - x) * tdx;
      let ty = !dy ? BIG : dy > 0 ? (y + 1 - oy) * tdy : (oy - y) * tdy;
      let tz = !dz ? BIG : dz > 0 ? (z + 1 - oz) * tdz : (oz - z) * tdz;
      let nx = 0, ny = 0, nz = 0, t = 0;
      while (t <= REACH) {
        const id = get(x, y, z);
        if (id && id !== WATER) return { x, y, z, nx, ny, nz, t };
        if (tx < ty && tx < tz) { x += sx; t = tx; tx += tdx; nx = -sx; ny = 0; nz = 0; }
        else if (ty < tz) { y += sy; t = ty; ty += tdy; nx = 0; ny = -sy; nz = 0; }
        else { z += sz; t = tz; tz += tdz; nx = 0; ny = 0; nz = -sz; }
      }
      return null;
    };
    const rayEntity = (list, hw, h, maxT) => {
      const o = [g.p.x, g.p.y + EYE, g.p.z];
      const d = lookDir();
      let best = null;
      for (const e of list) {
        const mn = [e.x - hw, e.y, e.z - hw], mx = [e.x + hw, e.y + h, e.z + hw];
        let t0 = 0, t1 = maxT;
        let ok = true;
        for (let a = 0; a < 3; a++) {
          if (Math.abs(d[a]) < 1e-9) { if (o[a] < mn[a] || o[a] > mx[a]) { ok = false; break; } continue; }
          let ta = (mn[a] - o[a]) / d[a], tb = (mx[a] - o[a]) / d[a];
          if (ta > tb) [ta, tb] = [tb, ta];
          t0 = Math.max(t0, ta);
          t1 = Math.min(t1, tb);
          if (t0 > t1) { ok = false; break; }
        }
        if (ok && (!best || t0 < best.t)) best = { e, t: t0 };
      }
      return best;
    };

    const attack = () => {
      if (g.attackCd > 0) return false;
      const hit = raycast();
      const maxT = hit ? hit.t : REACH;
      const j = rayEntity(g.jellies, 0.45, 0.9, maxT);
      const c = !j && rayEntity(g.chickens, 0.3, 0.7, maxT);
      if (!j && !c) return false;
      g.attackCd = 0.4;
      g.swing = 0.25;
      const [dx, , dz] = lookDir();
      if (j) {
        const s = g.inv[g.sel];
        const dmg = (s && INFO[s.id].damage) || 1;
        j.e.hp -= dmg;
        j.e.vx = dx * 7; j.e.vz = dz * 7; j.e.vy = 4;
        j.e.flash = 0.2;
        beep(500, 0.08, 'square', 0.05, 250);
        noise(0.1, 0.12, 900);
        if (j.e.hp <= 0) {
          spawnParticles(j.e.x - 0.5, j.e.y, j.e.z - 0.5, JELLY, 14);
          spawnDrop(j.e.x, j.e.y + 0.4, j.e.z, JELLY, 1);
          scene.remove(j.e.mesh);
          g.jellies = g.jellies.filter((q) => q !== j.e);
          sfx.coin();
        }
      } else {
        c.e.vx = dx * 5; c.e.vz = dz * 5; c.e.vy = 5;
        c.e.dir = Math.atan2(dx, dz);
        c.e.t = 2;
        beep(1300, 0.06, 'square', 0.03, 900);
        beep(1100, 0.06, 'square', 0.03, 800, 0.08);
      }
      return true;
    };

    // ── ฟิสิกส์ ──
    const moveAxis = (e, axis, d, hw, h) => {
      if (!d) return false;
      e[axis] += d;
      const x0 = Math.floor(e.x - hw), x1 = Math.floor(e.x + hw - 1e-6);
      const y0 = Math.floor(e.y), y1 = Math.floor(e.y + h - 1e-6);
      const z0 = Math.floor(e.z - hw), z1 = Math.floor(e.z + hw - 1e-6);
      for (let y = y0; y <= y1; y++) for (let z = z0; z <= z1; z++) for (let x = x0; x <= x1; x++) {
        if (!world.solid(x, y, z)) continue;
        if (axis === 'x') e.x = d > 0 ? x - hw - 1e-4 : x + 1 + hw + 1e-4;
        else if (axis === 'z') e.z = d > 0 ? z - hw - 1e-4 : z + 1 + hw + 1e-4;
        else e.y = d > 0 ? y - h - 1e-4 : y + 1;
        return true;
      }
      return false;
    };
    const moveEntity = (e, dt, hw, h) => {
      const steps = Math.max(1, Math.ceil(Math.max(Math.abs(e.vx), Math.abs(e.vy), Math.abs(e.vz)) * dt / 0.35));
      const r = { x: false, z: false, ground: false };
      for (let s = 0; s < steps; s++) {
        if (moveAxis(e, 'x', (e.vx * dt) / steps, hw, h)) { r.x = true; e.vx = 0; }
        if (moveAxis(e, 'z', (e.vz * dt) / steps, hw, h)) { r.z = true; e.vz = 0; }
        if (moveAxis(e, 'y', (e.vy * dt) / steps, hw, h)) { if (e.vy < 0) r.ground = true; e.vy = 0; }
      }
      return r;
    };
    const lightAt = (x, y, z) => {
      const fx = Math.floor(x), fy = Math.floor(y), fz = Math.floor(z);
      return 0.08 + 0.92 * Math.max(world.sky(fx, fy, fz) * daylight(), world.torchAt(fx, fy, fz) / 15);
    };

    const hurt = (n, why) => {
      if (g.creative || n <= 0 || g.hurtT > 0.45) return;
      g.hp -= n;
      g.hurtT = 0.5;
      sfx.hit();
      if (g.hp <= 0) {
        toast(`${why} ฟื้นที่จุดเกิด (ของยังอยู่ครบ)`, '#FF8FB1');
        g.hp = 20;
        g.food = Math.max(g.food, 12);
        Object.assign(g.p, { x: g.spawn.x, y: g.spawn.y, z: g.spawn.z, vx: 0, vy: 0, vz: 0 });
        g.fallStart = null;
        g.fade = 1.2;
      }
    };

    // ── สัตว์และมอนสเตอร์ ──
    const makeChicken = () => {
      const grp = new THREE.Group();
      const white = tintMat(0xf5f5f0), red = tintMat(0xe0403a), orange = tintMat(0xf0a030), black = tintMat(0x222222);
      const add = (w, h, d, x, y, z, m) => {
        const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m);
        b.position.set(x, y, z);
        grp.add(b);
        return b;
      };
      add(0.42, 0.38, 0.55, 0, 0.42, 0, white);
      add(0.28, 0.32, 0.26, 0, 0.72, 0.28, white);
      add(0.12, 0.08, 0.14, 0, 0.7, 0.46, orange);
      add(0.06, 0.12, 0.1, 0, 0.9, 0.3, red);
      add(0.05, 0.05, 0.02, 0.1, 0.78, 0.41, black);
      add(0.05, 0.05, 0.02, -0.1, 0.78, 0.41, black);
      const l1 = add(0.06, 0.24, 0.06, 0.1, 0.12, 0, orange);
      const l2 = add(0.06, 0.24, 0.06, -0.1, 0.12, 0, orange);
      return { grp, legs: [l1, l2] };
    };
    const jellyMat = tintMat(0xb07ce8, { transparent: true, opacity: 0.85 });
    const jellyEye = tintMat(0x2a1050);
    const makeJelly = () => {
      const grp = new THREE.Group();
      const body = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.9, 0.9), jellyMat);
      body.position.y = 0.45;
      grp.add(body);
      for (const sx of [-0.2, 0.2]) {
        const eye = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.18, 0.04), jellyEye);
        eye.position.set(sx, 0.58, 0.46);
        grp.add(eye);
      }
      const mouth = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.06, 0.04), jellyEye);
      mouth.position.set(0, 0.32, 0.46);
      grp.add(mouth);
      return grp;
    };
    const surfaceSpot = (minD, maxD) => {
      const a = rand(0, Math.PI * 2), d = rand(minD, maxD);
      const x = Math.floor(g.p.x + Math.cos(a) * d), z = Math.floor(g.p.z + Math.sin(a) * d);
      if (x < 1 || z < 1 || x >= WX - 1 || z >= WZ - 1) return null;
      const y = world.top[z * WX + x];
      if (y >= WY - 2 || get(x, y, z) !== AIR || get(x, y + 1, z) !== AIR || !world.solid(x, y - 1, z)) return null;
      return { x: x + 0.5, y, z: z + 0.5, below: get(x, y - 1, z) };
    };

    // ── อัปเดตทุกเฟรม ──
    const update = (dt) => {
      const p = g.p;
      g.time += dt;
      g.selShow -= dt;
      g.hurtT -= dt;
      g.fade = Math.max(0, g.fade - dt);
      g.swing = Math.max(0, g.swing - dt);
      g.useCd -= dt;
      g.attackCd -= dt;

      const hk = (id) => [...holds.values()].includes(id);
      const fwd = (keys.KeyW || keys.ArrowUp || hk('fwd') ? 1 : 0) - (keys.KeyS || keys.ArrowDown || hk('back') ? 1 : 0);
      const str = (keys.KeyD || keys.ArrowRight || hk('right') ? 1 : 0) - (keys.KeyA || keys.ArrowLeft || hk('left') ? 1 : 0);
      const up = keys.Space || hk('jump');
      const shift = keys.ShiftLeft || keys.ShiftRight;
      const canPlay = !invOpen;

      // เดิน
      const sy = Math.sin(p.yaw), cy = Math.cos(p.yaw);
      let wx = (-sy * fwd + cy * str), wz = (-cy * fwd - sy * str);
      const wl = Math.hypot(wx, wz);
      const speed = g.fly ? 10 : (shift && !g.fly ? SPRINT : WALK) * (g.inWater ? 0.55 : 1);
      if (wl > 0 && canPlay) { wx = (wx / wl) * speed; wz = (wz / wl) * speed; } else { wx = 0; wz = 0; }
      const ctrl = g.onGround || g.fly || g.inWater ? 14 : 3;
      p.vx += (wx - p.vx) * Math.min(1, dt * ctrl);
      p.vz += (wz - p.vz) * Math.min(1, dt * ctrl);
      g.inWater = get(Math.floor(p.x), Math.floor(p.y + 0.4), Math.floor(p.z)) === WATER;
      if (g.fly) {
        p.vy = canPlay ? ((up ? 1 : 0) - (shift ? 1 : 0)) * 8 : 0;
      } else if (g.inWater) {
        p.vy = Math.max(-3, p.vy - 10 * dt);
        if (up && canPlay) p.vy = 3.6;
      } else {
        p.vy = Math.max(-45, p.vy - GRAV * dt);
        if (up && canPlay && g.onGround) { p.vy = JUMP_V; noise(0.05, 0.05, 500); }
      }
      const wasGround = g.onGround;
      const r = moveEntity(p, dt, HW, PH);
      g.onGround = r.ground;
      // กระโดดอัตโนมัติขึ้นบล็อก 1 ชั้น
      if ((r.x || r.z) && wasGround && !g.fly && wl > 0 && canPlay) {
        const fx = Math.floor(p.x + Math.sign(wx) * 0.5), fz = Math.floor(p.z + Math.sign(wz) * 0.5);
        const by = Math.floor(p.y);
        if (!world.solid(fx, by + 1, fz) && !world.solid(fx, by + 2, fz) && !world.solid(Math.floor(p.x), by + 2, Math.floor(p.z))) p.vy = JUMP_V;
      }
      // บินในโหมดสร้างสรรค์แล้วแตะพื้น = เลิกบิน
      if (g.fly && g.onGround) g.fly = false;
      // ตกจากที่สูง
      if (g.fly || g.inWater) g.fallStart = null;
      else if (!g.onGround) g.fallStart = g.fallStart == null ? p.y : Math.max(g.fallStart, p.y);
      if (g.onGround && !wasGround && g.fallStart != null) {
        const dist = g.fallStart - p.y;
        if (dist > 3.5) hurt(Math.floor(dist - 3), 'ตกจากที่สูง!');
        if (dist > 1.5) blockSound(get(Math.floor(p.x), Math.floor(p.y - 0.5), Math.floor(p.z)));
        g.fallStart = null;
      }
      if (p.y < -10) { p.y = WY; hurt(100, 'หล่นออกนอกโลก!'); }
      // เสียงเดิน
      const moving = Math.hypot(p.vx, p.vz) > 1;
      if (g.onGround && moving) {
        g.walkT += dt * Math.hypot(p.vx, p.vz);
        g.stepT -= dt * Math.hypot(p.vx, p.vz);
        if (g.stepT <= 0) {
          g.stepT = 1.9;
          const below = get(Math.floor(p.x), Math.floor(p.y - 0.2), Math.floor(p.z));
          const s = INFO[below]?.sound;
          noise(0.05, 0.045, s === 'grass' ? 500 : s === 'wood' ? 900 : 1800);
        }
      }

      // ขุด
      const hit = canPlay ? raycast() : null;
      const wantMine = canPlay && (mining || hk('mine'));
      if (wantMine && hit) {
        const id = get(hit.x, hit.y, hit.z);
        const inf = INFO[id];
        if (!g.mine || g.mine.x !== hit.x || g.mine.y !== hit.y || g.mine.z !== hit.z) g.mine = { x: hit.x, y: hit.y, z: hit.z, t: 0, warned: false };
        const s = g.inv[g.sel];
        const power = s ? INFO[s.id].power || 0 : 0;
        if (inf.hard === Infinity) g.mine = null;
        else if (g.creative) {
          if (g.attackCd <= 0) { breakBlock(hit.x, hit.y, hit.z); g.attackCd = 0.2; }
          g.mine = null;
        } else if (inf.pick && !power) {
          if (!g.mine.warned) { toast('ต้องใช้อีเต้อ (คราฟต์จากไม้กระดาน)', '#FF8FB1'); g.mine.warned = true; }
        } else {
          const sp = inf.pick ? power : 1 + power * 0.35;
          g.mine.t += (dt * sp) / inf.hard;
          g.swing = Math.max(g.swing, 0.12);
          g.digT = (g.digT || 0) - dt;
          if (g.digT <= 0) { blockSound(id); g.digT = 0.25; }
          if (g.mine.t >= 1) { breakBlock(hit.x, hit.y, hit.z); g.mine = null; }
        }
      } else g.mine = null;
      if (useHeld && canPlay && g.useCd <= 0) {
        useAt(hit);
        g.useCd = 0.25;
      }
      highlight.visible = !!hit;
      if (hit) highlight.position.set(hit.x + 0.5, hit.y + 0.5, hit.z + 0.5);
      crack.visible = !!(g.mine && g.mine.t > 0.02);
      if (crack.visible) {
        crack.position.set(g.mine.x + 0.5, g.mine.y + 0.5, g.mine.z + 0.5);
        drawCrack(Math.min(9, Math.floor(g.mine.t * 10)));
      }

      // พืชโต
      g.growT -= dt;
      if (g.growT <= 0) {
        g.growT = 1;
        for (const i of [...g.growing]) {
          const x = i % WX, z = Math.floor(i / WX) % WZ, y = Math.floor(i / (WX * WZ));
          const b = world.blocks[i];
          if (b === SAPLING) {
            if (Math.random() < 0.03) {
              setBlock(x, y, z, AIR);
              if (!growTree(get, setBlock, x, y, z, Math.random)) setBlock(x, y, z, SAPLING);
            }
          } else if (Math.random() < 0.06) setBlock(x, y, z, b + 1);
        }
      }

      // หิว / เลือด
      if (!g.creative) {
        g.foodT += dt * (shift && moving ? 2 : 1);
        if (g.foodT > 30) { g.foodT = 0; g.food = Math.max(0, g.food - 1); }
        if (g.food >= 16 && g.hp < 20) {
          g.regenT += dt;
          if (g.regenT > 3) { g.regenT = 0; g.hp += 1; }
        }
        if (g.food === 0) {
          g.starveT += dt;
          if (g.starveT > 4) { g.starveT = 0; hurt(1, 'หิวจนหมดแรง!'); }
        }
      }

      // ไก่
      if (!isNight() && g.chickens.length < 7 && Math.random() < dt * 0.25) {
        const s = surfaceSpot(12, 28);
        if (s && s.below === GRASS) {
          const { grp, legs } = makeChicken();
          scene.add(grp);
          g.chickens.push({ mesh: grp, legs, x: s.x, y: s.y, z: s.z, vx: 0, vy: 0, vz: 0, dir: rand(0, 6), t: rand(1, 3), walk: false, eggT: rand(40, 80), anim: 0 });
        }
      }
      for (const c of g.chickens) {
        c.t -= dt;
        if (c.t <= 0) { c.t = rand(1.5, 4); c.walk = Math.random() < 0.6; c.dir += rand(-1.5, 1.5); }
        const sp = c.walk ? 1.4 : 0;
        c.vx += (Math.sin(c.dir) * sp - c.vx) * Math.min(1, dt * 4);
        c.vz += (Math.cos(c.dir) * sp - c.vz) * Math.min(1, dt * 4);
        const inW = get(Math.floor(c.x), Math.floor(c.y + 0.3), Math.floor(c.z)) === WATER;
        c.vy = inW ? 2 : Math.max(-8, c.vy - (c.vy < 0 ? 12 : GRAV) * dt);
        const rr = moveEntity(c, dt, 0.25, 0.7);
        if ((rr.x || rr.z) && rr.ground) c.vy = 7;
        if (rr.x || rr.z) c.dir += Math.PI * 0.5;
        c.anim += dt * Math.hypot(c.vx, c.vz) * 6;
        c.mesh.position.set(c.x, c.y, c.z);
        c.mesh.rotation.y = c.dir;
        c.legs[0].rotation.x = Math.sin(c.anim) * 0.6;
        c.legs[1].rotation.x = -Math.sin(c.anim) * 0.6;
        c.eggT -= dt;
        if (c.eggT <= 0) { c.eggT = rand(50, 90); spawnDrop(c.x, c.y + 0.3, c.z, EGG, 1); beep(900, 0.06, 'triangle', 0.03); }
        const d = Math.hypot(c.x - p.x, c.z - p.z);
        if (d < 16 && Math.random() < dt * 0.06) { beep(1300, 0.05, 'square', 0.02, 1000); beep(1150, 0.05, 'square', 0.02, 900, 0.07); }
        if (d > 60) c.gone = true;
      }
      g.chickens = g.chickens.filter((c) => { if (c.gone) scene.remove(c.mesh); return !c.gone; });

      // มอนสเตอร์วุ้น (เฉพาะโหมดเอาชีวิตรอดตอนกลางคืน)
      if (!g.creative && isNight() && g.jellies.length < 6 && Math.random() < dt * 0.35) {
        const s = surfaceSpot(14, 26);
        if (s && s.below !== WATER && world.torchAt(Math.floor(s.x), s.y, Math.floor(s.z)) < 6) {
          const mesh = makeJelly();
          scene.add(mesh);
          g.jellies.push({ mesh, x: s.x, y: s.y, z: s.z, vx: 0, vy: 0, vz: 0, hp: 6, hopT: rand(0.5, 1.5), flash: 0, hitCd: 0, squash: 0 });
        }
      }
      for (const j of g.jellies) {
        j.hopT -= dt;
        j.hitCd -= dt;
        j.flash -= dt;
        const dx = p.x - j.x, dz = p.z - j.z, dist = Math.hypot(dx, dz);
        j.vy = Math.max(-20, j.vy - GRAV * dt);
        const onGround = j.grounded;
        if (onGround) { j.vx *= 0.8; j.vz *= 0.8; }
        if (j.hopT <= 0 && onGround) {
          j.hopT = rand(0.8, 1.4);
          const chase = dist < 22 && !g.creative;
          const a = chase ? Math.atan2(dx, dz) : rand(0, Math.PI * 2);
          j.vx = Math.sin(a) * 3.5; j.vz = Math.cos(a) * 3.5; j.vy = 7;
          j.face = a;
          if (dist < 14) beep(140, 0.12, 'sine', 0.04, 220);
        }
        const rr = moveEntity(j, dt, 0.45, 0.9);
        if (rr.ground && !onGround) { j.squash = 0.2; if (dist < 14) noise(0.08, 0.06, 400); }
        j.grounded = rr.ground;
        j.squash = Math.max(0, j.squash - dt);
        // ชนผู้เล่น
        if (j.hitCd <= 0 && Math.abs(dx) < 0.75 && Math.abs(dz) < 0.75 && p.y < j.y + 0.9 && p.y + PH > j.y) {
          hurt(2, 'โดนวุ้นทับ!');
          j.hitCd = 1;
          p.vx += (dx / (dist || 1)) * 6;
          p.vz += (dz / (dist || 1)) * 6;
          p.vy = 5;
        }
        // กลางวันละลายหายไป
        if (!isNight()) j.melt = (j.melt || 1) - dt * 0.5;
        const s = (j.melt ?? 1) * (1 + j.squash * 1.5);
        j.mesh.scale.set(s, (j.melt ?? 1) * (1 - j.squash * 1.5), s);
        j.mesh.position.set(j.x, j.y, j.z);
        j.mesh.rotation.y = j.face || 0;
        if ((j.melt ?? 1) <= 0.05 || dist > 60) j.gone = true;
      }
      g.jellies = g.jellies.filter((j) => { if (j.gone) scene.remove(j.mesh); return !j.gone; });

      // ของที่หล่น
      for (const d of g.drops) {
        d.t += dt;
        const ddx = p.x - d.x, ddy = p.y + 0.8 - d.y, ddz = p.z - d.z;
        const dist = Math.hypot(ddx, ddy, ddz);
        if (d.t > 0.5 && dist < 2.2) {
          d.x += (ddx / dist) * 8 * dt; d.y += (ddy / dist) * 8 * dt; d.z += (ddz / dist) * 8 * dt;
          if (dist < 0.6 && addItem(d.id, d.n)) {
            d.gone = true;
            beep(1000 + Math.random() * 300, 0.05, 'square', 0.03);
          }
        } else {
          d.vy = Math.max(-12, d.vy - 20 * dt);
          const rr = moveEntity(d, dt, 0.12, 0.25);
          if (rr.ground) { d.vx *= 0.8; d.vz *= 0.8; }
        }
        d.mesh.position.set(d.x, d.y + 0.15 + Math.sin(d.t * 3) * 0.06, d.z);
        d.mesh.rotation.y = d.t * 1.5;
        if (d.t > 300) d.gone = true;
      }
      g.drops = g.drops.filter((d) => {
        if (d.gone) { scene.remove(d.mesh); d.mesh.geometry.dispose(); }
        return !d.gone;
      });
      for (const pt of g.parts) {
        pt.vy -= 20 * dt;
        pt.mesh.position.x += pt.vx * dt;
        pt.mesh.position.y += pt.vy * dt;
        pt.mesh.position.z += pt.vz * dt;
        pt.life -= dt;
        if (pt.life <= 0) scene.remove(pt.mesh);
      }
      g.parts = g.parts.filter((pt) => pt.life > 0);
      for (const t of g.toasts) t.life -= dt;
      g.toasts = g.toasts.filter((t) => t.life > 0);

      g.saveT += dt;
      if (g.saveT > 20) { g.saveT = 0; saveGame(); }
    };

    // ── วาดฉาก 3 มิติ ──
    const renderWorld = () => {
      const dl = daylight();
      const night = 1 - (dl - 0.18) / 0.82;
      const p = g.p;
      const underwater = get(Math.floor(p.x), Math.floor(p.y + EYE), Math.floor(p.z)) === WATER;
      let sky = mixRGB([0.56, 0.78, 1.0], [0.04, 0.05, 0.14], night);
      const t = (g.time % DAY_LEN) / DAY_LEN;
      if (t > 0.5 && t < 0.7) sky = mixRGB(sky, [0.98, 0.6, 0.45], 0.5 - Math.abs(t - 0.6) * 5);
      if (underwater) sky = [0.1, 0.25, 0.55];
      scene.background.setRGB(sky[0], sky[1], sky[2], THREE.SRGBColorSpace);
      uniforms.fogColor.value.set(sky[0], sky[1], sky[2]);
      uniforms.fogNear.value = underwater ? 2 : 45;
      uniforms.fogFar.value = underwater ? 14 : 95;
      uniforms.daylight.value = dl;

      const bob = screen === 'play' && g.onGround ? Math.sin(g.walkT * 2.2) * 0.05 : 0;
      camera.position.set(p.x, p.y + EYE + bob, p.z);
      camera.rotation.set(p.pitch, p.yaw, 0);

      // ดวงอาทิตย์/ดวงจันทร์ เคลื่อนข้ามฟ้า
      const sunA = t < 0.65 ? (t / 0.65) * Math.PI : -1;
      const moonA = t >= 0.65 ? ((t - 0.65) / 0.35) * Math.PI : -1;
      sun.visible = sunA >= 0;
      moon.visible = moonA >= 0;
      if (sun.visible) { sun.position.set(p.x - Math.cos(sunA) * 150, p.y + Math.sin(sunA) * 150, p.z - 30); sun.lookAt(camera.position); }
      if (moon.visible) { moon.position.set(p.x - Math.cos(moonA) * 150, p.y + Math.sin(moonA) * 150, p.z - 30); moon.lookAt(camera.position); }
      clouds.position.x = (clock * 0.8) % 60;
      cloudMat.color.setScalar(mix(1, 0.25, night));

      const light = lightAt(p.x, p.y + 1, p.z);
      for (const { mat, base } of entityMats) mat.color.copy(base).multiplyScalar(light);

      renderer.render(scene, camera);
    };

    // ── วาด UI 2 มิติ ──
    const button = (x, y, w, h, label, onClick, { fill = '#FFD45E', size = 15, font = THAI_FONT, color = INK, icon } = {}) => {
      panel(ctx, x, y, w, h - 8, fill);
      if (icon) iconLabel(ctx, icon, label, x + w / 2, y + h / 2 - 3, { size, font, color });
      else text(ctx, label, x + w / 2, y + h / 2, { size, align: 'center', font, color });
      buttons.push({ x, y, w, h, onClick });
    };
    const inside = (m, x, y, w, h) => m.x >= x && m.x <= x + w && m.y >= y && m.y <= y + h;
    const slotBox = (x, y, s, selected) => {
      ctx.fillStyle = 'rgba(20,14,40,0.55)';
      ctx.fillRect(x, y, 40, 40);
      ctx.strokeStyle = selected ? '#FFFFFF' : 'rgba(255,255,255,0.35)';
      ctx.lineWidth = selected ? 3 : 2;
      ctx.strokeRect(x + 1, y + 1, 38, 38);
      if (s) {
        drawIcon(s.id, x + 4, y + 4, 32);
        if (s.n > 1 && !g.creative) text(ctx, String(s.n), x + 38, y + 32, { size: 9, align: 'right', color: '#FFFFFF', shadow: INK });
      }
    };

    const drawHud = () => {
      const p = g.p;
      // ใต้น้ำ / โดนตี
      if (get(Math.floor(p.x), Math.floor(p.y + EYE), Math.floor(p.z)) === WATER) {
        ctx.fillStyle = 'rgba(40,90,200,0.25)';
        ctx.fillRect(0, 0, W, H);
      }
      if (g.hurtT > 0) {
        ctx.fillStyle = `rgba(255,40,40,${g.hurtT * 0.5})`;
        ctx.fillRect(0, 0, W, H);
      }
      // เป้าเล็ง
      ctx.fillStyle = 'rgba(255,255,255,0.85)';
      ctx.fillRect(W / 2 - 1, H / 2 - 8, 2, 16);
      ctx.fillRect(W / 2 - 8, H / 2 - 1, 16, 2);

      // ของในมือ
      const s = g.inv[g.sel];
      if (s) {
        const sw = Math.sin((g.swing / 0.25) * Math.PI) * 30;
        ctx.save();
        ctx.translate(W - 150 - sw, H - 130 + sw * 0.6);
        ctx.rotate(-0.25 - sw * 0.01);
        drawIcon(s.id, 0, 0, 96);
        ctx.restore();
      }

      // ฮอตบาร์
      const hx = W / 2 - (9 * 42) / 2;
      const hy = H - 48;
      for (let i = 0; i < 9; i++) {
        slotBox(hx + i * 42, hy, g.inv[i], i === g.sel);
        buttons.push({ x: hx + i * 42, y: hy, w: 40, h: 40, onClick: () => selectSlot(i) });
      }
      if (s && g.selShow > 0) text(ctx, INFO[s.id].name, W / 2, hy - 46, { size: 15, align: 'center', font: THAI_FONT, color: '#FFFFFF', shadow: INK });
      // หัวใจ + ความอิ่ม
      if (!g.creative) {
        for (let i = 0; i < 10; i++) {
          const x = hx + i * 16, y = hy - 22;
          drawSprite(ctx, HEART, HEART_EMPTY_PAL, x, y, 2);
          if (g.hp >= i * 2 + 2) drawSprite(ctx, HEART, HEART_PAL, x, y, 2);
          else if (g.hp === i * 2 + 1) {
            ctx.save();
            ctx.beginPath();
            ctx.rect(x, y, 7, 14);
            ctx.clip();
            drawSprite(ctx, HEART, HEART_PAL, x, y, 2);
            ctx.restore();
          }
          const fx = hx + 9 * 42 - 2 - (i + 1) * 16;
          ctx.globalAlpha = g.food >= (i + 1) * 2 ? 1 : g.food === i * 2 + 1 ? 0.6 : 0.2;
          drawIcon(APPLE, fx, y - 2, 16);
          ctx.globalAlpha = 1;
        }
      } else text(ctx, g.fly ? 'โหมดสร้างสรรค์ · กำลังบิน (Space ขึ้น / Shift ลง)' : 'โหมดสร้างสรรค์ · กด Space 2 ครั้งเพื่อบิน', W / 2, hy - 14, { size: 13, align: 'center', font: THAI_FONT, color: '#FFFFFF', shadow: INK });

      const day = Math.floor(g.time / DAY_LEN) + 1;
      const dayStr = `วันที่ ${day}`;
      text(ctx, dayStr, 12, 18, { size: 14, font: THAI_FONT, color: '#FFFFFF', shadow: INK });
      const dayIcon = isNight() ? ICONS.MOON : ICONS.SUN;
      const dayX = 12 + ctx.measureText(dayStr).width + 8;
      drawSprite(ctx, dayIcon.rows, dayIcon.pal, dayX, 8, 2);
      text(ctx, `XYZ ${Math.floor(p.x)} ${Math.floor(p.y)} ${Math.floor(p.z)}`, 12, 38, { size: 8, color: '#FFFFFF', shadow: INK });

      g.toasts.forEach((t, i) => {
        ctx.globalAlpha = Math.min(1, t.life);
        text(ctx, t.msg, W / 2, 60 + i * 26, { size: 16, align: 'center', font: THAI_FONT, color: t.c, shadow: INK });
        ctx.globalAlpha = 1;
      });

      // ปุ่มมือถือ
      holdZones = [];
      if (touchUI) {
        const hz = (id, x, y, w, h, label, icon) => {
          const on = [...holds.values()].includes(id);
          ctx.globalAlpha = on ? 0.9 : 0.45;
          panel(ctx, x, y, w, h - 8, on ? '#FFFFFF' : '#E4D8FF');
          ctx.globalAlpha = 1;
          if (icon) iconLabel(ctx, icon, label, x + w / 2, y + h / 2 - 3, { size: 15, scale: label ? 2 : 3 });
          else text(ctx, label, x + w / 2, y + h / 2, { size: 15, align: 'center', font: THAI_FONT });
          holdZones.push({ id, x, y, w, h });
        };
        hz('fwd', 66, H - 170, 50, 48, '', ICONS.UP);
        hz('left', 12, H - 116, 50, 48, '', ICONS.PLAY_L);
        hz('back', 66, H - 116, 50, 48, '', ICONS.DOWN);
        hz('right', 120, H - 116, 50, 48, '', ICONS.PLAY);
        hz('jump', W - 80, H - 116, 66, 54, 'กระโดด');
        hz('mine', W - 80, H - 180, 66, 54, 'ขุด', ICONS.PICKAXE);
        hz('place', W - 152, H - 116, 66, 54, 'วาง', ICONS.BRICK);
        button(W - 66, 8, 54, 38, '', () => toggleInv(), { size: 16, fill: '#E4D8FF', icon: ICONS.BAG });
      }
      if (g.fade > 0) {
        ctx.fillStyle = `rgba(10,5,25,${Math.min(1, g.fade)})`;
        ctx.fillRect(0, 0, W, H);
      }
    };

    const selectSlot = (i) => {
      g.sel = i;
      g.selShow = 1.6;
      g.mine = null;
    };
    const requestLock = () => {
      if (touchUI) return;
      try {
        const r = ui.requestPointerLock();
        if (r && r.catch) r.catch(() => {});
      } catch { /* ignore */ }
    };
    const toggleInv = () => {
      invOpen = !invOpen;
      mining = false;
      useHeld = false;
      if (invOpen) {
        if (document.pointerLockElement) document.exitPointerLock();
      } else {
        if (cursor) { if (!g.creative) addItem(cursor.id, cursor.n); cursor = null; }
        requestLock();
      }
      sfx.click();
    };
    const clickSlot = (i, right) => {
      const s = g.inv[i];
      if (right && !cursor && s && s.n > 1) {
        const half = Math.ceil(s.n / 2);
        cursor = { id: s.id, n: half };
        s.n -= half;
      } else if (cursor && s && s.id === cursor.id && !g.creative) {
        const k = Math.min(cursor.n, 64 - s.n);
        s.n += k;
        cursor.n -= k;
        if (!cursor.n) cursor = null;
      } else {
        g.inv[i] = cursor;
        cursor = s;
      }
      sfx.click();
    };

    let hoverName = null;
    const drawInventory = () => {
      ctx.fillStyle = 'rgba(20,10,40,0.6)';
      ctx.fillRect(0, 0, W, H);
      panel(ctx, 16, 14, 768, 466, '#F4EFE6');
      text(ctx, 'กระเป๋า', 34, 38, { size: 18, font: THAI_FONT });
      text(ctx, 'คลิกเพื่อหยิบ/วาง · คลิกขวาแบ่งครึ่ง', 112, 39, { size: 12, font: THAI_FONT, color: '#7A6E99' });
      hoverName = null;
      const gx = 32;
      const slotPos = (i) => (i < 9 ? [gx + i * 44, 214] : [gx + ((i - 9) % 9) * 44, 58 + Math.floor((i - 9) / 9) * 44]);
      for (let i = 0; i < 36; i++) {
        const [x, y] = slotPos(i);
        ctx.fillStyle = '#8B8B95';
        ctx.fillRect(x, y, 40, 40);
        slotBox(x, y, g.inv[i], false);
        buttons.push({ x, y, w: 40, h: 40, onClick: (right) => clickSlot(i, right) });
        if (g.inv[i] && inside(mouse, x, y, 40, 40)) hoverName = INFO[g.inv[i].id].name;
      }
      text(ctx, 'ฮอตบาร์', gx, 206, { size: 11, font: THAI_FONT, color: '#7A6E99' });
      if (g.creative) {
        text(ctx, 'บล็อกทั้งหมด (คลิกเพื่อหยิบ 64 ชิ้น)', gx, 274, { size: 14, font: THAI_FONT });
        CREATIVE_ITEMS.forEach((id, k) => {
          const x = gx + (k % 9) * 44, y = 290 + Math.floor(k / 9) * 44;
          ctx.fillStyle = '#8B8B95';
          ctx.fillRect(x, y, 40, 40);
          slotBox(x, y, { id, n: 1 }, false);
          buttons.push({ x, y, w: 40, h: 40, onClick: () => { cursor = { id, n: 64 }; sfx.click(); } });
          if (inside(mouse, x, y, 40, 40)) hoverName = INFO[id].name;
        });
      } else {
        text(ctx, 'เคล็ดลับ', gx, 276, { size: 15, font: THAI_FONT, color: '#D44A4A' });
        [
          '• ตีต้นไม้ (คลิกซ้ายค้าง) → ท่อนไม้ → ไม้กระดาน → อีเต้อ',
          '• ตีหญ้าเตี้ยๆ ได้เมล็ด · ใช้จอบคลิกขวาที่ดินแล้วปลูก',
          '• ใบไม้อาจหล่นแอปเปิล/ต้นกล้า · ไก่ออกไข่ให้กิน',
          '• ถ่านหิน+ไม้ = คบเพลิง ให้แสงสว่างในถ้ำและในบ้าน',
          '• คริสตัลสีฟ้าอยู่ลึกใต้ดิน (ต้องใช้อีเต้อหินขึ้นไป)',
          '• กลางคืนมีวุ้นม่วงออกมา! สร้างบ้าน ทำดาบ หรือนอนบนเตียง',
        ].forEach((line, k) => text(ctx, line, gx, 302 + k * 24, { size: 13, font: THAI_FONT, color: '#5A4A80' }));
      }

      // คราฟต์
      const rx = 446;
      text(ctx, 'คราฟต์', rx, 38, { size: 18, font: THAI_FONT });
      RECIPES.forEach((r, k) => {
        const y = 52 + k * 21.5;
        const ok = canCraft(r);
        ctx.fillStyle = inside(mouse, rx, y, 322, 20) ? (ok ? '#C9E9B8' : '#E4D8FF') : ok ? '#E3F2D9' : '#ECE6F2';
        ctx.fillRect(rx, y, 322, 20);
        ctx.globalAlpha = ok ? 1 : 0.45;
        drawIcon(r.out[0], rx + 2, y + 1, 18);
        text(ctx, `${INFO[r.out[0]].name}${r.out[1] > 1 ? ` ×${r.out[1]}` : ''}`, rx + 26, y + 10, { size: 13, font: THAI_FONT });
        let ix = rx + 318;
        for (let j = r.need.length - 1; j >= 0; j--) {
          const [id, n] = r.need[j];
          text(ctx, `${n}`, ix, y + 11, { size: 8, align: 'right', color: g.creative || countItem(id) >= n ? INK : '#D44A4A' });
          ix -= 30;
          drawIcon(id, ix + 6, y + 2, 16);
          ix -= 8;
        }
        ctx.globalAlpha = 1;
        buttons.push({ x: rx, y, w: 322, h: 20, onClick: () => craft(r) });
        if (inside(mouse, rx + 200, y, 122, 20)) hoverName = r.need.map(([id, n]) => `${INFO[id].name} ×${n}`).join(' + ');
      });
      button(668, 440, 100, 36, 'ปิด (E)', () => toggleInv(), { size: 13, fill: '#E4D8FF' });

      if (cursor) {
        drawIcon(cursor.id, mouse.x - 16, mouse.y - 16, 32);
        if (cursor.n > 1 && !g.creative) text(ctx, String(cursor.n), mouse.x + 16, mouse.y + 12, { size: 9, align: 'right', color: '#FFFFFF', shadow: INK });
      } else if (hoverName) {
        ctx.font = `13px ${THAI_FONT}`;
        const w = ctx.measureText(hoverName).width + 16;
        const tx = Math.min(mouse.x + 12, W - w - 4);
        ctx.fillStyle = 'rgba(20,10,40,0.92)';
        ctx.fillRect(tx, mouse.y - 26, w, 24);
        text(ctx, hoverName, tx + 8, mouse.y - 14, { size: 13, font: THAI_FONT, color: '#FFFFFF' });
      }
    };

    const drawPause = () => {
      ctx.fillStyle = 'rgba(20,10,40,0.55)';
      ctx.fillRect(0, 0, W, H);
      panel(ctx, 220, 120, 360, 250);
      text(ctx, 'หยุดชั่วคราว', 400, 156, { size: 22, align: 'center', font: THAI_FONT });
      button(250, 186, 300, 48, 'เล่นต่อ', () => requestLock(), { size: 17, fill: '#6BD66B', icon: ICONS.PLAY });
      button(250, 244, 300, 44, 'บันทึกแล้วออกไปหน้าแรก', () => { saveGame(); screen = 'title'; sfx.click(); }, { size: 15, fill: '#E4D8FF', icon: ICONS.DISK });
      text(ctx, 'WASD เดิน · Space กระโดด · Shift วิ่ง · E กระเป๋า', 400, 318, { size: 13, align: 'center', font: THAI_FONT, color: '#5A4A80' });
      text(ctx, 'คลิกซ้ายค้าง ขุด/ตี · คลิกขวา วาง/ใช้/กิน · 1–9 เลือกของ', 400, 340, { size: 13, align: 'center', font: THAI_FONT, color: '#5A4A80' });
    };

    const drawTitle = () => {
      // กล้องหมุนรอบโลก
      const a = clock * 0.05;
      g.p.x = WX / 2 + Math.cos(a) * 30;
      g.p.z = WZ / 2 + Math.sin(a) * 30;
      g.p.y = WY - 4;
      g.p.yaw = -a + Math.PI / 2 + Math.PI;
      g.p.pitch = -0.3;
      ctx.fillStyle = 'rgba(20,10,40,0.25)';
      ctx.fillRect(0, 0, W, H);
      text(ctx, 'BLOCK LAND 3D', W / 2, 74, { size: 30, align: 'center', color: '#8CE3A8', shadow: INK });
      text(ctx, 'ขุด · สร้าง · ปลูก · คราฟต์ · เอาตัวรอด', W / 2, 114, { size: 18, align: 'center', font: THAI_FONT, color: '#FFFFFF', shadow: INK });
      let y = 150;
      if (hasSave) {
        button(220, y, 360, 50, 'เล่นต่อ (โลกที่เซฟไว้)', () => { pending = { type: 'continue' }; screen = 'loading'; }, { size: 17, fill: '#6BD66B', icon: ICONS.PLAY });
        y += 62;
      }
      text(ctx, hasSave ? 'หรือสร้างโลกใหม่ (โลกเดิมจะหาย!)' : 'เลือกโหมดสร้างโลกใหม่', W / 2, y + 8, { size: 14, align: 'center', font: THAI_FONT, color: '#FFFFFF', shadow: INK });
      button(220, y + 24, 175, 50, 'เอาชีวิตรอด', () => { pending = { type: 'new', mode: 'survival' }; screen = 'loading'; }, { size: 15, fill: '#FFD45E', icon: ICONS.PICKAXE });
      button(405, y + 24, 175, 50, 'สร้างสรรค์', () => { pending = { type: 'new', mode: 'creative' }; screen = 'loading'; }, { size: 15, fill: '#7FD8FF', icon: ICONS.BRICK });
      panel(ctx, 150, 372, 500, 100, 'rgba(255,251,242,0.92)');
      [
        'WASD = เดิน · เมาส์ = มองรอบตัว · Space = กระโดด/ว่ายน้ำ · Shift = วิ่ง',
        'คลิกซ้ายค้าง = ขุด/ตี · คลิกขวา = วางบล็อก/เปิดประตู/กิน',
        'E = กระเป๋า + คราฟต์ · 1–9 หรือ ล้อเมาส์ = เลือกของ · Esc = หยุด',
      ].forEach((l, i) => text(ctx, l, W / 2, 396 + i * 24, { size: 13, align: 'center', font: THAI_FONT }));
    };

    const startPending = () => {
      const pd = pending;
      pending = null;
      if (pd.type === 'continue') {
        loadWorld(readSave(), 0);
      } else {
        const s = readSave();
        // ถ้ายังไม่เคยเซฟ ใช้โลก (seed) เดียวกับที่โชว์อยู่บนหน้าแรก
        loadWorld(null, s || g.started ? Math.floor(Math.random() * 1e9) : seed);
        g.mode = pd.mode;
        g.creative = pd.mode === 'creative';
        if (g.creative) [GRASS, DIRT, STONE, PLANKS, GLASS, STONEBRICK, DOOR, TORCH, PINK].forEach((id, i) => (g.inv[i] = { id, n: 64 }));
        localStorage.removeItem(SAVE_KEY);
      }
      g.started = true;
      screen = 'play';
      sfx.start();
      toast(g.creative ? 'โหมดสร้างสรรค์: บล็อกไม่จำกัด! กด Space 2 ครั้งเพื่อบิน' : 'คลิกซ้ายค้างที่ต้นไม้เพื่อเก็บไม้ แล้วกด E เพื่อคราฟต์', '#FFFFFF');
      if (!touchUI) requestLock();
      saveGame();
    };

    // ── ลูปหลัก ──
    let raf;
    let last = performance.now();
    const loop = (now) => {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      clock += dt;
      buttons = [];
      ctx.clearRect(0, 0, W, H);
      if (screen === 'loading') {
        renderWorld();
        ctx.fillStyle = 'rgba(20,10,40,0.85)';
        ctx.fillRect(0, 0, W, H);
        text(ctx, 'กำลังสร้างโลก…', W / 2, H / 2, { size: 22, align: 'center', font: THAI_FONT, color: '#FFFFFF' });
        if (pending && pending.shown) startPending();
        else if (pending) pending.shown = true;
      } else {
        const paused = screen === 'play' && !locked && !invOpen && !touchUI;
        if (screen === 'play' && !paused) update(dt);
        else if (screen === 'title') g.time += dt * 4;
        // สร้างโมเดล chunk ที่เปลี่ยน (ใกล้ผู้เล่นก่อน)
        if (dirty.size) {
          const pcx = Math.floor(g.p.x / CS), pcz = Math.floor(g.p.z / CS);
          const list = [...dirty].sort((a, b) => Math.hypot((a % 100) - pcx, Math.floor(a / 100) - pcz) - Math.hypot((b % 100) - pcx, Math.floor(b / 100) - pcz));
          for (const k of list.slice(0, 6)) { buildMesh(k); dirty.delete(k); }
        }
        if (screen === 'title') { highlight.visible = false; crack.visible = false; }
        renderWorld();
        if (screen === 'title') drawTitle();
        else {
          drawHud();
          if (invOpen) drawInventory();
          else if (paused) drawPause();
        }
      }
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);

    // ── ควบคุม ──
    const onLockChange = () => {
      const was = locked;
      locked = document.pointerLockElement === ui;
      if (was && !locked) {
        mining = false;
        useHeld = false;
        Object.keys(keys).forEach((k) => (keys[k] = false));
        if (screen === 'play' && !invOpen) saveGame();
      }
    };
    const onKeyDown = (e) => {
      if (screen !== 'play') return;
      const c = e.code;
      if (c === 'KeyE' || c === 'KeyI') { if (!e.repeat) toggleInv(); e.preventDefault(); return; }
      if (c === 'Escape' && invOpen) { toggleInv(); return; }
      if (/^Digit[1-9]$/.test(c)) { selectSlot(Number(c.slice(5)) - 1); return; }
      if (c === 'Space' && !e.repeat && g.creative) {
        const now = performance.now();
        if (now - g.lastSpace < 300) { g.fly = !g.fly; g.p.vy = 0; toast(g.fly ? 'บิน!' : 'เลิกบิน'); }
        g.lastSpace = now;
      }
      keys[c] = true;
      if (['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(c)) e.preventDefault();
    };
    const onKeyUp = (e) => { keys[e.code] = false; };
    const hitButton = (list, pt) => {
      for (let i = list.length - 1; i >= 0; i--) if (inside(pt, list[i].x, list[i].y, list[i].w, list[i].h)) return list[i];
      return null;
    };
    const onMouseDown = (e) => {
      if (touchUI) return;
      e.preventDefault();
      if (locked && screen === 'play' && !invOpen) {
        if (e.button === 0) { mining = true; attack(); }
        else if (e.button === 2) { useHeld = true; g.useCd = 0; }
        return;
      }
      const pt = toGame(ui, e, W, H);
      mouse = pt;
      const b = hitButton(buttons, pt);
      if (b) { b.onClick(e.button === 2); return; }
      if (screen === 'play' && !invOpen) requestLock();
    };
    const onMouseUp = (e) => {
      if (e.button === 0) mining = false;
      if (e.button === 2) useHeld = false;
    };
    const onMouseMove = (e) => {
      if (locked && screen === 'play') {
        g.p.yaw -= e.movementX * 0.0024;
        g.p.pitch = Math.max(-1.55, Math.min(1.55, g.p.pitch - e.movementY * 0.0024));
      } else if (!touchUI) mouse = toGame(ui, e, W, H);
    };
    const onWheel = (e) => {
      if (screen !== 'play' || invOpen) return;
      e.preventDefault();
      selectSlot((g.sel + (e.deltaY > 0 ? 1 : 8)) % 9);
    };
    // สัมผัส (มือถือ/แท็บเล็ต)
    const onPointerDown = (e) => {
      if (e.pointerType === 'mouse') return;
      e.preventDefault();
      touchUI = true;
      const pt = toGame(ui, e, W, H);
      mouse = pt;
      const z = hitButton(holdZones, pt);
      if (z) {
        holds.set(e.pointerId, z.id);
        if (z.id === 'place') { useHeld = true; g.useCd = 0; }
        if (z.id === 'mine') attack();
        return;
      }
      const b = hitButton(buttons, pt);
      if (b) { b.onClick(false); return; }
      if (screen === 'play' && !invOpen) touchLook.set(e.pointerId, { x: e.clientX, y: e.clientY });
    };
    const onPointerMove = (e) => {
      if (e.pointerType === 'mouse') return;
      const l = touchLook.get(e.pointerId);
      if (l && screen === 'play') {
        g.p.yaw -= (e.clientX - l.x) * 0.006;
        g.p.pitch = Math.max(-1.55, Math.min(1.55, g.p.pitch - (e.clientY - l.y) * 0.006));
        l.x = e.clientX;
        l.y = e.clientY;
      } else mouse = toGame(ui, e, W, H);
    };
    const onPointerUp = (e) => {
      if (holds.get(e.pointerId) === 'place') useHeld = false;
      holds.delete(e.pointerId);
      touchLook.delete(e.pointerId);
    };
    const onMenu = (e) => e.preventDefault();
    const onHide = () => { if (document.hidden) saveGame(); };
    const onBlur = () => {
      Object.keys(keys).forEach((k) => (keys[k] = false));
      mining = false;
      useHeld = false;
      holds.clear();
    };

    document.addEventListener('pointerlockchange', onLockChange);
    document.addEventListener('visibilitychange', onHide);
    document.addEventListener('mousemove', onMouseMove);
    document.addEventListener('mouseup', onMouseUp);
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    window.addEventListener('blur', onBlur);
    ui.addEventListener('mousedown', onMouseDown);
    ui.addEventListener('wheel', onWheel, { passive: false });
    ui.addEventListener('contextmenu', onMenu);
    ui.addEventListener('pointerdown', onPointerDown);
    ui.addEventListener('pointermove', onPointerMove);
    ui.addEventListener('pointerup', onPointerUp);
    ui.addEventListener('pointercancel', onPointerUp);

    return () => {
      cancelAnimationFrame(raf);
      saveGame();
      if (document.pointerLockElement) document.exitPointerLock();
      ro.disconnect();
      document.removeEventListener('pointerlockchange', onLockChange);
      document.removeEventListener('visibilitychange', onHide);
      document.removeEventListener('mousemove', onMouseMove);
      document.removeEventListener('mouseup', onMouseUp);
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      window.removeEventListener('blur', onBlur);
      ui.removeEventListener('mousedown', onMouseDown);
      ui.removeEventListener('wheel', onWheel);
      ui.removeEventListener('contextmenu', onMenu);
      ui.removeEventListener('pointerdown', onPointerDown);
      ui.removeEventListener('pointermove', onPointerMove);
      ui.removeEventListener('pointerup', onPointerUp);
      ui.removeEventListener('pointercancel', onPointerUp);
      scene.traverse((o) => {
        if (o.geometry) o.geometry.dispose();
        if (o.material) (Array.isArray(o.material) ? o.material : [o.material]).forEach((m) => m.dispose());
      });
      atlas.dispose();
      atlasSRGB.dispose();
      crackTex.dispose();
      renderer.dispose();
    };
  }, []);

  const W_ = W, H_ = H;
  return (
    <div
      ref={wrapRef}
      style={{ position: 'relative', aspectRatio: `${W_} / ${H_}`, width: `min(100%, calc((100svh - var(--game-chrome, 250px)) * ${W_ / H_}))`, margin: '0 auto', background: '#000' }}
    >
      <canvas ref={glRef} style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', display: 'block' }} />
      <canvas
        ref={uiRef}
        style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', display: 'block', touchAction: 'none', cursor: 'default' }}
        aria-label="เกม Block Land 3D: โลกบล็อกสามมิติ ขุด สร้างบ้าน ปลูกพืช คราฟต์ของ"
        role="img"
      />
    </div>
  );
}

function mulberry(a) {
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
