import { THEMES, type KnitTheme } from '../data/themes';
import type { OrnamentItem, PersonItem, QuiltItem } from '../data/content';
import {
  BakedReveal,
  drawTwistedYarnPath,
  drawVStitch,
  paintKnitSprite,
  renderKnitSprite,
  shade,
} from './knit';

// Sample a cubic Bezier curve into smooth polyline points
function sampleCubic(
  p0: [number, number],
  p1: [number, number],
  p2: [number, number],
  p3: [number, number],
  steps = 22
): Array<[number, number]> {
  const pts: Array<[number, number]> = [];
  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    const mt = 1 - t;
    const x =
      mt * mt * mt * p0[0] +
      3 * mt * mt * t * p1[0] +
      3 * mt * t * t * p2[0] +
      t * t * t * p3[0];
    const y =
      mt * mt * mt * p0[1] +
      3 * mt * mt * t * p1[1] +
      3 * mt * t * t * p2[1] +
      t * t * t * p3[1];
    pts.push([x, y]);
  }
  return pts;
}

function samplePolyline(
  segments: Array<[[number, number], [number, number], [number, number], [number, number]]>,
  stepsPerSeg = 20
): Array<[number, number]> {
  const out: Array<[number, number]> = [];
  segments.forEach((seg, idx) => {
    const pts = sampleCubic(seg[0], seg[1], seg[2], seg[3], stepsPerSeg);
    if (idx > 0) pts.shift();
    out.push(...pts);
  });
  return out;
}

const PIXEL_FONT: Record<string, string[]> = {
  M: ['##...##', '###.###', '#######', '##.#.##', '##...##', '##...##', '##...##'],
  E: ['######', '##....', '##....', '#####.', '##....', '##....', '######'],
  R: ['#####.', '##..##', '##..##', '#####.', '##.##.', '##..##', '##..##'],
  Y: ['##...##', '##...##', '.##.##.', '..###..', '...##..', '...##..', '...##..'],
  '2': ['.#####.', '##...##', '.....##', '..####.', '.##....', '##.....', '#######'],
  '5': ['#######', '##.....', '######.', '.....##', '.....##', '##...##', '.#####.'],
};

const HERO_W = 680;
const HERO_H = 310;

const HERO_YARN_STROKES: Array<Array<[number, number]>> = [
  // Capital 'C'
  samplePolyline(
    [
      [[155, 130], [168, 102], [134, 92], [108, 102]],
      [[108, 102], [68, 118], [58, 178], [86, 206]],
      [[86, 206], [112, 230], [162, 212], [186, 178]],
    ],
    22
  ),
  // 'h'
  samplePolyline(
    [
      [[180, 184], [198, 154], [218, 114], [212, 98]],
      [[212, 98], [204, 88], [194, 108], [190, 154]],
      [[190, 154], [186, 186], [183, 214], [183, 214]],
      [[183, 214], [192, 182], [212, 166], [224, 172]],
      [[224, 172], [234, 178], [228, 206], [240, 212]],
      [[240, 212], [250, 216], [262, 196], [268, 178]],
    ],
    16
  ),
  // 'r'
  samplePolyline(
    [
      [[264, 180], [272, 166], [282, 162], [286, 168]],
      [[286, 168], [288, 178], [276, 204], [290, 212]],
      [[290, 212], [302, 216], [312, 198], [318, 178]],
    ],
    14
  ),
  // 'i' stem
  samplePolyline(
    [
      [[318, 178], [316, 194], [314, 208], [326, 212]],
      [[326, 212], [338, 216], [348, 198], [356, 178]],
    ],
    14
  ),
  // 's'
  samplePolyline(
    [
      [[356, 178], [364, 164], [378, 164], [374, 178]],
      [[374, 178], [370, 192], [386, 198], [376, 212]],
      [[376, 212], [364, 222], [348, 214], [354, 202]],
    ],
    16
  ),
  // 't' stem + connector
  samplePolyline(
    [
      [[404, 128], [400, 158], [396, 194], [406, 210]],
      [[406, 210], [416, 220], [430, 204], [438, 182]],
    ],
    16
  ),
  // 'm'
  samplePolyline(
    [
      [[434, 182], [440, 166], [454, 166], [454, 184]],
      [[454, 184], [454, 202], [450, 212], [450, 212]],
      [[450, 212], [458, 184], [472, 166], [482, 174]],
      [[482, 174], [488, 182], [482, 204], [482, 212]],
      [[482, 212], [492, 184], [506, 166], [516, 176]],
      [[516, 176], [522, 184], [516, 208], [528, 212]],
      [[528, 212], [538, 214], [546, 198], [552, 184]],
    ],
    14
  ),
  // 'a' (open bowl with clean vertical stem join)
  samplePolyline(
    [
      [[574, 174], [566, 158], [546, 162], [542, 186]],
      [[542, 186], [538, 208], [556, 218], [570, 202]],
      [[570, 202], [575, 192], [576, 178], [576, 196]],
      [[576, 196], [577, 210], [587, 215], [598, 202]],
    ],
    16
  ),
  // final 's'
  samplePolyline(
    [
      [[598, 202], [608, 182], [614, 166], [622, 170]],
      [[622, 170], [628, 176], [616, 192], [628, 202]],
      [[628, 202], [634, 212], [618, 222], [606, 212]],
    ],
    14
  ),
  // 't' crossbar
  samplePolyline([[[382, 152], [404, 148], [428, 148], [450, 152]]], 14),
  // 'i' dot
  samplePolyline([[[322, 142], [328, 138], [332, 144], [326, 148]]], 8),
  // Signature bottom looped ribbon flourish
  samplePolyline(
    [
      [[270, 246], [202, 248], [166, 272], [198, 278]],
      [[198, 278], [238, 284], [324, 256], [412, 258]],
      [[412, 258], [458, 260], [492, 256], [516, 248]],
    ],
    24
  ),
];

export interface HeroTitleReveal {
  set(progress: number): void;
  retheme(): void;
}

/**
 * Dual-layer bake-once Hero title reveal:
 * - `merryBaked`: arched knitted "MERRY" + flanking pines + cross sparkles (reveals `ttb`)
 * - `yarnBaked`: 3D twisted yarn "Christmas" + loop flourish (reveals `ltr`)
 */
export function createHeroTitleReveal(
  canvas: HTMLCanvasElement,
  getTheme: () => KnitTheme = () => THEMES.classic
): HeroTitleReveal {
  canvas.style.aspectRatio = `${HERO_W} / ${HERO_H}`;
  let merryBaked: HTMLCanvasElement | null = null;
  let yarnBaked: HTMLCanvasElement | null = null;
  let scratchCanvas: HTMLCanvasElement | null = null;
  let bw = 0;
  let bh = 0;
  let lastP = -1;

  const bakeLayers = () => {
    const theme = getTheme();
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    bw = Math.round(HERO_W * dpr);
    bh = Math.round(HERO_H * dpr);

    // Layer 1: arched "MERRY" + mini pines + sparkles
    const m = document.createElement('canvas');
    m.width = bw;
    m.height = bh;
    const mctx = m.getContext('2d')!;
    mctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    const word = 'MERRY';
    const stitch = 6;
    const letterGap = 14;
    const totalCols = word.split('').reduce((acc, ch) => acc + PIXEL_FONT[ch][0].length, 0);
    const totalW = totalCols * stitch + (word.length - 1) * letterGap;
    let curX = (HERO_W - totalW) * 0.5;

    for (let li = 0; li < word.length; li++) {
      const glyph = PIXEL_FONT[word[li]];
      const gw = glyph[0].length * stitch;
      const centerNorm = (curX + gw * 0.5 - HERO_W * 0.5) / (HERO_W * 0.35);
      const archY = 30 + centerNorm * centerNorm * 22;
      const rot = centerNorm * 0.14;

      for (let r = 0; r < glyph.length; r++) {
        for (let c = 0; c < glyph[r].length; c++) {
          if (glyph[r][c] === '#') {
            mctx.save();
            mctx.translate(curX + c * stitch, archY + r * stitch);
            mctx.rotate(rot);
            drawVStitch(mctx, 0, 0, stitch, stitch * 0.94, theme.heroMerry, li * 97 + r * 17 + c * 7);
            mctx.restore();
          }
        }
      }
      curX += gw + letterGap;
    }

    const miniPine = [
      '....#....',
      '...###...',
      '..#####..',
      '...###...',
      '..#####..',
      '.#######.',
      '..#####..',
      '.#######.',
      '#########',
      '...###...',
    ];
    const drawMiniPine = (ox: number, oy: number) => {
      const s = 4.4;
      for (let r = 0; r < miniPine.length; r++) {
        for (let c = 0; c < miniPine[r].length; c++) {
          if (miniPine[r][c] === '#') {
            drawVStitch(mctx, ox + c * s, oy + r * s, s, s * 0.94, theme.heroPine, r * 23 + c * 11);
          }
        }
      }
    };
    drawMiniPine(580, 92);
    drawMiniPine(64, 212);

    const sparkles: Array<[number, number]> = [
      [136, 62],
      [186, 42],
      [492, 46],
      [536, 152],
      [522, 232],
      [94, 158],
    ];
    sparkles.forEach(([sx, sy], idx) => {
      const s = 3.2;
      drawVStitch(mctx, sx, sy - s, s, s, theme.heroPine, idx + 1);
      drawVStitch(mctx, sx, sy + s, s, s, theme.heroPine, idx + 2);
      drawVStitch(mctx, sx - s, sy, s, s, theme.heroPine, idx + 3);
      drawVStitch(mctx, sx + s, sy, s, s, theme.heroPine, idx + 4);
    });

    // Layer 2: 3D twisted yarn "Christmas" + loop flourish
    const y = document.createElement('canvas');
    y.width = bw;
    y.height = bh;
    const yctx = y.getContext('2d')!;
    yctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    HERO_YARN_STROKES.forEach((pts, idx) => {
      const thick =
        idx === HERO_YARN_STROKES.length - 1 ? 8.5 : idx === HERO_YARN_STROKES.length - 2 ? 9.5 : 12.5;
      drawTwistedYarnPath(yctx, pts, thick, theme.heroYarn);
    });

    merryBaked = m;
    yarnBaked = y;
    const sc = document.createElement('canvas');
    sc.width = bw;
    sc.height = bh;
    scratchCanvas = sc;
  };

  const blitMasked = (
    ctx: CanvasRenderingContext2D,
    src: HTMLCanvasElement,
    p: number,
    axis: 'ttb' | 'ltr'
  ) => {
    if (p <= 0.002) return;
    if (p >= 0.998) {
      ctx.drawImage(src, 0, 0);
      return;
    }
    const temp = scratchCanvas!;
    const tctx = temp.getContext('2d')!;
    tctx.globalCompositeOperation = 'source-over';
    tctx.clearRect(0, 0, bw, bh);
    if (axis === 'ltr') {
      const soft = bw * 0.12;
      const edge = p * (bw + soft);
      const dw = Math.min(bw, Math.ceil(edge));
      if (dw <= 0) return;
      tctx.drawImage(src, 0, 0, dw, bh, 0, 0, dw, bh);
      tctx.globalCompositeOperation = 'destination-in';
      const g = tctx.createLinearGradient(Math.max(0, edge - soft), 0, Math.min(bw, edge), 0);
      g.addColorStop(0, 'rgba(0,0,0,1)');
      g.addColorStop(1, 'rgba(0,0,0,0)');
      tctx.fillStyle = g;
      tctx.fillRect(0, 0, dw, bh);
    } else {
      const soft = bh * 0.14;
      const edge = p * (bh + soft);
      const dh = Math.min(bh, Math.ceil(edge));
      if (dh <= 0) return;
      tctx.drawImage(src, 0, 0, bw, dh, 0, 0, bw, dh);
      tctx.globalCompositeOperation = 'destination-in';
      const g = tctx.createLinearGradient(0, Math.max(0, edge - soft), 0, Math.min(bh, edge));
      g.addColorStop(0, 'rgba(0,0,0,1)');
      g.addColorStop(1, 'rgba(0,0,0,0)');
      tctx.fillStyle = g;
      tctx.fillRect(0, 0, bw, dh);
    }
    tctx.globalCompositeOperation = 'source-over';
    ctx.drawImage(temp, 0, 0);
  };

  const set = (rawP: number) => {
    const p = Math.max(0, Math.min(1, rawP));
    if (lastP >= 0 && Math.abs(p - lastP) < 0.002 && p > 0.002 && p < 0.998) return;
    lastP = p;
    if (!merryBaked || !yarnBaked) bakeLayers();
    if (canvas.width !== bw || canvas.height !== bh) {
      canvas.width = bw;
      canvas.height = bh;
    }
    const ctx = canvas.getContext('2d')!;
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, bw, bh);

    if (p >= 0.998) {
      ctx.drawImage(merryBaked!, 0, 0);
      ctx.drawImage(yarnBaked!, 0, 0);
      return;
    }

    // "MERRY" stitches in quickly top-to-bottom while "Christmas" glides left-to-right
    const merryP = Math.min(1, p * 1.55);
    const yarnP = Math.max(0, Math.min(1, (p - 0.08) / 0.88));
    blitMasked(ctx, merryBaked!, merryP, 'ttb');
    blitMasked(ctx, yarnBaked!, yarnP, 'ltr');
  };

  return {
    set,
    retheme() {
      merryBaked = null;
      yarnBaked = null;
      const prev = lastP < 0 ? 1 : lastP;
      lastP = -1;
      set(prev);
    },
  };
}

/**
 * Baked Rudolph reindeer with antlers & cozy scarf (`ltr` reveal).
 */
export function createReindeerReveal(canvas: HTMLCanvasElement): BakedReveal {
  const art = [
    '....a.......a....',
    '..a.a.a...a.a.a..',
    '...aaa.....aaa...',
    '.....a.....a.....',
    '....bbbbbbbbb....',
    '...bbbbbbbbbbb...',
    '..bbwbbbbbbbwbb..',
    '..bbkbbbbbbbkbb..',
    '...bbbbbbbbbbb...',
    '....bbbRRRbbb....',
    '.....bRRRRRb.....',
    '......bbbbb......',
    '....sssssssss....',
    '...ssgsssssgss...',
    '....sss...sss....',
    '....bbb...bbb....',
    '...bbbbbbbbbbb...',
    '..bbbbbbbbbbbbb..',
    '..bbb.bbbbb.bbb..',
    '..bb..bbbbb..bb..',
    '......bb.bb......',
    '......bb.bb......',
    '.....kkk.kkk.....',
  ];
  const stitch = 7;
  const pad = 6;
  return new BakedReveal(
    canvas,
    art[0].length * stitch + pad * 2,
    art.length * stitch + pad * 2,
    'ltr',
    (ctx) => {
      paintKnitSprite(
        ctx,
        art,
        {
          a: '#6e4526',
          b: '#9c6337',
          w: '#fdf3e7',
          k: '#12304d',
          R: '#d6222a',
          s: '#b41d24',
          g: '#e9b43a',
        },
        stitch,
        pad
      );
    }
  );
}

/**
 * Baked global snowy valley panorama (`ltr` reveal).
 */
export function createValleyVistaReveal(canvas: HTMLCanvasElement): BakedReveal {
  const cols = 128;
  const rows = 28;
  const stitch = 5.2;
  return new BakedReveal(canvas, cols * stitch, rows * stitch, 'ltr', (ctx) => {
    const grid: Array<Array<string | null>> = Array.from({ length: rows }, () =>
      Array.from({ length: cols }, () => null)
    );
    const set = (x: number, y: number, col: string) => {
      if (x >= 0 && x < cols && y >= 0 && y < rows) grid[y][x] = col;
    };
    const rect = (x: number, y: number, rw: number, rh: number, col: string) => {
      for (let j = 0; j < rh; j++) for (let i = 0; i < rw; i++) set(x + i, y + j, col);
    };

    const blue = '#1e5078';
    const navy = '#12304d';
    const red = '#b41d24';
    const gold = '#e9b43a';
    const green = '#2e7248';
    const snow = '#ffffff';
    const earth = '#9e5d38';
    const warm = '#f5ca64';

    for (let x = 0; x < cols; x++) {
      const hill = Math.round(22 + Math.sin(x * 0.09) * 1.5 + Math.cos(x * 0.04) * 1);
      for (let y = hill; y < rows; y++) {
        set(x, y, y === hill ? snow : y === hill + 1 ? '#dce8f2' : '#c6daea');
      }
    }

    const drawTree = (cx: number, baseY: number, height: number, col = green) => {
      for (let i = 0; i < height; i++) {
        const half = Math.floor(i * 0.65 + 0.5);
        for (let dx = -half; dx <= half; dx++) {
          const y = baseY - height + i;
          set(cx + dx, y, i % 3 === 0 && Math.abs(dx) === half ? snow : col);
        }
      }
      set(cx, baseY, earth);
    };

    drawTree(4, 22, 8, blue);
    drawTree(9, 23, 6, green);

    // Mosque dome + minaret
    rect(15, 16, 9, 7, blue);
    rect(17, 13, 5, 3, blue);
    rect(18, 12, 3, 1, snow);
    set(19, 10, gold);
    set(19, 11, gold);
    rect(18, 19, 3, 4, warm);
    rect(25, 11, 2, 12, blue);
    set(25, 10, gold);
    set(26, 10, gold);

    drawTree(30, 22, 7, green);

    // Korean Hanok
    rect(36, 17, 8, 5, '#d6c1a7');
    rect(39, 19, 2, 3, warm);
    rect(34, 15, 12, 2, navy);
    set(33, 14, navy);
    set(46, 14, navy);
    rect(36, 14, 8, 1, snow);

    // Pagoda
    rect(52, 18, 5, 5, red);
    rect(50, 17, 9, 1, navy);
    rect(52, 14, 5, 3, red);
    rect(51, 13, 7, 1, navy);
    rect(53, 10, 3, 3, red);
    rect(52, 9, 5, 1, snow);
    set(54, 7, gold);
    set(54, 8, gold);
    set(54, 19, warm);

    drawTree(62, 23, 6, blue);

    // Onion domes cathedral
    rect(67, 16, 9, 7, '#fdf3e7');
    rect(68, 17, 7, 6, red);
    rect(70, 19, 3, 4, warm);
    rect(68, 13, 2, 3, blue);
    set(68, 12, gold);
    rect(70, 10, 3, 6, gold);
    set(71, 8, gold);
    set(71, 9, gold);
    rect(74, 13, 2, 3, green);
    set(74, 12, gold);

    // Tropical stilt house
    set(81, 21, earth);
    set(81, 22, earth);
    set(87, 21, earth);
    set(87, 22, earth);
    rect(81, 16, 7, 5, earth);
    rect(83, 18, 3, 2, warm);
    rect(80, 15, 9, 1, '#c9974c');
    rect(82, 14, 5, 1, '#c9974c');

    // Adobe mission
    rect(93, 15, 8, 8, '#d49a6a');
    rect(95, 12, 4, 3, '#d49a6a');
    rect(96, 13, 2, 1, navy);
    rect(96, 19, 2, 4, earth);
    rect(93, 14, 8, 1, snow);

    // Nordic Stave Church
    rect(106, 16, 6, 7, navy);
    rect(105, 15, 8, 1, snow);
    rect(107, 12, 4, 3, navy);
    rect(108, 9, 2, 3, navy);
    set(108, 7, gold);
    set(109, 8, gold);
    rect(108, 19, 2, 3, warm);

    // Thatched cottage & pines
    rect(116, 17, 6, 6, '#fdf3e7');
    rect(118, 19, 2, 2, warm);
    rect(115, 15, 8, 2, earth);
    rect(116, 14, 6, 1, snow);
    drawTree(124, 22, 8, green);

    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        const col = grid[r][c];
        if (col) {
          drawVStitch(ctx, c * stitch, r * stitch, stitch, stitch * 0.94, col, r * 31 + c * 11);
        }
      }
    }
  });
}

/**
 * Baked Moment 1 California sunset beach patch (`ttb` reveal).
 */
export function createBeachPatchReveal(canvas: HTMLCanvasElement): BakedReveal {
  const cols = 38;
  const rows = 30;
  const stitch = 7;
  return new BakedReveal(canvas, cols * stitch, rows * stitch, 'ttb', (ctx) => {
    const grid: string[][] = Array.from({ length: rows }, (_, r) =>
      Array.from({ length: cols }, (_, c) => {
        if (r < 5) return '#d9534f';
        if (r < 10) return '#e87f4f';
        if (r < 15) return '#f2b857';
        if (r < 18) return '#f7db86';
        if (r < 24) {
          const distSun = Math.abs(c - 19);
          if (distSun < (25 - r) * 0.65 && (r + c) % 2 === 0) return '#f5c762';
          return r % 2 === 0 ? '#1e5078' : '#266391';
        }
        return r === 24 && c % 3 === 0 ? '#fdf3e7' : '#e6c48c';
      })
    );

    for (let r = 11; r <= 17; r++) {
      for (let c = 15; c <= 23; c++) {
        if (Math.hypot(c - 19, r - 16) <= 4.1) grid[r][c] = '#fff3c4';
      }
    }

    const drawPalm = (baseX: number, lean: number, topY: number) => {
      const trunk = '#6e472b';
      const leaf = '#276b43';
      const leafHi = '#3a8c54';
      for (let y = 26; y >= topY; y--) {
        const t = (26 - y) / (26 - topY);
        const x = Math.round(baseX + Math.sin(t * 1.4) * lean);
        if (x >= 0 && x < cols) {
          grid[y][x] = trunk;
          if (x + 1 < cols && y > 22) grid[y][x + 1] = trunk;
        }
      }
      const tx = Math.round(baseX + Math.sin(1.4) * lean);
      const fronds = [
        [-6, 1], [-5, 0], [-4, -1], [-3, -1], [-2, -1], [-1, 0],
        [6, 1], [5, 0], [4, -1], [3, -1], [2, -1], [1, 0],
        [-4, -3], [-3, -3], [-2, -2], [-1, -1],
        [4, -3], [3, -3], [2, -2], [1, -1],
        [-4, 2], [-3, 1], [4, 2], [3, 1], [0, -2], [0, -1],
      ];
      fronds.forEach(([dx, dy], i) => {
        const fx = tx + dx;
        const fy = topY + dy;
        if (fx >= 0 && fx < cols && fy >= 0 && fy < rows) {
          grid[fy][fx] = i % 3 === 0 ? leafHi : leaf;
        }
      });
      const lights: Array<[number, number, string]> = [
        [tx - 4, topY, '#e9b43a'],
        [tx - 2, topY - 1, '#ff4d57'],
        [tx + 1, topY - 1, '#6ec5f5'],
        [tx + 4, topY, '#e9b43a'],
        [tx, topY + 3, '#ff4d57'],
        [tx + (lean > 0 ? -1 : 1), topY + 6, '#e9b43a'],
      ];
      lights.forEach(([lx, ly, col]) => {
        if (lx >= 0 && lx < cols && ly >= 0 && ly < rows) grid[ly][lx] = col;
      });
    };

    drawPalm(9, 3.2, 8);
    drawPalm(29, -3.2, 10);

    for (let r = 0; r < rows; r++) {
      grid[r][0] = '#1e5078';
      grid[r][cols - 1] = '#1e5078';
    }
    for (let c = 0; c < cols; c++) {
      grid[0][c] = '#1e5078';
      grid[rows - 1][c] = '#1e5078';
    }

    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        drawVStitch(ctx, c * stitch, r * stitch, stitch, stitch * 0.94, grid[r][c], r * 29 + c * 11);
      }
    }
  });
}

/**
 * Baked Moment 2 crimson heart patch (`ttb` reveal).
 */
export function createHeartPatchReveal(canvas: HTMLCanvasElement): BakedReveal {
  const cols = 34;
  const rows = 30;
  const stitch = 7.4;
  return new BakedReveal(canvas, cols * stitch, rows * stitch, 'ttb', (ctx) => {
    const grid: string[][] = Array.from({ length: rows }, () =>
      Array.from({ length: cols }, () => '#fdf3e7')
    );

    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        const border = r === 0 || r === rows - 1 || c === 0 || c === cols - 1;
        const inner = r === 2 || r === rows - 3 || c === 2 || c === cols - 3;
        if (border) grid[r][c] = '#1e5078';
        else if (inner && (r + c) % 2 === 0) grid[r][c] = '#b41d24';
      }
    }

    for (let r = 5; r < rows - 4; r++) {
      for (let c = 5; c < cols - 5; c++) {
        const nx = (c - (cols - 1) / 2) / 9.2;
        const ny = -(r - (rows - 1) / 2 + 0.8) / 8.5;
        const val = Math.pow(nx * nx + ny * ny - 1, 3) - nx * nx * ny * ny * ny;
        if (val <= 0) {
          if (nx < -0.25 && ny > 0.25 && val > -0.35) {
            grid[r][c] = '#d9383e';
          } else if (Math.abs(nx) < 0.22 && Math.abs(ny - 0.05) < 0.22 && (r + c) % 2 === 0) {
            grid[r][c] = '#e9b43a';
          } else {
            grid[r][c] = '#b41d24';
          }
        }
      }
    }

    const corners = [
      [5, 5],
      [cols - 6, 5],
      [5, rows - 6],
      [cols - 6, rows - 6],
    ];
    corners.forEach(([cx, cy]) => {
      grid[cy][cx] = '#1e5078';
      grid[cy - 1][cx] = '#1e5078';
      grid[cy + 1][cx] = '#1e5078';
      grid[cy][cx - 1] = '#1e5078';
      grid[cy][cx + 1] = '#1e5078';
    });

    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        drawVStitch(ctx, c * stitch, r * stitch, stitch, stitch * 0.94, grid[r][c], r * 31 + c * 17);
      }
    }
  });
}

/**
 * Baked cultural textile quilt square (`ttb` reveal).
 */
export function createQuiltSquareReveal(
  canvas: HTMLCanvasElement,
  item: QuiltItem
): BakedReveal {
  const N = 24;
  const stitch = 6;
  const size = N * stitch;
  return new BakedReveal(canvas, size, size, 'ttb', (ctx) => {
    const [bg, c1, c2, c3] = item.palette;
    const grid: string[][] = Array.from({ length: N }, () =>
      Array.from({ length: N }, () => bg)
    );
    const mid = (N - 1) / 2;

    for (let r = 0; r < N; r++) {
      for (let c = 0; c < N; c++) {
        const dx = Math.abs(c - mid);
        const dy = Math.abs(r - mid);
        const dist = Math.hypot(dx, dy);

        switch (item.id) {
          case 'kantha': {
            if (r === 1 || r === N - 2 || c === 1 || c === N - 2) {
              if ((r + c) % 2 === 0) grid[r][c] = c2;
            } else if (dist < 3.2) {
              grid[r][c] = c1;
            } else if (dist < 6.8 && (Math.abs(dx - dy) < 1.3 || dx < 1.2 || dy < 1.2)) {
              grid[r][c] = c2;
            } else if (Math.abs(dist - 8.2) < 0.9) {
              grid[r][c] = c1;
            } else if (r % 3 === 0 && (c + Math.round(Math.sin(r) * 2)) % 2 === 0) {
              grid[r][c] = c3;
            }
            break;
          }
          case 'sashiko': {
            const wx = (c % 8) - 4;
            const wy = r % 6;
            const rad = Math.hypot(wx, wy);
            if (Math.abs(rad - 2.2) < 0.55 || Math.abs(rad - 4.4) < 0.55) {
              grid[r][c] = c1;
            } else if ((r + c) % 6 === 0) {
              grid[r][c] = c2;
            }
            break;
          }
          case 'tenango': {
            if (dx < 1.2 && r > 3 && r < N - 4) grid[r][c] = c2;
            if (Math.abs(dx - (N - 4 - r) * 0.55) < 1.1 && r > 7 && r < 18) grid[r][c] = c2;
            if (Math.hypot(dx - 5.5, r - 8) < 2.6) grid[r][c] = c1;
            if (Math.hypot(dx, r - 5) < 2.6) grid[r][c] = c3;
            if (Math.hypot(dx - 6.5, r - 16) < 2.3) grid[r][c] = c1;
            if (Math.hypot(dx - 5.5, r - 8) < 1.0) grid[r][c] = c3;
            break;
          }
          case 'adire': {
            if (r % 8 === 0 || c % 8 === 0) grid[r][c] = c1;
            else if (r % 8 === 4 && c % 8 === 4) grid[r][c] = c3;
            else if (Math.abs((r % 8) - 4) + Math.abs((c % 8) - 4) === 2) grid[r][c] = c1;
            else if ((r + c) % 4 === 0) grid[r][c] = c2;
            break;
          }
          case 'vyshyvka': {
            const man = Math.round(dx + dy);
            if (man === 9 || man === 5) grid[r][c] = c1;
            else if (man === 7 && (r + c) % 2 === 0) grid[r][c] = c2;
            else if (dx < 1.1 || dy < 1.1) {
              if (dist < 8) grid[r][c] = c1;
            } else if (Math.abs(dx - dy) < 0.8 && dist < 7) {
              grid[r][c] = c2;
            }
            if (dist < 2.2) grid[r][c] = c3;
            break;
          }
          case 'boteh': {
            const px = c - mid;
            const py = r - mid;
            const curve = px - Math.sin((py + 8) * 0.35) * 2.2;
            const d = Math.hypot(curve * 1.2, py * 0.88);
            if (d < 6.8 && py > -7) {
              grid[r][c] = d > 5.4 ? c1 : d < 2.4 ? c2 : (r + c) % 2 === 0 ? c1 : c3;
            }
            if ((r === 2 || r === N - 3) && c % 2 === 0) grid[r][c] = c1;
            break;
          }
          case 'awayo': {
            if (r < 4 || r >= N - 4) grid[r][c] = r % 2 === 0 ? c2 : c1;
            else if (r === 5 || r === N - 6) grid[r][c] = c3;
            else if (r >= 7 && r <= 16) {
              const d = Math.abs((c % 8) - 3.5) + Math.abs(r - 11.5);
              if (d < 2.1) grid[r][c] = c1;
              else if (d < 3.4) grid[r][c] = c2;
              else if (d < 4.5) grid[r][c] = '#fdf3e7';
            }
            break;
          }
          case 'selburose': {
            const ax = Math.abs(c - mid);
            const ay = Math.abs(r - mid);
            const diag = Math.abs(ax - ay);
            if (
              (ax <= 1.2 && ay <= 9.5) ||
              (ay <= 1.2 && ax <= 9.5) ||
              (diag <= 1.1 && ax <= 8 && ay <= 8) ||
              (Math.abs(ax + ay - 6.5) < 1.1 && ax <= 5.5 && ay <= 5.5)
            ) {
              grid[r][c] = c1;
            }
            if (ax < 1.8 && ay < 1.8) grid[r][c] = c2;
            if ((r === 1 || r === N - 2) && c % 2 === 0) grid[r][c] = c1;
            break;
          }
          case 'tatreez': {
            const man = Math.round(dx + dy);
            if (man <= 8 && man >= 6) grid[r][c] = c1;
            else if (man <= 4 && man >= 3) grid[r][c] = c2;
            else if (man <= 2) grid[r][c] = c1;
            if ((r === 2 || r === N - 3 || c === 2 || c === N - 3) && (r + c) % 2 === 0) {
              grid[r][c] = c3;
            }
            break;
          }
          case 'kawung': {
            const gx = (c % 12) - 5.5;
            const gy = (r % 12) - 5.5;
            const d1 = Math.hypot(gx - 2.6, gy);
            const d2 = Math.hypot(gx + 2.6, gy);
            const d3 = Math.hypot(gx, gy - 2.6);
            const d4 = Math.hypot(gx, gy + 2.6);
            if (d1 < 2.5 || d2 < 2.5 || d3 < 2.5 || d4 < 2.5) {
              grid[r][c] = c1;
              if (d1 < 1.0 || d2 < 1.0 || d3 < 1.0 || d4 < 1.0) grid[r][c] = c2;
            } else if (Math.hypot(gx, gy) < 1.3) {
              grid[r][c] = c3;
            }
            break;
          }
          case 'bojagi': {
            if (r === 8 || r === 16 || c === 9 || c === 16) grid[r][c] = '#fdf3e7';
            else if (r < 8 && c < 9) grid[r][c] = c1;
            else if (r < 8 && c >= 16) grid[r][c] = c2;
            else if (r >= 8 && r < 16 && c >= 9 && c < 16) grid[r][c] = c2;
            else if (r >= 16 && c < 9) grid[r][c] = c3;
            else if (r >= 16 && c >= 16) grid[r][c] = c1;
            else grid[r][c] = bg;
            break;
          }
          case 'aran': {
            const wave = Math.sin(r * 0.65) * 2.2;
            const cable1 = Math.abs(c - (7 + wave));
            const cable2 = Math.abs(c - (7 - wave));
            const cable3 = Math.abs(c - (16 + wave));
            const cable4 = Math.abs(c - (16 - wave));
            if (cable1 < 1.35 || cable3 < 1.35) grid[r][c] = '#ffffff';
            else if (cable2 < 1.35 || cable4 < 1.35) grid[r][c] = c1;
            else if (c === 11 || c === 12) grid[r][c] = r % 2 === 0 ? c2 : c1;
            else if (c === 2 || c === N - 3) grid[r][c] = c2;
            break;
          }
        }
      }
    }

    for (let r = 0; r < N; r++) {
      for (let c = 0; c < N; c++) {
        drawVStitch(ctx, c * stitch, r * stitch, stitch, stitch * 0.94, grid[r][c], r * 23 + c * 7);
      }
    }
  });
}

/**
 * Baked knitted cultural figure (`ttb` reveal).
 */
export function createPersonReveal(
  canvas: HTMLCanvasElement,
  person: PersonItem
): BakedReveal {
  const art = [
    '........hhhhhh........',
    '.......hhhhhhhh.......',
    '.......hssssssh.......',
    '.......hskssksh.......',
    '........ssssss........',
    '.........ssss.........',
    '......tttttttttt......',
    '...tttttttttttttttt...',
    'ssstttttaaaaaatttttsss',
    'ss...tttttttttttt...ss',
    '......tttttttttt......',
    '......tttaaaattt......',
    '......bbbbbbbbbb......',
    '.....bbbbbbbbbbbb.....',
    '.....bbbaaaaaabbb.....',
    '.....bbbbbbbbbbbb.....',
    '......bbbb..bbbb......',
    '......bbbb..bbbb......',
    '.......kk....kk.......',
    '......kkk....kkk......',
  ];

  const mod = [...art];
  if (person.hat === 'sombrero') {
    mod[0] = '........aaaaaa........';
    mod[1] = '....aaaaaaaaaaaaaa....';
  } else if (person.hat === 'crown') {
    mod[0] = '.......a.a..a.a.......';
    mod[1] = '.......aaaaaaaa.......';
  } else if (person.hat === 'chullo' || person.hat === 'beanie') {
    mod[0] = '.........aaaa.........';
    mod[1] = '.......tttttttt.......';
  } else if (person.hat === 'headscarf') {
    mod[0] = '.......aaaaaaaa.......';
    mod[1] = '......aaaaaaaaaa......';
  } else if (person.hat === 'beret') {
    mod[0] = '......tttttttt........';
    mod[1] = '.......tttttttt.......';
  }

  const stitch = 4.6;
  const pad = 1;
  return new BakedReveal(
    canvas,
    mod[0].length * stitch + pad * 2,
    mod.length * stitch + pad * 2,
    'ttb',
    (ctx) => {
      paintKnitSprite(
        ctx,
        mod,
        {
          h: person.hair,
          s: person.skin,
          k: '#12304d',
          t: person.top,
          b: person.bottom,
          a: person.accent,
        },
        stitch,
        pad
      );
    }
  );
}

/**
 * Baked tall knitted World Christmas Tree (`ttb` reveal).
 */
export function createWorldTreeReveal(canvas: HTMLCanvasElement): BakedReveal {
  const cols = 56;
  const rows = 70;
  const stitch = 6.5;
  return new BakedReveal(canvas, cols * stitch, rows * stitch, 'ttb', (ctx) => {
    const cx = (cols - 1) / 2;
    const grid: Array<Array<string | null>> = Array.from({ length: rows }, () =>
      Array.from({ length: cols }, () => null)
    );

    for (let r = 1; r <= 8; r++) {
      for (let c = 22; c <= 33; c++) {
        const dx = Math.abs(c - cx);
        const dy = Math.abs(r - 4.5);
        if (dx + dy <= 3.8 || (dx <= 1 && dy <= 4) || (dy <= 1 && dx <= 4)) {
          grid[r][c] = dx + dy < 1.8 ? '#fff3c4' : '#e9b43a';
        }
      }
    }

    for (let r = 8; r <= 59; r++) {
      const t = (r - 8) / 51;
      const tierWave = Math.sin(((r - 8) % 10) * 0.34) * 2.5;
      const halfW = 2 + t * 22 + tierWave;
      for (let c = Math.floor(cx - halfW); c <= Math.ceil(cx + halfW); c++) {
        if (c < 1 || c >= cols - 1) continue;
        const edgeDist = halfW - Math.abs(c - cx);
        const garland1 = Math.abs(r - (18 + Math.sin((c - cx) * 0.22 + 0.5) * 2.5));
        const garland2 = Math.abs(r - (32 + Math.sin((c - cx) * 0.18 - 0.5) * 3));
        const garland3 = Math.abs(r - (47 + Math.sin((c - cx) * 0.15 + 0.4) * 3.5));

        if (garland1 < 0.85 || garland2 < 0.85 || garland3 < 0.85) {
          grid[r][c] = '#e9b43a';
        } else if (edgeDist < 1.3 && (r % 10 === 7 || r % 10 === 8)) {
          grid[r][c] = '#fdf3e7';
        } else {
          grid[r][c] = (r + c) % 4 === 0 ? '#2f7a4d' : (r * 3 + c) % 5 === 0 ? '#1d5234' : '#24663f';
        }
      }
    }

    for (let r = 60; r <= 66; r++) {
      for (let c = 24; c <= 31; c++) {
        grid[r][c] = c % 2 === 0 ? '#6e4526' : '#57351c';
      }
    }
    for (let r = 66; r <= 68; r++) {
      for (let c = 17; c <= 38; c++) {
        if (r === 66 && (c < 20 || c > 35)) continue;
        grid[r][c] = r === 66 ? '#b41d24' : '#fdf3e7';
      }
    }

    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        const col = grid[r][c];
        if (col) {
          drawVStitch(ctx, c * stitch, r * stitch, stitch, stitch * 0.94, col, r * 37 + c * 13);
        }
      }
    }
  });
}

/**
 * Baked cozy knitted winter cabin (`ltr` reveal).
 */
export function createCabinReveal(canvas: HTMLCanvasElement): BakedReveal {
  const art = [
    '...............ccc........',
    '...............ccc........',
    '..........ssssssss........',
    '........ssssssssssss......',
    '......ssrrrrrrrrrrrrss....',
    '....ssrrrrrrrrrrrrrrrrss..',
    '..ssrrrrrrrrrrrrrrrrrrrrss',
    'ssrrrrrrrrrrrrrrrrrrrrrrrr',
    '...bbbbbbbbbbbbbbbbbbbb...',
    '...b..yyyy..dd..yyyy..b...',
    '...b..ybyy..dd..ybyy..b...',
    '...b..yyyy..dd..yyyy..b...',
    '...b........dd........b...',
    '...b........ddg.......b...',
    '...b........dd........b...',
    '..ssssssssssssssssssssss..',
    '.ssssssssssssssssssssssss.',
  ];
  const stitch = 6.4;
  const pad = 4;
  return new BakedReveal(
    canvas,
    art[0].length * stitch + pad * 2,
    art.length * stitch + pad * 2,
    'ltr',
    (ctx) => {
      paintKnitSprite(
        ctx,
        art,
        {
          c: '#6e7c8a',
          s: '#fdf3e7',
          r: '#b41d24',
          b: '#7a4b2a',
          y: '#f7cf59',
          d: '#1e5078',
          g: '#e9b43a',
        },
        stitch,
        pad
      );
    }
  );
}

/**
 * Baked knitted snowman with perched red cardinal (`ltr` reveal).
 */
export function createSnowmanReveal(canvas: HTMLCanvasElement): BakedReveal {
  const art = [
    '......kkkkkk........',
    '......kkkkkk........',
    '......rrrrrr........',
    '....kkkkkkkkkk......',
    '.....wwwwwwww.......',
    '....wwkwwwwkww......',
    '....wwwwwoooow......',
    '.....wwwwwwww.......',
    '....rrrrrrrrrr......',
    '...rrggrrrrgrr......',
    '..t..wwwwwwww..r....',
    '.t..wwwwkwwwwwrrr...',
    't...wwwwwwwwww.t....',
    '....wwwwkwwwww..t...',
    '...wwwwwwwwwwww.....',
    '...wwwwwkwwwwww.....',
    '...wwwwwwwwwwww.....',
    '....wwwwwwwwww......',
  ];
  const stitch = 6.4;
  const pad = 4;
  return new BakedReveal(
    canvas,
    art[0].length * stitch + pad * 2,
    art.length * stitch + pad * 2,
    'ltr',
    (ctx) => {
      paintKnitSprite(
        ctx,
        art,
        {
          k: '#12304d',
          r: '#b41d24',
          g: '#e9b43a',
          w: '#fdf3e7',
          o: '#e87a24',
          t: '#6e4526',
        },
        stitch,
        pad
      );
    }
  );
}

/**
 * Baked knitted "25" emblem for the finale signature card (`ltr` reveal).
 */
export function createTwentyFiveReveal(canvas: HTMLCanvasElement): BakedReveal {
  const d2 = PIXEL_FONT['2'];
  const d5 = PIXEL_FONT['5'];
  const art: string[] = [];
  for (let r = 0; r < d2.length; r++) {
    art.push(d2[r] + '..' + d5[r]);
  }
  const stitch = 6.5;
  const pad = 4;
  return new BakedReveal(
    canvas,
    art[0].length * stitch + pad * 2,
    art.length * stitch + pad * 2,
    'ltr',
    (ctx) => {
      paintKnitSprite(ctx, art, { '#': '#fdf3e7' }, stitch, pad);
    }
  );
}

// ============================================================
// STATIC LAZY-PAINTED EMBLEMS
// ============================================================
export function drawKnittedMoon(canvas: HTMLCanvasElement): void {
  const N = 16;
  const stitch = 5.5;
  const size = N * stitch;
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  canvas.width = size * dpr;
  canvas.height = size * dpr;
  canvas.style.aspectRatio = '1 / 1';
  const ctx = canvas.getContext('2d')!;
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

  for (let r = 0; r < N; r++) {
    for (let c = 0; c < N; c++) {
      const d = Math.hypot(c - 7.5, r - 7.5);
      if (d <= 6.8) {
        const crater =
          Math.hypot(c - 5.5, r - 5.5) < 1.4 ||
          Math.hypot(c - 10, r - 9) < 1.7 ||
          Math.hypot(c - 6.2, r - 10.5) < 1.1;
        drawVStitch(
          ctx,
          c * stitch,
          r * stitch,
          stitch,
          stitch * 0.94,
          crater ? '#e7d7b8' : '#fdf3e7',
          r * 19 + c * 11
        );
      }
    }
  }
}

export function drawSantaSleigh(canvas: HTMLCanvasElement): void {
  const art = [
    '..................................a...a.....a...a.....a...a..',
    '..rr..............................bbbbb.....bbbbb.....bbbbb..',
    '.rwwr.....gg.......................bbbbb.....bbbbb.....bbbbbR',
    '.rrrrr...gggg...gg================bbbbbb====bbbbbb====bbbbbb.',
    'rrrrrrrr.ggggggggg................bb..bb....bb..bb....bb..bb.',
    '.gggggggggggggg...................b....b....b....b....b....b.',
    'gggggggggggggggg.............................................',
  ];
  renderKnitSprite(
    canvas,
    art,
    {
      r: '#d6222a',
      w: '#fdf3e7',
      g: '#e9b43a',
      '=': '#e9b43a',
      a: '#d8b48a',
      b: '#c48a56',
      R: '#ff3b45',
    },
    4,
    2
  );
}

export function drawOrnamentSprite(canvas: HTMLCanvasElement, item: OrnamentItem): void {
  const N = 13;
  const stitch = 3.2;
  const size = N * stitch;
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  canvas.width = size * dpr;
  canvas.height = size * dpr;
  const ctx = canvas.getContext('2d')!;
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.clearRect(0, 0, size, size);

  const [c1, c2, c3] = item.colors;
  const mid = 6;
  drawVStitch(ctx, mid * stitch, 0, stitch, stitch, '#e9b43a', 1);

  for (let r = 1; r < N; r++) {
    for (let c = 0; c < N; c++) {
      const dx = Math.abs(c - mid);
      const dy = Math.abs(r - (mid + 0.5));
      const d = Math.hypot(dx, dy);
      let col: string | null = null;

      switch (item.id) {
        case 'parol':
        case 'pinata':
          if (dx + dy <= 4.5 || (dx <= 1 && dy <= 5.2) || (dy <= 1 && dx <= 5.2)) {
            col = d < 2 ? c3 : (r + c) % 2 === 0 ? c1 : c2;
          }
          break;
        case 'cross':
          if (dx <= 1 || dy <= 1 || (dx === 2 && dy === 2)) {
            if (dx <= 4 && dy <= 4.5) col = dx === 0 || dy === 0 ? c1 : c2;
          }
          break;
        case 'lebkuchen': {
          const nx = (c - mid) / 4.2;
          const ny = -(r - 6.5) / 4.2;
          if (Math.pow(nx * nx + ny * ny - 1, 3) - nx * nx * ny * ny * ny <= 0) {
            col = Math.abs(nx) < 0.35 && Math.abs(ny) < 0.35 ? c2 : c1;
          }
          break;
        }
        case 'lantern':
        case 'fanous':
          if (dx <= 3.2 && dy <= 4.2 && !(dx >= 3 && dy >= 3.5)) {
            col = dy >= 3.3 ? c2 : dx === 0 ? c3 : c1;
          }
          break;
        case 'dreidel':
          if (
            (r <= 3 && dx <= 1) ||
            (r > 3 && r <= 8 && dx <= 3) ||
            (r > 8 && dx <= Math.max(0, 11 - r))
          ) {
            col = r === 6 && dx <= 1 ? c2 : c1;
          }
          break;
        case 'karavaki':
          if (
            (r >= 8 && r <= 10 && dx <= 5 - (r - 8)) ||
            (r >= 2 && r <= 7 && (c === mid || (c > mid && c - mid <= 8 - r)))
          ) {
            col = r >= 8 ? c2 : c1;
          }
          break;
        case 'kinara':
          if (r === 10 && dx <= 4) col = c3;
          else if (r >= 4 && r <= 9 && (c === 3 || c === 6 || c === 9))
            col = c === 6 ? '#1b2130' : c === 3 ? c1 : c2;
          else if (r === 3 && (c === 3 || c === 6 || c === 9)) col = '#fff3c4';
          break;
        case 'diya':
          if (r >= 7 && r <= 10 && dx <= 5 - (r - 7)) col = c1;
          else if (r >= 3 && r <= 6 && dx <= (r <= 4 ? 0.5 : 1.5)) col = r <= 4 ? c3 : c2;
          break;
        default:
          if (d <= 4.8) {
            if (d > 3.9) col = c2;
            else if (dx === 0 || dy === 0) col = c3;
            else col = (r + c) % 2 === 0 ? c1 : shade(c1, -18);
          }
          break;
      }

      if (col) {
        drawVStitch(ctx, c * stitch, r * stitch, stitch, stitch * 0.94, col, r * 19 + c * 7);
      }
    }
  }
}

export function drawGiftIcon(canvas: HTMLCanvasElement): void {
  const art = [
    '..gg...gg..',
    '...ggggg...',
    'rrrrgrrrrr.',
    'rrrrgrrrrr.',
    'gggggggggg.',
    '.rrrgrrrr..',
    '.rrrgrrrr..',
    '.rrrgrrrr..',
  ];
  renderKnitSprite(canvas, art, { r: '#b41d24', g: '#e9b43a' }, 4.5, 2);
}
