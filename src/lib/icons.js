// ─────────────────────────────────────────────────────────────
//  Colourful pixel icons — used instead of emoji so everything matches the pixel theme.
//  Each icon is drawn as coloured letters (see its palette); a dark outline is added
//  automatically around the shape, so you only draw the inside.
//  HTML:   <PixelIcon name="GAMEPAD" />             (src/components/PixelIcon.jsx)
//  Canvas: iconLabel(ctx, ICONS.PLAY, 'เล่น', x, y)  (src/games/shared.js)
// ─────────────────────────────────────────────────────────────
const OUTLINE = '#2A1B4D';

// Adds a 1-pixel border on every side, then outlines the shape with 'D'
function make(rows, pal) {
  const w = rows[0].length + 2;
  const grid = [
    '.'.repeat(w),
    ...rows.map((r) => `.${r}.`),
    '.'.repeat(w),
  ].map((r) => r.split(''));
  const filled = (y, x) => grid[y] && grid[y][x] && grid[y][x] !== '.' && grid[y][x] !== 'D';
  const out = grid.map((r, y) =>
    r.map((c, x) => (c === '.' && (filled(y - 1, x) || filled(y + 1, x) || filled(y, x - 1) || filled(y, x + 1)) ? 'D' : c)).join(''),
  );
  return { rows: out, pal: { D: OUTLINE, ...pal } };
}

const YEL = '#FFD45E';
const ORG = '#FFB347';
const WHT = '#FFFFFF';
const RED = '#FF5D6C';
const GRN = '#6BD66B';
const BLU = '#7FD8FF';
const PUR = '#9B7BF0';
const GRY = '#C9C9D9';
const BRN = '#B86B32';

export const ICONS = {
  PLAY: make([
    'Y....',
    'YY...',
    'YWY..',
    'YWYY.',
    'YYYYY',
    'YYYYY',
    'YYYY.',
    'YYY..',
    'YY...',
    'Y....',
  ], { Y: YEL, W: WHT }),
  PLAY_L: make([
    '....Y',
    '...YY',
    '..YWY',
    '.YYWY',
    'YYYYY',
    'YYYYY',
    '.YYYY',
    '..YYY',
    '...YY',
    '....Y',
  ], { Y: YEL, W: WHT }),
  UP: make([
    '....YY....',
    '...YWYY...',
    '..YWYYYY..',
    '.YYYYYYYY.',
    'YYYYYYYYYY',
  ], { Y: YEL, W: WHT }),
  DOWN: make([
    'YYYYYYYYYY',
    '.YYYYYYYY.',
    '..YYYYYY..',
    '...YYYY...',
    '....YY....',
  ], { Y: YEL, W: WHT }),
  GAMEPAD: make([
    '.PPPPPPPP.',
    'PPPPPPPPPP',
    'PPWPPPPRPP',
    'PWWWPPYPGP',
    'PPWPPPPBPP',
    'PPPPPPPPPP',
    'PPP....PPP',
  ], { P: PUR, W: WHT, R: RED, Y: YEL, G: GRN, B: BLU }),
  CUP: make([
    'OYYYYYYO',
    'OYWYYYYO',
    '.YWYYYY.',
    '..YYYY..',
    '...OO...',
    '...OO...',
    '..BBBB..',
    '.BBBBBB.',
  ], { Y: YEL, W: WHT, O: ORG, B: BRN }),
  PENCIL: make([
    '......RR',
    '.....YRR',
    '....YYY.',
    '...YYY..',
    '..YYY...',
    '.SYY....',
    'SSS.....',
    'KS......',
  ], { R: '#FF8FB1', Y: YEL, S: '#F4C99A', K: '#5A4A80' }),
  SPEAKER_ON: make([
    '...G....',
    '..GG..B.',
    'GGGG...B',
    'GWGG.B.B',
    'GGGG.B.B',
    'GGGG...B',
    '..GG..B.',
    '...G....',
  ], { G: GRY, W: WHT, B: BLU }),
  FULLSCREEN: make([
    'YYY..YYY',
    'Y......Y',
    'Y......Y',
    '........',
    '........',
    'Y......Y',
    'Y......Y',
    'YYY..YYY',
  ], { Y: YEL }),
  EXIT_FULLSCREEN: make([
    '..Y..Y..',
    '..Y..Y..',
    'YYY..YYY',
    '........',
    '........',
    'YYY..YYY',
    '..Y..Y..',
    '..Y..Y..',
  ], { Y: YEL }),
  SPEAKER_OFF: make([
    '...G....',
    '..GG....',
    'GGGG.R.R',
    'GWGG..R.',
    'GGGG.R.R',
    'GGGG....',
    '..GG....',
    '...G....',
  ], { G: GRY, W: WHT, R: RED }),
  JOYSTICK: make([
    '...RR...',
    '..RWRR..',
    '..RRRR..',
    '...KK...',
    '...KK...',
    'PPPPPPPP',
    'PYPPPPPP',
    'PPPPPPPP',
  ], { R: RED, W: WHT, K: '#5A4A80', P: PUR, Y: YEL }),
  CHECK: make([
    '.......G',
    '......GG',
    'G....GG.',
    'GG..GG..',
    '.GGGG...',
    '..GG....',
  ], { G: GRN }),
  SPARKLE: make([
    '...Y...',
    '...Y...',
    '..YWY..',
    'YYWWWYY',
    '..YWY..',
    '...Y...',
    '...Y...',
  ], { Y: YEL, W: WHT }),
  PICKAXE: make([
    '.SSSSS..',
    'SS...SS.',
    'S...B.S.',
    '...B....',
    '..B.....',
    '.B......',
    'B.......',
  ], { S: '#9FB6D9', B: BRN }),
  BRICK: make([
    'RRRMRRRR',
    'RRRMRRRR',
    'MMMMMMMM',
    'RMRRRRMR',
    'RMRRRRMR',
    'MMMMMMMM',
    'RRRMRRRR',
    'RRRMRRRR',
  ], { R: '#E0623A', M: '#F4C99A' }),
  BAG: make([
    '..BBBB..',
    '.B....B.',
    'BOOOOOOB',
    'OOOOOOOO',
    'OBBBBBBO',
    'OOOYYOOO',
    'OOOOOOOO',
    'OOOOOOOO',
  ], { O: '#E8A15A', B: BRN, Y: YEL }),
  DISK: make([
    'BBSSSSB.',
    'BBSSKSBB',
    'BBSSSSBB',
    'BBBBBBBB',
    'BWWWWWWB',
    'BWRRRRWB',
    'BWWWWWWB',
    'BBBBBBBB',
  ], { B: '#5B8DEF', S: GRY, K: '#5A4A80', W: WHT, R: RED }),
  LOCK: make([
    '..SSSS..',
    '.S....S.',
    '.S....S.',
    'YYYYYYYY',
    'YWYKKYYY',
    'YYYKKYYY',
    'YYYYYYYY',
    'OOOOOOOO',
  ], { S: GRY, Y: YEL, W: WHT, K: OUTLINE, O: ORG }),
  WRENCH: make([
    '.....S.S',
    '.....SSS',
    '....SSS.',
    '...SS...',
    '..SS....',
    '.SS.....',
    'SS......',
  ], { S: GRY }),
  MOON: make([
    '..YYYY..',
    '.YWYY...',
    'YWYY....',
    'YYYY....',
    'YYYY....',
    'YYYYY..Y',
    '.YYYYYYY',
    '..YYYYY.',
  ], { Y: YEL, W: WHT }),
  SUN: make([
    'O..OO..O',
    '..YYYY..',
    '.YWYYYY.',
    'OYWYYYYO',
    'OYYYYYYO',
    '.YYYYYY.',
    '..YYYY..',
    'O..OO..O',
  ], { Y: YEL, W: WHT, O: '#FF7A45' }),
  DINO_MINI: make([
    '....GGGG',
    '....GKGG',
    '....GGGG',
    'G..GGG..',
    'GGGGGGG.',
    '.GGGGG..',
    '..G..G..',
    '..G..G..',
  ], { G: GRN, K: OUTLINE }),
};
