// ─────────────────────────────────────────────────────────────
//  Pixel sprites: each sprite is rows of characters.
//  '.' = empty pixel, any other letter = a colour from a palette.
//  Same data is drawn as SVG (PixelSprite) and on <canvas> (drawSprite).
// ─────────────────────────────────────────────────────────────

const pad = (rows) => {
  const w = Math.max(...rows.map((r) => r.length));
  return rows.map((r) => r.padEnd(w, '.'));
};

// Dino body (head, back, belly) shared by all frames
const DINO_TOP = [
  '..........DDDDDDD...',
  '.........DGGGGGGGD..',
  '.........DGGWWGGGGD.',
  '.........DGGWKGGGGD.',
  '.........DGGGGGGGGD.',
  '.........DGGGGPGGGD.',
  '.....P...DGGGGGDDDD.',
  '..D.PP..DGGGGGGD....',
  '.DGDPP.DGGGGDDD.....',
  '.DGGDPDGGGGGGGD.....',
  '.DGGGDGGGGBBGDGD....',
  '..DGGGGGGBBBBGDD....',
  '...DGGGGGBBBBGD.....',
  '....DGGGGGBBGD......',
  '.....DDGGGGGDD......',
];

export const DINO = {
  walk1: pad([...DINO_TOP, '.....DGD...DGD......', '.....DDD...DDD......']),
  walk2: pad([...DINO_TOP, '......DGD.DGD.......', '......DDD.DDD.......']),
  jump: pad([...DINO_TOP, '....DGGD.DGGD.......', '....DDD..DDD........']),
  hurt: pad([
    ...DINO_TOP.slice(0, 2),
    '.........DGGKGKGGGD.',
    '.........DGGGKGGGGD.',
    '.........DGGKGKGGGD.',
    ...DINO_TOP.slice(5),
    '.....DGD...DGD......',
    '.....DDD...DDD......',
  ]),
};

const INK = '#2A1B4D';

export const DINO_PALETTES = {
  green: { D: INK, G: '#6BD66B', B: '#FFF4C2', W: '#FFFFFF', K: INK, P: '#FF8FB1' },
  pink: { D: INK, G: '#FF8FB1', B: '#FFE3EC', W: '#FFFFFF', K: INK, P: '#FFD45E' },
  blue: { D: INK, G: '#7FD8FF', B: '#E8F8FF', W: '#FFFFFF', K: INK, P: '#B79CFF' },
  yellow: { D: INK, G: '#FFD45E', B: '#FFF7DA', W: '#FFFFFF', K: INK, P: '#FF8FB1' },
  purple: { D: INK, G: '#B79CFF', B: '#F1EAFF', W: '#FFFFFF', K: INK, P: '#7FD8FF' },
  orange: { D: INK, G: '#FF9F43', B: '#FFF1D6', W: '#FFFFFF', K: INK, P: '#FF6F91' },
};

// eyes closed: eye white + pupil take the body colour
export const blinkPalette = (pal) => ({ ...pal, W: pal.G, K: pal.G });

export const CLOUD = pad([
  '.....WWWW.......',
  '...WWWWWWWW.....',
  '..WWWWWWWWWWW...',
  '.WWWWWWWWWWWWWW.',
  'WWWWWWWWWWWWWWWW',
  '.SSSSSSSSSSSSSS.',
]);
export const CLOUD_PAL = { W: '#FFFFFF', S: '#E9DCF5' };

export const CACTUS = pad([
  '....DD....',
  '...DGGD...',
  '...DGLD...',
  '.D.DGGD...',
  'DGDDGGD.D.',
  'DGDDGLDDGD',
  'DGGGGGDDGD',
  '.DDDGGGGGD',
  '...DGGDDD.',
  '...DGLD...',
  '...DGGD...',
  '...DGGD...',
  '..DDDDDD..',
]);
export const CACTUS_PAL = { D: INK, G: '#3FAE6A', L: '#8CE3A8' };

export const ROCK = pad([
  '...DDDDD...',
  '..DSSSLSD..',
  '.DSSSSSSLD.',
  'DSSSMSSSSSD',
  'DSSSSSSMSSD',
  'DDDDDDDDDDD',
]);
export const ROCK_PAL = { D: INK, S: '#9C8CC9', L: '#D4C8F2', M: '#6E5DA3' };

export const BIRD = [
  pad([
    '...D.........',
    '..DPD........',
    '..DPPD.......',
    '.DDPPPDDD....',
    'DPPPPPPPPKDOO',
    '.DDDDDDDDDD..',
    '.............',
    '.............',
  ]),
  pad([
    '.............',
    '.............',
    '.............',
    '.DDDDDDDD....',
    'DPPPPPPPPKDOO',
    '.DDPPPDDDDD..',
    '..DPPD.......',
    '...DD........',
  ]),
];
export const BIRD_PAL = { D: INK, P: '#FF8FB1', K: INK, O: '#FFB347' };

export const EGG = pad([
  '..DD..',
  '.DYYD.',
  'DYWYYD',
  'DYYYYD',
  'DYYOYD',
  'DYYYYD',
  '.DYYD.',
  '..DD..',
]);
export const EGG_PAL = { D: INK, Y: '#FFD45E', W: '#FFFFFF', O: '#FFB347' };

export const APPLE = pad([
  '...DG...',
  '..RDGG..',
  '.RRRRRR.',
  'RRWRRRRR',
  'RWRRRRRR',
  'RRRRRRRR',
  '.RRRRRR.',
  '..RRRR..',
]);
export const BANANA = pad([
  '......DD',
  '.....DYD',
  '....DYYD',
  '...DYYYD',
  '.DDYYYD.',
  'DYYYYD..',
  '.DDDD...',
]);
export const GRAPE = pad([
  '....DG..',
  '...DGG..',
  '.PPLPP..',
  'PLPPPLP.',
  'PPPLPPP.',
  '.PLPPP..',
  '..PPP...',
  '...P....',
]);
export const FRUIT_PAL = {
  D: '#7A4B2A',
  G: '#3FAE6A',
  R: '#FF5D6C',
  W: '#FFFFFF',
  Y: '#FFD45E',
  P: '#9B6BFF',
  L: '#CDB6FF',
};

export const METEOR = pad([
  '..O..O....',
  '.OYO.OY.O.',
  '..OYOYO.O.',
  '...OYYO...',
  '..DDDDDD..',
  '.DSSSSSSD.',
  'DSSMSSSSSD',
  'DSSSSSMSSD',
  '.DSSSSSSD.',
  '..DDDDDD..',
]);
export const METEOR_PAL = { D: INK, S: '#6E5DA3', M: '#3D2E6B', O: '#FF7A45', Y: '#FFD45E' };

// เหรียญหมุน 3 ท่า (หน้าเต็ม → แคบ → สันเหรียญ)
export const COIN = [
  pad([
    '...DDDD...',
    '.DDYYYYDD.',
    '.DYWYYYOD.',
    'DYWYOOYYOD',
    'DYWYOYYYOD',
    'DYYYOYYYOD',
    'DYYYOYYYOD',
    '.DYYYYYOD.',
    '.DDOOOODD.',
    '...DDDD...',
  ]),
  pad([
    '...DDDD...',
    '...DYYD...',
    '..DWYYOD..',
    '..DWYYOD..',
    '..DWOYOD..',
    '..DYOYOD..',
    '..DYYYOD..',
    '..DYYYOD..',
    '...DOOD...',
    '...DDDD...',
  ]),
  pad([
    '....DD....',
    '....DD....',
    '...DYOD...',
    '...DYOD...',
    '...DYOD...',
    '...DYOD...',
    '...DYOD...',
    '...DYOD...',
    '....DD....',
    '....DD....',
  ]),
];
export const COIN_PAL = { D: INK, Y: '#FFD45E', W: '#FFFBE0', O: '#E0892B' };

export const STAR = pad([
  '....D....',
  '...DYD...',
  'DDDDYDDDD',
  'DYYYYYYYD',
  '.DYYYYYD.',
  '..DYYYD..',
  '.DYYDYYD.',
  '.DYD.DYD.',
  '.DD...DD.',
]);
export const STAR_PAL = { D: INK, Y: '#FFD45E' };

export const HEART = pad([
  '.DD.DD.',
  'DRRDRRD',
  'DRRRRRD',
  '.DRRRD.',
  '..DRD..',
  '...D...',
]);
export const HEART_PAL = { D: INK, R: '#FF5D6C' };
export const HEART_EMPTY_PAL = { D: INK, R: '#5A4A80' };

export const BASKET = pad([
  'DDDDDDDDDDDDDD',
  'DOOBOOBOOBOOOD',
  '.DOBOOBOOBOOD.',
  '.DOOOOOOOOOOD.',
  '..DOBOOBOOBD..',
  '..DDDDDDDDDD..',
]);
export const BASKET_PAL = { D: INK, O: '#E8A15A', B: '#B86B32' };

export const WORM = pad([
  '..........DDDD..',
  '.........DGGGGD.',
  '........DGWKGWKD',
  '........DGGGGGGD',
  '..DDD...DGGPPGD.',
  '.DGSGD.DGSGGDD..',
  'DGGGSGDGGGSD....',
  'DGD.DGSGGDD.....',
  '.D...DDDD.......',
]);
export const WORM_PAL = { D: INK, G: '#6BD66B', S: '#3FAE6A', W: '#FFFFFF', K: INK, P: '#FF8FB1' };

// Zombie facing left (walks toward the car)
const ZOMBIE_TOP = [
  '....DDDD..',
  '...DGGGGD.',
  '...DRGRGD.',
  '...DGGGGD.',
  '...DGKKGD.',
  '....DGGD..',
  'DDDDDTTTD.',
  'GGGGTTTTD.',
  'DDDDTTTTD.',
  '....DTTTD.',
  '....DPPPD.',
];
export const ZOMBIE = {
  walk1: pad([...ZOMBIE_TOP, '....DPDPD.', '....DPDPD.', '....DD.DD.']),
  walk2: pad([...ZOMBIE_TOP, '...DPD.DPD', '...DPD.DPD', '...DD...DD']),
};
export const ZOMBIE_PAL = { D: INK, G: '#8CC97A', R: '#FF5D6C', K: '#3D2E6B', T: '#7FA3C9', P: '#6E5DA3' };

export const TRUCK = pad([
  '...........DDDDDD...',
  '..........DBBBBBRD..',
  '..........DBBBBBRD..',
  'DDDDDDDDDDDRRRRRRRDD',
  'DRRRRRRRRRRRRRRRRRYS',
  'DRWWWRRRRRRRRRRRRRDS',
  'DRRRRRRRRRRRRRRRRRDS',
  'DDDKKKDDDDDDDKKKDDD.',
  '..DKGGKD...DKGGKD...',
  '..DKGGKD...DKGGKD...',
  '...DKKD.....DKKD....',
]);
export const TRUCK_PAL = { D: INK, R: '#FF5D6C', B: '#7FD8FF', W: '#FFFFFF', Y: '#FFD45E', S: '#C9C9D9', K: '#3D2E6B', G: '#C9C9D9' };

export const GRASS_BLOCK = pad([
  'KKKKKKKKKK',
  'KGGGGGGGGK',
  'KGgGGGgGGK',
  'KgBgBBgBgK',
  'KBBBbBBBBK',
  'KBbBBBBbBK',
  'KBBBBbBBBK',
  'KBBbBBBBbK',
  'KBBBBBbBBK',
  'KKKKKKKKKK',
]);
export const GRASS_BLOCK_PAL = { K: INK, G: '#6BD66B', g: '#3FAE6A', B: '#B8804F', b: '#8A5634' };

export const TROPHY = pad([
  'DDDDDDDDDDDD',
  'DYYYYYYYYWYD',
  'DYDYYYYYYDYD',
  'DYDYYYYYYDYD',
  '.DDYYYYYYDD.',
  '...DYYYYD...',
  '....DYYD....',
  '.....DD.....',
  '....DYYD....',
  '...DDDDDD...',
  '..DOOOOOOD..',
  '..DDDDDDDD..',
]);
export const TROPHY_PAL = { D: INK, Y: '#FFD45E', W: '#FFFFFF', O: '#FF8FB1' };

// A retro "sunset" sun: filled circle with stripes cut out of the lower half
export function sunRows(r = 14) {
  const rows = [];
  for (let y = -r; y < r; y++) {
    let row = '';
    const lower = y > 0;
    const stripe = lower && (y % 4 === 1 || y % 4 === 2) && y > 2 && (y % 8 < 4 || y > r * 0.6);
    for (let x = -r; x < r; x++) {
      const inside = (x + 0.5) ** 2 + (y + 0.5) ** 2 <= r * r;
      row += inside && !stripe ? (y < -r / 3 ? 'Y' : y < r / 3 ? 'O' : 'P') : '.';
    }
    rows.push(row);
  }
  return rows;
}
export const SUN_PAL = { Y: '#FFE27A', O: '#FFB35E', P: '#FF8FB1' };

export const spriteW = (rows) => rows[0].length;
export const spriteH = (rows) => rows.length;

// ── for "ไดโนโผล่จากไข่" ──
// Just the dino's head and shoulders (the top of the walking dino), for popping out of an egg
export const DINO_HEAD = DINO.walk1.slice(0, 11).map((r) => r.slice(4));

// Bottom half of a cracked egg, with a zig-zag top edge
export const EGG_SHELL = pad([
  'DD.DD.DD.DD.DD.D',
  'DYDYYDYYDYYDYYDD',
  'DYYYYYYYYYYYYYYD',
  'DYYWYYYYYYYYOYYD',
  'DYYYYYYYYYYYYYYD',
  'DYYYYYOYYYYYYYYD',
  '.DYYYYYYYYYYYYD.',
  '..DYYYYYYYYYYD..',
  '...DDDDDDDDDD...',
]);
export const EGG_SHELL_PAL = { D: INK, Y: '#FFF4D6', W: '#FFFFFF', O: '#FFB347' };

// เพชรสีม่วง (รูปการ์ดเกม Gem Swap)
export const GEM = pad([
  '.....DD.....',
  '....DCCD....',
  '...DCWCCD...',
  '..DCWCCCCD..',
  '.DCWCCCCCCD.',
  'DCCCCCCCCCCD',
  '.DCCCCCCCSD.',
  '..DCCCCCSD..',
  '...DCCCSD...',
  '....DCSD....',
  '.....DD.....',
]);
export const GEM_PAL = { D: INK, C: '#B05CFF', S: '#7A2FD0', W: '#F1E0FF' };
export const GEM_PALS = {
  blue: { D: INK, C: '#4DA8FF', S: '#2A6FD6', W: '#E3F4FF' },
  green: { D: INK, C: '#6BD66B', S: '#3FAE6A', W: '#E6FFD9' },
  pink: { D: INK, C: '#FF6FA0', S: '#D63F75', W: '#FFE3EE' },
  orange: { D: INK, C: '#FF9F43', S: '#E0692B', W: '#FFE6CC' },
};

// ชิ้นจิ๊กซอว์ (ตกแต่งการ์ดเกม Jigsaw)
export const PUZZLE = pad([
  '....DD......',
  '...DCCD.....',
  'DDDDCCDDDD..',
  'DCCCCCCCCD..',
  'DCWCCCCCCDD.',
  'DCCCCCCCCCCD',
  'DCCCCCCCCCCD',
  'DCCCCCCCCDD.',
  'DCCCCCCCCD..',
  'DDDDDDDDDD..',
]);
export const PUZZLE_PALS = {
  blue: { D: INK, C: '#4DA8FF', W: '#E3F4FF' },
  pink: { D: INK, C: '#FF8FB1', W: '#FFE3EE' },
  yellow: { D: INK, C: '#FFD45E', W: '#FFFBE0' },
};

export const BOMB = pad([
  '.......OY..',
  '......DO...',
  '.....DD....',
  '...DDDDDD..',
  '..DKKKKKKD.',
  '.DKKWKKKKKD',
  '.DKWKKKKKKD',
  '.DKKKKKKKKD',
  '.DKKKKKKKKD',
  '..DKKKKKKD.',
  '...DDDDDD..',
]);
export const BOMB_PAL = { D: '#1A1033', K: '#3D2E6B', W: '#FFFFFF', O: '#FF7A45', Y: '#FFD45E' };

// Draw a sprite onto a canvas: (x, y) is the top-left corner, s = pixel size
export function drawSprite(ctx, rows, pal, x, y, s = 3, flip = false) {
  const w = rows[0].length;
  for (let r = 0; r < rows.length; r++) {
    const row = rows[r];
    let c = 0;
    while (c < w) {
      const ch = row[c];
      const color = pal[ch];
      if (ch === '.' || !color) {
        c++;
        continue;
      }
      let end = c;
      while (end < w && row[end] === ch) end++;
      ctx.fillStyle = color;
      const px = flip ? x + (w - end) * s : x + c * s;
      ctx.fillRect(Math.round(px), Math.round(y + r * s), (end - c) * s, s);
      c = end;
    }
  }
}
