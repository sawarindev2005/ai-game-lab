// ─────────────────────────────────────────────────────────────
//  BLOCK LAND 3D: บล็อก, ลายบล็อก, การสร้างโลก และการแปลงโลกเป็นโมเดล 3 มิติ
// ─────────────────────────────────────────────────────────────
export const WX = 128; // กว้าง (บล็อก)
export const WZ = 128; // ยาว
export const WY = 48; // สูง
export const CS = 16; // ขนาด chunk
export const SEA = 13; // ระดับน้ำ

// ── รหัสบล็อก ──
export const AIR = 0, GRASS = 1, DIRT = 2, STONE = 3, LOG = 4, LEAVES = 5, PLANKS = 6, SAND = 7, COAL_ORE = 8, GEM_ORE = 9,
  GLASS = 10, BRICK = 11, FARMLAND = 12, BEDROCK = 13, PINK = 14, YELLOW = 15, BLUE = 16, DOOR_B = 17, DOOR_T = 18,
  TORCH = 19, STONEBRICK = 20, BED = 21, TABLE = 22, FLOWER_R = 23, FLOWER_Y = 24, TALLGRASS = 25, SAPLING = 26,
  WHEAT0 = 27, WHEAT1 = 28, WHEAT2 = 29, WHEAT3 = 30, WATER = 31;
// ── รหัสไอเทม ──
export const SEEDS = 100, WHEAT = 101, BREAD = 102, APPLE = 103, EGG = 104, COAL = 105, GEM = 106,
  PICK_WOOD = 107, PICK_STONE = 108, PICK_GEM = 109, HOE = 110, DOOR = 111,
  SWORD_WOOD = 112, SWORD_STONE = 113, SWORD_GEM = 114, JELLY = 115;

// ── ลายบล็อก (atlas 16×4 ช่อง ช่องละ 16×16 px) ──
export const TS = 16;
export const ATLAS_COLS = 16;
export const ATLAS_ROWS = 4;
let nextTile = 0;
const TILE = {};
const tileOf = (name) => (TILE[name] ??= nextTile++);

function mulberry32(a) {
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
export { mulberry32 };

const hex = (h) => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];

// ลาย pixel 8×8 (ขยาย 2 เท่าเป็น 16×16)
const R = {
  door_b: ['dPPPPPPd', 'dPddddPd', 'dPdPPdPd', 'dPdPPdPd', 'dPddddPd', 'dPPPPkPd', 'dPPPPPPd', 'dddddddd'],
  door_t: ['dddddddd', 'dPPPPPPd', 'dPwwwwPd', 'dPwbbwPd', 'dPwbbwPd', 'dPwwwwPd', 'dPPPPPPd', 'dPPPPPPd'],
  torch: ['........', '...YY...', '..YOOY..', '...OO...', '...ww...', '...ww...', '...ww...', '...ww...'],
  flower_r: ['........', '..P.P...', '...Y....', '..P.P...', '...G....', '..GG.G..', '...GGG..', '...G....'],
  flower_y: ['........', '..Y.Y...', '...O....', '..Y.Y...', '...G....', '..GG.G..', '...GGG..', '...G....'],
  tallgrass: ['........', '........', '..G...G.', '.G..G.G.', '.G.GG.G.', 'G.G.G.G.', 'GG.GGGG.', '.GGGGGG.'],
  sapling: ['........', '..LL....', '.LLLL.L.', '..LLLLL.', '....L...', '...LW...', '....W...', '...WW...'],
  wheat0: ['........', '........', '........', '........', '........', '..g..g..', '.g..g...', '.g..g...'],
  wheat1: ['........', '........', '........', '..g...g.', '.g..g.g.', '.g..g.g.', '.G.gG.G.', '.G.GG.G.'],
  wheat2: ['........', '..g...g.', '.gg.g.gg', '.g..g.g.', '.G.gG.G.', '.G.GG.G.', '.G.GG.G.', '.G.GG.G.'],
  wheat3: ['.Y..Y.Y.', 'YyY.YYyY', '.Y.yYYY.', '.Y..Y.Y.', '.G.YG.G.', '.G.GG.G.', '.G.GG.G.', '.G.GG.G.'],
  seeds: ['........', '..s.....', '.....s..', '...s....', '.s....s.', '....s...', '..s..s..', '........'],
  wheat: ['....Y.Y.', '...YYY..', '..YYY...', '.YYY....', '..g.....', '.g......', 'g.......', '........'],
  bread: ['........', '..BBBB..', '.BbBBbB.', 'BBBBBBBB', 'BbBBbBBB', 'BBBBBBBB', '.dddddd.', '........'],
  apple: ['...dG...', '..RdGG..', '.RRRRRR.', 'RRWRRRRR', 'RWRRRRRR', 'RRRRRRRR', '.RRRRRR.', '..RRRR..'],
  egg: ['........', '...WW...', '..WWWW..', '.WWWWsW.', '.WWWWWW.', '.WWWWWW.', '..WWWW..', '........'],
  coal: ['........', '..KK....', '.KkKKK..', '.KKKKkK.', 'KKkKKKK.', '.KKKKK..', '..KK....', '........'],
  gem: ['........', '...BB...', '..BhBB..', '.BhBBBB.', '.BBBBbB.', '..BBbB..', '...BB...', '........'],
  pick: ['..HHHH..', '.H..wHH.', '....w.H.', '...w..H.', '..w.....', '.w......', 'w.......', '........'],
  hoe: ['..HHH...', '....wH..', '....w...', '...w....', '..w.....', '.w......', 'w.......', '........'],
  sword: ['......HH', '.....HhH', '....HhH.', '...HhH..', '.wHhH...', '..wH....', '.w.w....', 'w.......'],
  jelly: ['........', '..JJJJ..', '.JjJJJJ.', '.JJJJJJ.', '.JKJJKJ.', '.JJJJJJ.', '..JJJJ..', '........'],
};

const NOISE = {
  grass: ['#5FAE3E', '#6BBF47', '#559E37', '#74C651', '#5FAE3E'],
  dirt: ['#8B5E3C', '#7A5134', '#96693F', '#6E482E', '#8B5E3C'],
  stone: ['#8E8E96', '#7F7F88', '#9A9AA2', '#74747C', '#8E8E96'],
  sand: ['#E8D9A0', '#DCCB8E', '#F0E3B0', '#E8D9A0'],
  leaves: ['#3E8E35', '#337A2C', '#4CA142', '#3E8E35', '#2A6623'],
  bedrock: ['#3A3A3A', '#555555', '#222222', '#444444'],
  water: ['#3F76E4', '#4A84EE', '#3568D0', '#3F76E4'],
};

export function buildAtlas() {
  const cvs = document.createElement('canvas');
  cvs.width = ATLAS_COLS * TS;
  cvs.height = ATLAS_ROWS * TS;
  const ctx = cvs.getContext('2d');
  const img = ctx.createImageData(cvs.width, cvs.height);
  const put = (t, x, y, color) => {
    if (!color) return;
    const tx = (t % ATLAS_COLS) * TS + x;
    const ty = Math.floor(t / ATLAS_COLS) * TS + y;
    const i = (ty * cvs.width + tx) * 4;
    const [r, g, b] = hex(color);
    img.data[i] = r; img.data[i + 1] = g; img.data[i + 2] = b; img.data[i + 3] = 255;
  };
  const noise = (name, cols, seed) => {
    const t = tileOf(name);
    const rng = mulberry32(seed);
    for (let y = 0; y < TS; y++) for (let x = 0; x < TS; x++) put(t, x, y, cols[Math.floor(rng() * cols.length)]);
    return t;
  };
  const rows8 = (name, rows, pal) => {
    const t = tileOf(name);
    rows.forEach((row, y) => row.split('').forEach((ch, x) => {
      const c = pal[ch];
      if (ch === '.' || !c) return;
      put(t, x * 2, y * 2, c); put(t, x * 2 + 1, y * 2, c); put(t, x * 2, y * 2 + 1, c); put(t, x * 2 + 1, y * 2 + 1, c);
    }));
    return t;
  };
  const paint = (name, fn, seed = 1) => {
    const t = tileOf(name);
    const rng = mulberry32(seed);
    for (let y = 0; y < TS; y++) for (let x = 0; x < TS; x++) put(t, x, y, fn(x, y, rng));
    return t;
  };
  const pickc = (cols, rng) => cols[Math.floor(rng() * cols.length)];

  noise('grass_top', NOISE.grass, 1);
  paint('grass_side', (x, y, r) => (y < 3 || (y === 3 && r() < 0.6) || (y === 4 && r() < 0.25) ? pickc(NOISE.grass, r) : pickc(NOISE.dirt, r)), 2);
  noise('dirt', NOISE.dirt, 3);
  noise('stone', NOISE.stone, 4);
  paint('log_side', (x, y, r) => (x % 4 === 1 || (x % 4 === 3 && r() < 0.3) ? '#5A3D23' : r() < 0.15 ? '#7A5532' : '#6B4A2B'), 5);
  paint('log_top', (x, y) => {
    const d = Math.max(Math.abs(x - 7.5), Math.abs(y - 7.5));
    return d > 6.5 ? '#6B4A2B' : Math.floor(d) % 2 ? '#A47843' : '#B8894F';
  }, 6);
  noise('leaves', NOISE.leaves, 7);
  paint('planks', (x, y, r) => (y % 4 === 3 ? '#8A6236' : (x === (Math.floor(y / 4) % 2 ? 4 : 11) && y % 4 !== 3) ? '#8A6236' : r() < 0.2 ? '#A87A45' : '#B98A50'), 8);
  noise('sand', NOISE.sand, 9);
  paint('coal_ore', (x, y, r) => {
    const spot = [[3, 3], [11, 5], [5, 11], [12, 12]].some(([sx, sy]) => (x - sx) ** 2 + (y - sy) ** 2 < 3.2);
    return spot ? (r() < 0.5 ? '#2B2B2B' : '#3A3A3A') : pickc(NOISE.stone, r);
  }, 10);
  paint('gem_ore', (x, y, r) => {
    const spot = [[4, 4], [11, 7], [6, 12]].some(([sx, sy]) => (x - sx) ** 2 + (y - sy) ** 2 < 3.2);
    return spot ? (r() < 0.5 ? '#5FE0E8' : '#2FB8C8') : pickc(NOISE.stone, r);
  }, 11);
  paint('glass', (x, y) => (x === 0 || y === 0 || x === 15 || y === 15 ? '#DDF4FF' : (x - y === 3 || x - y === 4) && x > 4 && x < 10 ? '#FFFFFF' : null), 12);
  paint('brick', (x, y, r) => (y % 4 === 3 || x === ((Math.floor(y / 4) % 2) ? 3 : 11) ? '#C9BFB4' : r() < 0.25 ? '#B55E48' : '#A5503C'), 13);
  paint('farmland', (x, y, r) => (y % 4 === 0 ? '#3E2814' : r() < 0.3 ? '#4A3019' : '#5A3B22'), 14);
  noise('bedrock', NOISE.bedrock, 15);
  const pastel = (name, c, d) => paint(name, (x, y, r) => (x === 0 || y === 0 || x === 15 || y === 15 ? d : (x < 4 && y < 4 && x + y < 4 ? '#FFFFFF' : r() < 0.12 ? d : c)), 16);
  pastel('pink', '#FF9EBB', '#E0708F');
  pastel('yellow', '#FFD86A', '#E0B040');
  pastel('blue', '#8ADCFF', '#4AA8D8');
  const DOOR_PAL = { d: '#5A3D23', P: '#B98A50', k: '#FFD45E', w: '#5A3D23', b: '#BFE9FF' };
  rows8('door_b', R.door_b, DOOR_PAL);
  rows8('door_t', R.door_t, DOOR_PAL);
  rows8('torch', R.torch, { Y: '#FFE27A', O: '#FF8A3D', w: '#6B4A2B' });
  paint('stonebrick', (x, y, r) => (y % 8 === 7 || x === (Math.floor(y / 8) % 2 ? 0 : 8) ? '#5E5E66' : pickc(['#8E8E96', '#86868E', '#96969E'], r)), 17);
  paint('bed_top', (x, y) => (y < 5 ? (x === 0 || x === 15 ? '#D8D8E0' : '#FFFFFF') : (x === 0 || x === 15 || y === 15 ? '#B83A3A' : y % 3 === 0 ? '#D44A4A' : '#E05555')), 18);
  paint('bed_side', (x, y) => (y < 9 ? (y < 2 ? '#F0F0F5' : '#D44A4A') : y < 12 ? '#B98A50' : x < 3 || x > 12 ? '#8A6236' : null), 19);
  paint('table_top', (x, y, r) => (x === 0 || y === 0 || x === 15 || y === 15 ? '#6B4A2B' : x % 5 === 0 || y % 5 === 0 ? '#8A6236' : r() < 0.2 ? '#A87A45' : '#B98A50'), 20);
  paint('table_side', (x, y) => (y < 4 ? (y === 3 ? '#6B4A2B' : '#B98A50') : x < 3 || x > 12 ? '#8A6236' : y === 9 ? '#8A6236' : '#5A3D23'), 21);
  rows8('flower_r', R.flower_r, { P: '#FF7BA6', Y: '#FFD45E', G: '#3E8E35' });
  rows8('flower_y', R.flower_y, { Y: '#FFD45E', O: '#FF8A3D', G: '#3E8E35' });
  rows8('tallgrass', R.tallgrass, { G: '#6BBF47' });
  rows8('sapling', R.sapling, { L: '#3E8E35', W: '#6B4A2B' });
  const WP = { g: '#6BBF47', G: '#3E8E35', Y: '#E8C24A', y: '#C9A030' };
  ['wheat0', 'wheat1', 'wheat2', 'wheat3'].forEach((n) => rows8(n, R[n], WP));
  noise('water', NOISE.water, 22);
  rows8('i_seeds', R.seeds, { s: '#C9A030' });
  rows8('i_wheat', R.wheat, { Y: '#E8C24A', g: '#3E8E35' });
  rows8('i_bread', R.bread, { B: '#C98A4B', b: '#E8B060', d: '#8A5A2A' });
  rows8('i_apple', R.apple, { d: '#6B4A2B', G: '#3E8E35', R: '#E0403A', W: '#FFB0A0' });
  rows8('i_egg', R.egg, { W: '#F5EBD8', s: '#D8CBB0' });
  rows8('i_coal', R.coal, { K: '#222222', k: '#555555' });
  rows8('i_gem', R.gem, { B: '#5FE0E8', h: '#FFFFFF', b: '#2FB8C8' });
  rows8('i_pick_wood', R.pick, { H: '#B98A50', w: '#6B4A2B' });
  rows8('i_pick_stone', R.pick, { H: '#8E8E96', w: '#6B4A2B' });
  rows8('i_pick_gem', R.pick, { H: '#5FE0E8', w: '#6B4A2B' });
  rows8('i_hoe', R.hoe, { H: '#8E8E96', w: '#6B4A2B' });
  rows8('i_door', R.door_b, DOOR_PAL);
  rows8('i_sword_wood', R.sword, { H: '#8A6236', h: '#B98A50', w: '#5A3D23' });
  rows8('i_sword_stone', R.sword, { H: '#6E6E76', h: '#9A9AA2', w: '#5A3D23' });
  rows8('i_sword_gem', R.sword, { H: '#2FB8C8', h: '#9FF0F5', w: '#5A3D23' });
  rows8('i_jelly', R.jelly, { J: '#B07CE8', j: '#E0C8FF', K: '#3A2060' });

  ctx.putImageData(img, 0, 0);
  return cvs;
}

// เรียก buildAtlas ครั้งเดียวเพื่อจองเลขช่องลายให้ครบ (ใช้ใน INFO ด้านล่าง)
const T = new Proxy({}, { get: (_, name) => tileOf(name) });

// ── ข้อมูลบล็อก ──
// tex: [+x, -x, +y(บน), -y(ล่าง), +z, -z]
const all = (t) => [t, t, t, t, t, t];
const tsb = (top, side, bottom) => [side, side, top, bottom, side, side];
export const INFO = {};
const def = (id, o) => (INFO[id] = { id, solid: true, opaque: true, shape: 'cube', hard: 0.6, pick: false, place: true, ...o });
const PLANT = { solid: false, opaque: false, shape: 'cross', hard: 0.05, ground: [GRASS, DIRT], replace: false };

// ลำดับนี้ต้องตรงกับลำดับวาดใน buildAtlas (ใช้ชื่อเหมือนกัน)
[
  'grass_top', 'grass_side', 'dirt', 'stone', 'log_side', 'log_top', 'leaves', 'planks', 'sand', 'coal_ore', 'gem_ore', 'glass', 'brick',
  'farmland', 'bedrock', 'pink', 'yellow', 'blue', 'door_b', 'door_t', 'torch', 'stonebrick', 'bed_top', 'bed_side', 'table_top', 'table_side',
  'flower_r', 'flower_y', 'tallgrass', 'sapling', 'wheat0', 'wheat1', 'wheat2', 'wheat3', 'water', 'i_seeds', 'i_wheat', 'i_bread', 'i_apple',
  'i_egg', 'i_coal', 'i_gem', 'i_pick_wood', 'i_pick_stone', 'i_pick_gem', 'i_hoe', 'i_door', 'i_sword_wood', 'i_sword_stone', 'i_sword_gem', 'i_jelly',
].forEach(tileOf);

def(GRASS, { name: 'หญ้า', hard: 0.6, tex: tsb(T.grass_top, T.grass_side, T.dirt), drop: DIRT, sound: 'grass' });
def(DIRT, { name: 'ดิน', hard: 0.5, tex: all(T.dirt), sound: 'grass' });
def(STONE, { name: 'หิน', hard: 1.5, pick: true, tex: all(T.stone) });
def(LOG, { name: 'ท่อนไม้', hard: 1.2, tex: tsb(T.log_top, T.log_side, T.log_top), sound: 'wood' });
def(LEAVES, { name: 'ใบไม้', hard: 0.25, opaque: false, tex: all(T.leaves), sound: 'grass' });
def(PLANKS, { name: 'ไม้กระดาน', hard: 1.0, tex: all(T.planks), sound: 'wood' });
def(SAND, { name: 'ทราย', hard: 0.5, tex: all(T.sand), sound: 'grass' });
def(COAL_ORE, { name: 'แร่ถ่าน', hard: 2.0, pick: true, tex: all(T.coal_ore), drop: COAL });
def(GEM_ORE, { name: 'แร่คริสตัล', hard: 3.0, pick: true, tex: all(T.gem_ore), drop: GEM, glow: 7 });
def(GLASS, { name: 'กระจก', hard: 0.4, opaque: false, tex: all(T.glass) });
def(BRICK, { name: 'อิฐแดง', hard: 2.0, pick: true, tex: all(T.brick) });
def(FARMLAND, { name: 'ดินไถ', hard: 0.5, tex: tsb(T.farmland, T.dirt, T.dirt), drop: DIRT, sound: 'grass' });
def(BEDROCK, { name: 'หินแข็ง', hard: Infinity, tex: all(T.bedrock), place: false });
def(PINK, { name: 'บล็อกชมพู', hard: 1.2, pick: true, tex: all(T.pink) });
def(YELLOW, { name: 'บล็อกเหลือง', hard: 1.2, pick: true, tex: all(T.yellow) });
def(BLUE, { name: 'บล็อกฟ้า', hard: 1.2, pick: true, tex: all(T.blue) });
def(STONEBRICK, { name: 'อิฐหิน', hard: 1.8, pick: true, tex: all(T.stonebrick) });
def(DOOR_B, { name: 'ประตู', hard: 1.0, shape: 'door', opaque: false, place: false, tex: all(T.door_b), drop: DOOR, sound: 'wood' });
def(DOOR_T, { name: 'ประตู', hard: 1.0, shape: 'door', opaque: false, place: false, tex: all(T.door_t), drop: DOOR, sound: 'wood' });
def(TORCH, { name: 'คบเพลิง', hard: 0.05, solid: false, opaque: false, shape: 'cross', tex: all(T.torch), glow: 14, needsSupport: true });
def(BED, { name: 'เตียง', hard: 0.5, solid: false, opaque: false, shape: 'bed', tex: tsb(T.bed_top, T.bed_side, T.planks), sound: 'wood' });
def(TABLE, { name: 'โต๊ะไม้', hard: 1.0, tex: tsb(T.table_top, T.table_side, T.planks), sound: 'wood' });
def(FLOWER_R, { name: 'ดอกไม้ชมพู', ...PLANT, tex: all(T.flower_r) });
def(FLOWER_Y, { name: 'ดอกไม้เหลือง', ...PLANT, tex: all(T.flower_y) });
def(TALLGRASS, { name: 'ต้นหญ้า', ...PLANT, place: false, replace: true, tex: all(T.tallgrass) });
def(SAPLING, { name: 'ต้นกล้า', ...PLANT, tex: all(T.sapling) });
const CROP = { ...PLANT, ground: [FARMLAND], place: false, name: 'ข้าวสาลี' };
def(WHEAT0, { ...CROP, tex: all(T.wheat0) });
def(WHEAT1, { ...CROP, tex: all(T.wheat1) });
def(WHEAT2, { ...CROP, tex: all(T.wheat2) });
def(WHEAT3, { ...CROP, tex: all(T.wheat3) });
def(WATER, { name: 'น้ำ', solid: false, opaque: false, shape: 'water', hard: Infinity, place: false, replace: true, tex: all(T.water) });

const item = (id, o) => (INFO[id] = { id, solid: false, place: false, ...o });
item(SEEDS, { name: 'เมล็ดพันธุ์', placeAs: WHEAT0, icon: T.i_seeds });
item(WHEAT, { name: 'รวงข้าว', icon: T.i_wheat });
item(BREAD, { name: 'ขนมปัง', food: 10, icon: T.i_bread });
item(APPLE, { name: 'แอปเปิล', food: 4, icon: T.i_apple });
item(EGG, { name: 'ไข่ไก่', food: 4, icon: T.i_egg });
item(JELLY, { name: 'เยลลี่', food: 6, icon: T.i_jelly });
item(COAL, { name: 'ถ่านหิน', icon: T.i_coal });
item(GEM, { name: 'คริสตัล', icon: T.i_gem });
item(PICK_WOOD, { name: 'อีเต้อไม้', power: 2, icon: T.i_pick_wood });
item(PICK_STONE, { name: 'อีเต้อหิน', power: 4, icon: T.i_pick_stone });
item(PICK_GEM, { name: 'อีเต้อคริสตัล', power: 7, icon: T.i_pick_gem });
item(HOE, { name: 'จอบ', icon: T.i_hoe });
item(DOOR, { name: 'ประตู', placeAs: DOOR_B, icon: T.i_door });
item(SWORD_WOOD, { name: 'ดาบไม้', damage: 2, icon: T.i_sword_wood });
item(SWORD_STONE, { name: 'ดาบหิน', damage: 3, icon: T.i_sword_stone });
item(SWORD_GEM, { name: 'ดาบคริสตัล', damage: 5, icon: T.i_sword_gem });

export const RECIPES = [
  { out: [PLANKS, 4], need: [[LOG, 1]] },
  { out: [PICK_WOOD, 1], need: [[PLANKS, 3]] },
  { out: [PICK_STONE, 1], need: [[PLANKS, 2], [STONE, 3]] },
  { out: [PICK_GEM, 1], need: [[PLANKS, 2], [GEM, 3]] },
  { out: [SWORD_WOOD, 1], need: [[PLANKS, 2]] },
  { out: [SWORD_STONE, 1], need: [[PLANKS, 1], [STONE, 2]] },
  { out: [SWORD_GEM, 1], need: [[PLANKS, 1], [GEM, 2]] },
  { out: [HOE, 1], need: [[PLANKS, 2], [STONE, 1]] },
  { out: [TORCH, 4], need: [[PLANKS, 1], [COAL, 1]] },
  { out: [DOOR, 1], need: [[PLANKS, 4]] },
  { out: [TABLE, 1], need: [[PLANKS, 4]] },
  { out: [BED, 1], need: [[PLANKS, 3], [WHEAT, 3]] },
  { out: [GLASS, 2], need: [[SAND, 2], [COAL, 1]] },
  { out: [STONEBRICK, 4], need: [[STONE, 4]] },
  { out: [BRICK, 2], need: [[DIRT, 1], [SAND, 1]] },
  { out: [BREAD, 1], need: [[WHEAT, 3]] },
  { out: [PINK, 4], need: [[STONE, 2], [FLOWER_R, 1]] },
  { out: [YELLOW, 4], need: [[STONE, 2], [FLOWER_Y, 1]] },
  { out: [BLUE, 4], need: [[STONE, 2], [GEM, 1]] },
];
export const CREATIVE_ITEMS = [
  GRASS, DIRT, STONE, SAND, LOG, PLANKS, LEAVES, GLASS, STONEBRICK, BRICK, PINK, YELLOW, BLUE, COAL_ORE, GEM_ORE, TABLE,
  DOOR, TORCH, BED, FLOWER_R, FLOWER_Y, SAPLING, SEEDS, HOE, PICK_GEM, SWORD_GEM, BREAD, APPLE,
];

// ── โลก ──
export const idx = (x, y, z) => (y * WZ + z) * WX + x;
const inside = (x, y, z) => x >= 0 && x < WX && z >= 0 && z < WZ && y >= 0 && y < WY;

const hash2 = (x, z, s) => {
  let n = (Math.imul(x, 374761393) + Math.imul(z, 668265263) + Math.imul(s, 1442695041)) | 0;
  n = Math.imul(n ^ (n >>> 13), 1274126177);
  n ^= n >>> 16;
  return (n >>> 0) / 4294967296;
};
const vnoise = (x, z, s) => {
  const ix = Math.floor(x), iz = Math.floor(z);
  const fx = x - ix, fz = z - iz;
  const ux = fx * fx * (3 - 2 * fx), uz = fz * fz * (3 - 2 * fz);
  const a = hash2(ix, iz, s), b = hash2(ix + 1, iz, s), c = hash2(ix, iz + 1, s), d = hash2(ix + 1, iz + 1, s);
  return a + (b - a) * ux + (c - a) * uz + (a - b - c + d) * ux * uz;
};

export function growTree(get, set, x, y, z, rng) {
  let h = 4 + Math.floor(rng() * 3);
  for (let i = 0; i < h; i++) {
    const b = get(x, y + i, z);
    if (i > 0 && b !== AIR && b !== TALLGRASS && b !== LEAVES) { h = i; break; }
  }
  if (h < 3) return false;
  for (let i = 0; i < h; i++) set(x, y + i, z, LOG);
  const top = y + h - 1;
  for (let dy = -2; dy <= 1; dy++) {
    const r = dy >= 0 ? 1 : 2;
    for (let dz = -r; dz <= r; dz++) for (let dx = -r; dx <= r; dx++) {
      if (Math.abs(dx) === r && Math.abs(dz) === r && (dy === 1 || rng() < 0.5)) continue;
      const b = get(x + dx, top + dy, z + dz);
      if (b === AIR || b === TALLGRASS) set(x + dx, top + dy, z + dz, LEAVES);
    }
  }
  set(x, top + 1, z, LEAVES);
  return true;
}

export function generateWorld(seed) {
  const blocks = new Uint8Array(WX * WY * WZ);
  const rng = mulberry32(seed);
  const get = (x, y, z) => (inside(x, y, z) ? blocks[idx(x, y, z)] : AIR);
  const set = (x, y, z, b) => { if (inside(x, y, z)) blocks[idx(x, y, z)] = b; };
  const height = new Int16Array(WX * WZ);
  for (let z = 0; z < WZ; z++) for (let x = 0; x < WX; x++) {
    const f = (vnoise(x / 40, z / 40, seed) + 0.5 * vnoise(x / 18, z / 18, seed + 1) + 0.25 * vnoise(x / 8, z / 8, seed + 2)) / 1.75;
    const m = vnoise(x / 70, z / 70, seed + 3);
    let h = 8 + f * 18 + Math.max(0, m - 0.55) * 45;
    // ขอบโลกค่อยๆ ลาดลง
    const edge = Math.min(x, z, WX - 1 - x, WZ - 1 - z);
    if (edge < 6) h = h * (0.6 + edge * 0.066) + SEA * 0.4 * (1 - edge / 6);
    height[z * WX + x] = Math.max(3, Math.min(WY - 8, Math.round(h)));
  }
  for (let z = 0; z < WZ; z++) for (let x = 0; x < WX; x++) {
    const h = height[z * WX + x];
    const beach = h <= SEA + 1;
    for (let y = 0; y <= h; y++) {
      let b = STONE;
      if (y === h) b = beach ? SAND : GRASS;
      else if (y > h - 4) b = beach ? SAND : DIRT;
      set(x, y, z, b);
    }
    for (let y = h + 1; y <= SEA; y++) set(x, y, z, WATER);
    set(x, 0, z, BEDROCK);
    if (rng() < 0.5) set(x, 1, z, BEDROCK);
  }
  // ถ้ำ
  for (let i = 0; i < 40; i++) {
    let x = rng() * WX, y = 4 + rng() * 14, z = rng() * WZ;
    let yaw = rng() * Math.PI * 2, pitch = 0;
    const steps = 40 + rng() * 80;
    for (let s = 0; s < steps; s++) {
      yaw += (rng() - 0.5) * 0.6;
      pitch = Math.max(-0.5, Math.min(0.5, pitch + (rng() - 0.5) * 0.3));
      x += Math.cos(yaw);
      z += Math.sin(yaw);
      y += pitch;
      const r = 1.2 + rng() * 1.3;
      for (let dy = -3; dy <= 3; dy++) for (let dz = -3; dz <= 3; dz++) for (let dx = -3; dx <= 3; dx++) {
        if (dx * dx + dy * dy + dz * dz > r * r) continue;
        const bx = Math.round(x + dx), by = Math.round(y + dy), bz = Math.round(z + dz);
        if (!inside(bx, by, bz) || by < 2) continue;
        if (by >= height[bz * WX + bx] - 3) continue;
        set(bx, by, bz, AIR);
      }
    }
  }
  // แร่
  const cluster = (ore, n, maxY, size) => {
    for (let i = 0; i < n; i++) {
      let x = Math.floor(rng() * WX), y = 2 + Math.floor(rng() * (maxY - 2)), z = Math.floor(rng() * WZ);
      for (let k = 0; k < size; k++) {
        if (get(x, y, z) === STONE) set(x, y, z, ore);
        x += Math.floor(rng() * 3) - 1;
        y += Math.floor(rng() * 3) - 1;
        z += Math.floor(rng() * 3) - 1;
      }
    }
  };
  cluster(COAL_ORE, 260, 30, 7);
  cluster(GEM_ORE, 50, 12, 4);
  // ต้นไม้ ดอกไม้ หญ้า
  for (let z = 2; z < WZ - 2; z++) for (let x = 2; x < WX - 2; x++) {
    const h = height[z * WX + x];
    if (get(x, h, z) !== GRASS) continue;
    const r = rng();
    if (r < 0.018) growTree(get, set, x, h + 1, z, rng);
    else if (r < 0.12) { if (get(x, h + 1, z) === AIR) set(x, h + 1, z, TALLGRASS); }
    else if (r < 0.135) { if (get(x, h + 1, z) === AIR) set(x, h + 1, z, rng() < 0.5 ? FLOWER_R : FLOWER_Y); }
  }
  // จุดเกิด: ที่ดินว่างใกล้กลางโลก
  let spawn = { x: WX / 2 + 0.5, y: WY - 2, z: WZ / 2 + 0.5 };
  outer: for (let r = 0; r < 40; r++) {
    for (let dz = -r; dz <= r; dz++) for (let dx = -r; dx <= r; dx++) {
      const x = WX / 2 + dx, z = WZ / 2 + dz;
      const h = height[z * WX + x];
      if (get(x, h, z) === GRASS && get(x, h + 1, z) !== LOG && get(x, h + 2, z) === AIR) {
        spawn = { x: x + 0.5, y: h + 1, z: z + 0.5 };
        break outer;
      }
    }
  }
  return { blocks, spawn };
}

// ── แสง ──
export class World {
  constructor(blocks) {
    this.blocks = blocks;
    this.top = new Uint8Array(WX * WZ); // ช่องแรกที่ฟ้าส่องลงมาถึง
    this.torch = new Uint8Array(WX * WY * WZ);
    this.meta = new Map(); // ข้อมูลประตู: index → { f, open }
    for (let z = 0; z < WZ; z++) for (let x = 0; x < WX; x++) this.updateTop(x, z);
    this.computeTorchLight();
  }
  get(x, y, z) {
    return inside(x, y, z) ? this.blocks[idx(x, y, z)] : AIR;
  }
  opaque(x, y, z) {
    return inside(x, y, z) && !!INFO[this.blocks[idx(x, y, z)]]?.opaque;
  }
  solid(x, y, z) {
    if (y < 0) return true;
    if (x < 0 || z < 0 || x >= WX || z >= WZ) return true;
    if (y >= WY) return false;
    const b = this.blocks[idx(x, y, z)];
    if (b === DOOR_B || b === DOOR_T) {
      const m = this.meta.get(idx(x, b === DOOR_T ? y - 1 : y, z));
      return !(m && m.open);
    }
    return !!INFO[b]?.solid;
  }
  updateTop(x, z) {
    let y = WY - 1;
    while (y >= 0 && !INFO[this.blocks[idx(x, y, z)]]?.opaque) y--;
    const old = this.top[z * WX + x];
    this.top[z * WX + x] = y + 1;
    return old !== y + 1;
  }
  sky(x, y, z) {
    let best = 0;
    for (let dz = -1; dz <= 1; dz++) for (let dx = -1; dx <= 1; dx++) {
      const cx = Math.max(0, Math.min(WX - 1, x + dx)), cz = Math.max(0, Math.min(WZ - 1, z + dz));
      const t = this.top[cz * WX + cx];
      let v = y >= t ? 1 : Math.max(0, 1 - (t - y) * 0.22);
      if (dx || dz) v -= 0.18;
      if (v > best) best = v;
    }
    return best;
  }
  torchAt(x, y, z) {
    return inside(x, y, z) ? this.torch[idx(x, y, z)] : 0;
  }
  // คำนวณแสงคบเพลิงใหม่ทั้งหมด คืนค่ารายการ chunk ที่แสงเปลี่ยน
  computeTorchLight() {
    const old = this.torch;
    const L = new Uint8Array(WX * WY * WZ);
    const q = [];
    for (let i = 0; i < this.blocks.length; i++) {
      const g = INFO[this.blocks[i]]?.glow;
      if (g) { L[i] = g; q.push(i); }
    }
    const plane = WX * WZ;
    for (let h = 0; h < q.length; h++) {
      const i = q[h];
      const l = L[i];
      if (l <= 1) continue;
      const x = i % WX, z = Math.floor(i / WX) % WZ, y = Math.floor(i / plane);
      const nb = [[x + 1, y, z], [x - 1, y, z], [x, y + 1, z], [x, y - 1, z], [x, y, z + 1], [x, y, z - 1]];
      for (const [nx, ny, nz] of nb) {
        if (!inside(nx, ny, nz)) continue;
        const j = idx(nx, ny, nz);
        if (INFO[this.blocks[j]]?.opaque) continue;
        if (L[j] < l - 1) { L[j] = l - 1; q.push(j); }
      }
    }
    this.torch = L;
    const dirty = new Set();
    for (let i = 0; i < L.length; i++) {
      if (L[i] !== old[i]) {
        const x = i % WX, z = Math.floor(i / WX) % WZ;
        dirty.add(chunkKey(Math.floor(x / CS), Math.floor(z / CS)));
      }
    }
    return dirty;
  }
}
export const chunkKey = (cx, cz) => cz * 100 + cx;

// ── แปลง chunk เป็นโมเดล ──
const FACES = [
  { dir: [1, 0, 0], shade: 0.8, c: [[1, 0, 1], [1, 0, 0], [1, 1, 0], [1, 1, 1]] },
  { dir: [-1, 0, 0], shade: 0.8, c: [[0, 0, 0], [0, 0, 1], [0, 1, 1], [0, 1, 0]] },
  { dir: [0, 1, 0], shade: 1.0, c: [[0, 1, 1], [1, 1, 1], [1, 1, 0], [0, 1, 0]] },
  { dir: [0, -1, 0], shade: 0.55, c: [[0, 0, 0], [1, 0, 0], [1, 0, 1], [0, 0, 1]] },
  { dir: [0, 0, 1], shade: 0.9, c: [[0, 0, 1], [1, 0, 1], [1, 1, 1], [0, 1, 1]] },
  { dir: [0, 0, -1], shade: 0.9, c: [[1, 0, 0], [0, 0, 0], [0, 1, 0], [1, 1, 0]] },
];
const UVC = [[0, 0], [1, 0], [1, 1], [0, 1]];
const AO = [0.45, 0.65, 0.82, 1];

export function tileUV(t) {
  const u0 = (t % ATLAS_COLS) / ATLAS_COLS;
  const row = Math.floor(t / ATLAS_COLS);
  const v1 = 1 - row / ATLAS_ROWS;
  const v0 = 1 - (row + 1) / ATLAS_ROWS;
  const e = 0.0005;
  return [u0 + e, v0 + e, u0 + 1 / ATLAS_COLS - e, v1 - e];
}

function makeBuf() {
  return { pos: [], uv: [], shade: [], sky: [], torch: [], index: [], n: 0 };
}
function quad(buf, pts, tile, shades, sky, torch) {
  const [u0, v0, u1, v1] = tileUV(tile);
  for (let k = 0; k < 4; k++) {
    buf.pos.push(pts[k][0], pts[k][1], pts[k][2]);
    buf.uv.push(UVC[k][0] ? u1 : u0, UVC[k][1] ? v1 : v0);
    buf.shade.push(shades[k]);
    buf.sky.push(sky);
    buf.torch.push(torch);
  }
  const n = buf.n;
  // เลือกแนวทแยงตามค่า AO ให้เงาดูเรียบ
  if (shades[0] + shades[2] < shades[1] + shades[3]) buf.index.push(n + 1, n + 2, n + 3, n + 1, n + 3, n);
  else buf.index.push(n, n + 1, n + 2, n, n + 2, n + 3);
  buf.n += 4;
}
function box(buf, x, y, z, b, tex, sky, torch) {
  const [x0, y0, z0, x1, y1, z1] = b;
  FACES.forEach((f, fi) => {
    const pts = f.c.map(([cx, cy, cz]) => [x + (cx ? x1 : x0), y + (cy ? y1 : y0), z + (cz ? z1 : z0)]);
    quad(buf, pts, tex[fi], [f.shade, f.shade, f.shade, f.shade], sky, torch);
  });
}
const DOOR_BOX = [
  [0, 0, 0, 1, 1, 3 / 16],
  [13 / 16, 0, 0, 1, 1, 1],
  [0, 0, 13 / 16, 1, 1, 1],
  [0, 0, 0, 3 / 16, 1, 1],
];

export function buildChunk(world, cx, cz) {
  const solid = makeBuf();
  const water = makeBuf();
  const x0 = cx * CS, z0 = cz * CS;
  for (let y = 0; y < WY; y++) {
    for (let z = z0; z < z0 + CS; z++) {
      for (let x = x0; x < x0 + CS; x++) {
        const id = world.blocks[idx(x, y, z)];
        if (!id) continue;
        const inf = INFO[id];
        if (inf.shape === 'cube') {
          for (let fi = 0; fi < 6; fi++) {
            const f = FACES[fi];
            const nx = x + f.dir[0], ny = y + f.dir[1], nz = z + f.dir[2];
            const n = world.get(nx, ny, nz);
            if (n && (INFO[n].opaque || (n === id && !inf.opaque))) continue;
            if (ny < 0) continue;
            const sky = world.sky(nx, ny, nz);
            const torch = world.torchAt(nx, ny, nz) / 15;
            // ambient occlusion
            const a = f.dir[0] ? 0 : f.dir[1] ? 1 : 2;
            const ua = (a + 1) % 3, va = (a + 2) % 3;
            const shades = f.c.map((c) => {
              const base = [nx, ny, nz];
              const p1 = base.slice(); p1[ua] += c[ua] ? 1 : -1;
              const p2 = base.slice(); p2[va] += c[va] ? 1 : -1;
              const p3 = p1.slice(); p3[va] += c[va] ? 1 : -1;
              const s1 = world.opaque(p1[0], p1[1], p1[2]) ? 1 : 0;
              const s2 = world.opaque(p2[0], p2[1], p2[2]) ? 1 : 0;
              const s3 = world.opaque(p3[0], p3[1], p3[2]) ? 1 : 0;
              const ao = s1 && s2 ? 0 : 3 - s1 - s2 - s3;
              return f.shade * AO[ao];
            });
            const pts = f.c.map(([ccx, ccy, ccz]) => [x + ccx, y + ccy, z + ccz]);
            quad(solid, pts, inf.tex[fi], shades, sky, torch);
          }
        } else if (inf.shape === 'cross') {
          const sky = world.sky(x, y, z);
          const torch = world.torchAt(x, y, z) / 15;
          const t = inf.tex[0];
          const s = [1, 1, 1, 1];
          const a = 0.15, b = 0.85;
          quad(solid, [[x + a, y, z + a], [x + b, y, z + b], [x + b, y + 1, z + b], [x + a, y + 1, z + a]], t, s, sky, torch);
          quad(solid, [[x + b, y, z + a], [x + a, y, z + b], [x + a, y + 1, z + b], [x + b, y + 1, z + a]], t, s, sky, torch);
        } else if (inf.shape === 'door') {
          const bottom = id === DOOR_B ? idx(x, y, z) : idx(x, y - 1, z);
          const m = world.meta.get(bottom) || { f: 0, open: false };
          const side = (m.f + (m.open ? 1 : 0)) % 4;
          const t = inf.tex[0];
          box(solid, x, y, z, DOOR_BOX[side], [t, t, INFO[PLANKS].tex[0], INFO[PLANKS].tex[0], t, t], world.sky(x, y, z), world.torchAt(x, y, z) / 15);
        } else if (inf.shape === 'bed') {
          box(solid, x, y, z, [0, 0, 0, 1, 9 / 16, 1], inf.tex, world.sky(x, y, z), world.torchAt(x, y, z) / 15);
        } else if (inf.shape === 'water') {
          const aboveWater = world.get(x, y + 1, z) === WATER;
          const h = aboveWater ? 1 : 0.875;
          for (let fi = 0; fi < 6; fi++) {
            const f = FACES[fi];
            const nx = x + f.dir[0], ny = y + f.dir[1], nz = z + f.dir[2];
            const n = world.get(nx, ny, nz);
            if (n === WATER || (n && INFO[n].opaque) || ny < 0) continue;
            if (nx < 0 || nz < 0 || nx >= WX || nz >= WZ) continue;
            const pts = f.c.map(([ccx, ccy, ccz]) => [x + ccx, y + (ccy ? h : 0), z + ccz]);
            quad(water, pts, inf.tex[fi], [f.shade, f.shade, f.shade, f.shade], world.sky(nx, ny, nz), world.torchAt(nx, ny, nz) / 15);
          }
        }
      }
    }
  }
  return { solid, water };
}
