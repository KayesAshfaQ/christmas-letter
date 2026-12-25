import { THEMES, type KnitTheme } from '../data/themes';
import type { OrnamentItem, PersonItem, QuiltItem } from '../data/content';
import { drawTwistedYarnPath, drawVStitch, renderKnitSprite, shade } from './knit';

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
  M: [
    '##...##',
    '###.###',
    '#######',
    '##.#.##',
    '##...##',
    '##...##',
    '##...##',
  ],
  E: [
    '######',
    '##....',
    '##....',
    '#####.',
    '##....',
    '##....',
    '######',
  ],
  R: [
    '#####.',
    '##..##',
    '##..##',
    '#####.',
    '##.##.',
    '##..##',
    '##..##',
  ],
  Y: [
    '##...##',
    '##...##',
    '.##.##.',
    '..###..',
    '...##..',
    '...##..',
    '...##..',
  ],
  '2': [
    '.#####.',
    '##...##',
    '.....##',
    '..####.',
    '.##....',
    '##.....',
    '#######',
  ],
  '5': [
    '#######',
    '##.....',
    '######.',
    '.....##',
    '.....##',
    '##...##',
    '.#####.',
  ],
};

/**
 * Draws the Hero Header: arched knitted "MERRY", 3D twisted red yarn "Christmas",
 * decorative flourish, and flanking knitted pine trees & cross-stitch stars.
 */
export function drawHeroTitle(
  canvas: HTMLCanvasElement,
  progress = 1,
  theme: KnitTheme = THEMES.classic
): void {
  const W = 680;
  const H = 310;
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  if (canvas.width !== W * dpr || canvas.height !== H * dpr) {
    canvas.width = W * dpr;
    canvas.height = H * dpr;
    canvas.style.aspectRatio = `${W} / ${H}`;
  }

  const ctx = canvas.getContext('2d')!;
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.clearRect(0, 0, W, H);

  // 1. Arched pixel-knit "MERRY"
  const word = 'MERRY';
  const stitch = 6;
  const letterGap = 14;
  const totalCols = word
    .split('')
    .reduce((acc, ch) => acc + PIXEL_FONT[ch][0].length, 0);
  const totalW = totalCols * stitch + (word.length - 1) * letterGap;
  let curX = (W - totalW) * 0.5;
  const merryProg = Math.min(1, progress * 1.45);

  const merryCells: Array<{ x: number; y: number; rot: number; seed: number }> = [];
  for (let li = 0; li < word.length; li++) {
    const glyph = PIXEL_FONT[word[li]];
    const gw = glyph[0].length * stitch;
    const centerNorm = (curX + gw * 0.5 - W * 0.5) / (W * 0.35);
    const archY = 30 + centerNorm * centerNorm * 22;
    const rot = centerNorm * 0.14;

    for (let r = 0; r < glyph.length; r++) {
      for (let c = 0; c < glyph[r].length; c++) {
        if (glyph[r][c] === '#') {
          merryCells.push({
            x: curX + c * stitch,
            y: archY + r * stitch,
            rot,
            seed: li * 97 + r * 17 + c * 7,
          });
        }
      }
    }
    curX += gw + letterGap;
  }

  const mLimit = Math.ceil(merryCells.length * merryProg);
  for (let i = 0; i < mLimit; i++) {
    const cell = merryCells[i];
    ctx.save();
    ctx.translate(cell.x, cell.y);
    ctx.rotate(cell.rot);
    drawVStitch(ctx, 0, 0, stitch, stitch * 0.94, theme.heroMerry, cell.seed);
    ctx.restore();
  }

  // 2. Flanking knitted pine trees and cross-stitch sparkle stars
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
  const drawMiniPine = (ox: number, oy: number, p: number) => {
    const s = 4.4;
    let count = 0;
    const total = 48;
    const max = Math.ceil(total * p);
    for (let r = 0; r < miniPine.length; r++) {
      for (let c = 0; c < miniPine[r].length; c++) {
        if (miniPine[r][c] === '#') {
          count++;
          if (count <= max) {
            drawVStitch(ctx, ox + c * s, oy + r * s, s, s * 0.94, theme.heroPine, r * 23 + c * 11);
          }
        }
      }
    }
  };

  if (progress > 0.2) {
    const p = Math.min(1, (progress - 0.2) / 0.5);
    drawMiniPine(580, 92, p);
    drawMiniPine(64, 212, p);
  }

  // Little stitched cross sparkles
  const sparkles: Array<[number, number]> = [
    [136, 62],
    [186, 42],
    [492, 46],
    [536, 152],
    [522, 232],
    [94, 158],
  ];
  if (progress > 0.35) {
    sparkles.forEach(([sx, sy], idx) => {
      const s = 3.2;
      drawVStitch(ctx, sx, sy - s, s, s, theme.heroPine, idx + 1);
      drawVStitch(ctx, sx, sy + s, s, s, theme.heroPine, idx + 2);
      drawVStitch(ctx, sx - s, sy, s, s, theme.heroPine, idx + 3);
      drawVStitch(ctx, sx + s, sy, s, s, theme.heroPine, idx + 4);
    });
  }

  // 3. 3D Twisted Yarn Script: "Christmas" + loop flourish
  const yarnProg = Math.min(1, Math.max(0, (progress - 0.08) / 0.85));
  if (yarnProg <= 0) return;

  // Crafted smooth cursive script strokes for "Christmas"
  const strokes: Array<Array<[number, number]>> = [
    // Capital 'C'
    samplePolyline([
      [[155, 130], [168, 102], [134, 92], [108, 102]],
      [[108, 102], [68, 118], [58, 178], [86, 206]],
      [[86, 206], [112, 230], [162, 212], [186, 178]],
    ], 22),

    // 'h'
    samplePolyline([
      [[180, 184], [198, 154], [218, 114], [212, 98]],
      [[212, 98], [204, 88], [194, 108], [190, 154]],
      [[190, 154], [186, 186], [183, 214], [183, 214]],
      [[183, 214], [192, 182], [212, 166], [224, 172]],
      [[224, 172], [234, 178], [228, 206], [240, 212]],
      [[240, 212], [250, 216], [262, 196], [268, 178]],
    ], 16),

    // 'r'
    samplePolyline([
      [[264, 180], [272, 166], [282, 162], [286, 168]],
      [[286, 168], [288, 178], [276, 204], [290, 212]],
      [[290, 212], [302, 216], [312, 198], [318, 178]],
    ], 14),

    // 'i' stem
    samplePolyline([
      [[318, 178], [316, 194], [314, 208], [326, 212]],
      [[326, 212], [338, 216], [348, 198], [356, 178]],
    ], 14),

    // 's'
    samplePolyline([
      [[356, 178], [364, 164], [378, 164], [374, 178]],
      [[374, 178], [370, 192], [386, 198], [376, 212]],
      [[376, 212], [364, 222], [348, 214], [354, 202]],
    ], 16),

    // 't' stem + connector
    samplePolyline([
      [[404, 128], [400, 158], [396, 194], [406, 210]],
      [[406, 210], [416, 220], [430, 204], [438, 182]],
    ], 16),

    // 'm'
    samplePolyline([
      [[434, 182], [440, 166], [454, 166], [454, 184]],
      [[454, 184], [454, 202], [450, 212], [450, 212]],
      [[450, 212], [458, 184], [472, 166], [482, 174]],
      [[482, 174], [488, 182], [482, 204], [482, 212]],
      [[482, 212], [492, 184], [506, 166], [516, 176]],
      [[516, 176], [522, 184], [516, 208], [528, 212]],
      [[528, 212], [538, 214], [546, 198], [552, 184]],
    ], 14),

    // 'a' (open bowl with clean vertical stem join)
    samplePolyline([
      [[574, 174], [566, 158], [546, 162], [542, 186]],
      [[542, 186], [538, 208], [556, 218], [570, 202]],
      [[570, 202], [575, 192], [576, 178], [576, 196]],
      [[576, 196], [577, 210], [587, 215], [598, 202]],
    ], 16),

    // final 's'
    samplePolyline([
      [[598, 202], [608, 182], [614, 166], [622, 170]],
      [[622, 170], [628, 176], [616, 192], [628, 202]],
      [[628, 202], [634, 212], [618, 222], [606, 212]],
    ], 14),

    // 't' crossbar
    samplePolyline([
      [[382, 152], [404, 148], [428, 148], [450, 152]],
    ], 14),

    // 'i' dot (small red yarn knot)
    samplePolyline([
      [[322, 142], [328, 138], [332, 144], [326, 148]],
    ], 8),

    // Signature bottom looped ribbon flourish (smooth clean right tail)
    samplePolyline([
      [[270, 246], [202, 248], [166, 272], [198, 278]],
      [[198, 278], [238, 284], [324, 256], [412, 258]],
      [[412, 258], [458, 260], [492, 256], [516, 248]],
    ], 24),
  ];

  // Progressively draw strokes sequentially
  const totalStrokes = strokes.length;
  const scaled = yarnProg * totalStrokes;
  strokes.forEach((pts, idx) => {
    const localP = Math.max(0, Math.min(1, scaled - idx));
    if (localP > 0) {
      const thick = idx === strokes.length - 1 ? 8.5 : idx === strokes.length - 2 ? 9.5 : 12.5;
      drawTwistedYarnPath(ctx, pts, thick, theme.heroYarn, localP);
    }
  });
}

/**
 * Draws the knitted Rudolph reindeer with antlers & cozy scarf.
 */
export function drawReindeer(canvas: HTMLCanvasElement, progress = 1): void {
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
  renderKnitSprite(
    canvas,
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
    7,
    progress,
    6
  );
}

/**
 * Draws the wide knitted global snowy valley panorama:
 * Mosque, Korean hanok, pagoda, onion domes, stilt house, adobe mission,
 * Nordic stave church, thatched cottage, and winter pines.
 */
export function drawGlobalValleyVista(canvas: HTMLCanvasElement, progress = 1): void {
  const cols = 128;
  const rows = 28;
  const stitch = 5.2;
  const w = cols * stitch;
  const h = rows * stitch;
  const dpr = Math.min(window.devicePixelRatio || 1, 2);

  if (canvas.width !== Math.round(w * dpr) || canvas.height !== Math.round(h * dpr)) {
    canvas.width = Math.round(w * dpr);
    canvas.height = Math.round(h * dpr);
    canvas.style.aspectRatio = `${w} / ${h}`;
  }

  const ctx = canvas.getContext('2d')!;
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.clearRect(0, 0, w, h);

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

  // Rolling snowy hills at bottom
  for (let x = 0; x < cols; x++) {
    const hill = Math.round(22 + Math.sin(x * 0.09) * 1.5 + Math.cos(x * 0.04) * 1);
    for (let y = hill; y < rows; y++) {
      set(x, y, y === hill ? snow : y === hill + 1 ? '#dce8f2' : '#c6daea');
    }
  }

  // Helper: knitted pine tree
  const drawTree = (cx: number, baseY: number, height: number, col = green) => {
    for (let i = 0; i < height; i++) {
      const half = Math.floor((i * 0.65) + 0.5);
      for (let dx = -half; dx <= half; dx++) {
        const y = baseY - height + i;
        set(cx + dx, y, i % 3 === 0 && Math.abs(dx) === half ? snow : col);
      }
    }
    set(cx, baseY, earth);
  };

  // 1. Pine cluster left
  drawTree(4, 22, 8, blue);
  drawTree(9, 23, 6, green);

  // 2. Mosque dome + minaret (cols 14..26)
  rect(15, 16, 9, 7, blue);
  rect(17, 13, 5, 3, blue);
  rect(18, 12, 3, 1, snow);
  set(19, 10, gold);
  set(19, 11, gold);
  rect(18, 19, 3, 4, warm);
  // Minaret
  rect(25, 11, 2, 12, blue);
  set(25, 10, gold);
  set(26, 10, gold);

  drawTree(30, 22, 7, green);

  // 3. Korean Hanok with sweeping curved roof (cols 34..45)
  rect(36, 17, 8, 5, '#d6c1a7');
  rect(39, 19, 2, 3, warm);
  rect(34, 15, 12, 2, navy);
  set(33, 14, navy);
  set(46, 14, navy);
  rect(36, 14, 8, 1, snow);

  // 4. Multi-tiered Pagoda (cols 49..59)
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

  // 5. Onion domes cathedral (cols 66..77)
  rect(67, 16, 9, 7, '#fdf3e7');
  rect(68, 17, 7, 6, red);
  rect(70, 19, 3, 4, warm);
  // 3 onion domes
  rect(68, 13, 2, 3, blue); set(68, 12, gold);
  rect(70, 10, 3, 6, gold); set(71, 8, gold); set(71, 9, gold);
  rect(74, 13, 2, 3, green); set(74, 12, gold);

  // 6. Tropical stilt house (cols 80..89)
  set(81, 21, earth); set(81, 22, earth);
  set(87, 21, earth); set(87, 22, earth);
  rect(81, 16, 7, 5, earth);
  rect(83, 18, 3, 2, warm);
  rect(80, 15, 9, 1, '#c9974c');
  rect(82, 14, 5, 1, '#c9974c');

  // 7. Adobe mission (cols 92..101)
  rect(93, 15, 8, 8, '#d49a6a');
  rect(95, 12, 4, 3, '#d49a6a');
  rect(96, 13, 2, 1, navy);
  rect(96, 19, 2, 4, earth);
  rect(93, 14, 8, 1, snow);

  // 8. Nordic Stave Church (cols 104..113)
  rect(106, 16, 6, 7, navy);
  rect(105, 15, 8, 1, snow);
  rect(107, 12, 4, 3, navy);
  rect(108, 9, 2, 3, navy);
  set(108, 7, gold); set(109, 8, gold);
  rect(108, 19, 2, 3, warm);

  // 9. Thatched cottage & pines right (cols 116..126)
  rect(116, 17, 6, 6, '#fdf3e7');
  rect(118, 19, 2, 2, warm);
  rect(115, 15, 8, 2, earth);
  rect(116, 14, 6, 1, snow);
  drawTree(124, 22, 8, green);

  // Progressive stitch rendering left-to-right
  const maxCol = Math.ceil(cols * Math.min(1, progress));
  for (let c = 0; c < maxCol; c++) {
    for (let r = 0; r < rows; r++) {
      const col = grid[r][c];
      if (col) {
        drawVStitch(ctx, c * stitch, r * stitch, stitch, stitch * 0.94, col, r * 31 + c * 11);
      }
    }
  }
}

/**
 * Draws the Moment 1 knitted California sunset beach patch with two palm trees in Christmas lights.
 */
export function drawBeachPatch(canvas: HTMLCanvasElement, progress = 1): void {
  const cols = 38;
  const rows = 30;
  const stitch = 7;
  const w = cols * stitch;
  const h = rows * stitch;
  const dpr = Math.min(window.devicePixelRatio || 1, 2);

  if (canvas.width !== Math.round(w * dpr) || canvas.height !== Math.round(h * dpr)) {
    canvas.width = Math.round(w * dpr);
    canvas.height = Math.round(h * dpr);
    canvas.style.aspectRatio = `${w} / ${h}`;
  }
  const ctx = canvas.getContext('2d')!;
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.clearRect(0, 0, w, h);

  const grid: string[][] = Array.from({ length: rows }, (_, r) =>
    Array.from({ length: cols }, (_, c) => {
      // Sunset sky gradient bands
      if (r < 5) return '#d9534f';
      if (r < 10) return '#e87f4f';
      if (r < 15) return '#f2b857';
      if (r < 18) return '#f7db86';
      // Ocean with golden sunset reflection
      if (r < 24) {
        const distSun = Math.abs(c - 19);
        if (distSun < (25 - r) * 0.65 && (r + c) % 2 === 0) return '#f5c762';
        return r % 2 === 0 ? '#1e5078' : '#266391';
      }
      // Warm sandy beach
      return r === 24 && c % 3 === 0 ? '#fdf3e7' : '#e6c48c';
    })
  );

  // Glowing sunset sun on horizon
  for (let r = 11; r <= 17; r++) {
    for (let c = 15; c <= 23; c++) {
      if (Math.hypot(c - 19, r - 16) <= 4.1) grid[r][c] = '#fff3c4';
    }
  }

  // Draw 2 curved knitted palm trees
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
    // Fronds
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
    // Tiny twinkling Christmas lights on palms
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

  // Cream stitch frame edge
  for (let r = 0; r < rows; r++) {
    grid[r][0] = '#1e5078';
    grid[r][cols - 1] = '#1e5078';
  }
  for (let c = 0; c < cols; c++) {
    grid[0][c] = '#1e5078';
    grid[rows - 1][c] = '#1e5078';
  }

  const maxRows = Math.ceil(rows * Math.min(1, progress));
  for (let r = 0; r < maxRows; r++) {
    for (let c = 0; c < cols; c++) {
      drawVStitch(ctx, c * stitch, r * stitch, stitch, stitch * 0.94, grid[r][c], r * 29 + c * 11);
    }
  }
}

/**
 * Draws the Moment 2 knitted crimson heart patch on cream wool with Fair-Isle border.
 */
export function drawHeartPatch(canvas: HTMLCanvasElement, progress = 1): void {
  const cols = 34;
  const rows = 30;
  const stitch = 7.4;
  const w = cols * stitch;
  const h = rows * stitch;
  const dpr = Math.min(window.devicePixelRatio || 1, 2);

  if (canvas.width !== Math.round(w * dpr) || canvas.height !== Math.round(h * dpr)) {
    canvas.width = Math.round(w * dpr);
    canvas.height = Math.round(h * dpr);
    canvas.style.aspectRatio = `${w} / ${h}`;
  }
  const ctx = canvas.getContext('2d')!;
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.clearRect(0, 0, w, h);

  const grid: string[][] = Array.from({ length: rows }, () =>
    Array.from({ length: cols }, () => '#fdf3e7')
  );

  // Fair-Isle navy + gold border
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const border = r === 0 || r === rows - 1 || c === 0 || c === cols - 1;
      const inner = r === 2 || r === rows - 3 || c === 2 || c === cols - 3;
      if (border) grid[r][c] = '#1e5078';
      else if (inner && (r + c) % 2 === 0) grid[r][c] = '#b41d24';
    }
  }

  // Heart mathematical implicit curve + inner highlight & Fair-Isle center star
  for (let r = 5; r < rows - 4; r++) {
    for (let c = 5; c < cols - 5; c++) {
      const nx = (c - (cols - 1) / 2) / 9.2;
      const ny = -(r - (rows - 1) / 2 + 0.8) / 8.5;
      const val = Math.pow(nx * nx + ny * ny - 1, 3) - nx * nx * ny * ny * ny;
      if (val <= 0) {
        // Highlight on upper-left lobe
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

  // Four corner knitted snowflakes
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

  const maxRows = Math.ceil(rows * Math.min(1, progress));
  for (let r = 0; r < maxRows; r++) {
    for (let c = 0; c < cols; c++) {
      drawVStitch(ctx, c * stitch, r * stitch, stitch, stitch * 0.94, grid[r][c], r * 31 + c * 17);
    }
  }
}

/**
 * Draws one of the 12 authentic cultural textile quilt squares onto its canvas.
 */
export function drawQuiltSquare(
  canvas: HTMLCanvasElement,
  item: QuiltItem,
  progress = 1
): void {
  const N = 24;
  const stitch = 6;
  const size = N * stitch;
  const dpr = Math.min(window.devicePixelRatio || 1, 2);

  if (canvas.width !== size * dpr || canvas.height !== size * dpr) {
    canvas.width = size * dpr;
    canvas.height = size * dpr;
    canvas.style.aspectRatio = '1 / 1';
  }
  const ctx = canvas.getContext('2d')!;
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.clearRect(0, 0, size, size);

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
          // Concentric lotus petals + wavy running stitches
          if (r === 1 || r === N - 2 || c === 1 || c === N - 2) {
            if ((r + c) % 2 === 0) grid[r][c] = c2;
          } else if (dist < 3.2) {
            grid[r][c] = c1;
          } else if (dist < 6.8 && (Math.abs(dx - dy) < 1.3 || dx < 1.2 || dy < 1.2)) {
            grid[r][c] = c2;
          } else if (Math.abs(dist - 8.2) < 0.9) {
            grid[r][c] = c1;
          } else if ((r % 3 === 0) && ((c + Math.round(Math.sin(r) * 2)) % 2 === 0)) {
            grid[r][c] = c3;
          }
          break;
        }
        case 'sashiko': {
          // Classic Japanese Seigaiha overlapping wave arcs + asanoha crosses
          const wx = c % 8 - 4;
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
          // Folk botanical symmetry & colorful blooms
          if (dx < 1.2 && r > 3 && r < N - 4) grid[r][c] = c2;
          if (Math.abs(dx - (N - 4 - r) * 0.55) < 1.1 && r > 7 && r < 18) grid[r][c] = c2;
          if (Math.hypot(dx - 5.5, r - 8) < 2.6) grid[r][c] = c1;
          if (Math.hypot(dx - 0, r - 5) < 2.6) grid[r][c] = c3;
          if (Math.hypot(dx - 6.5, r - 16) < 2.3) grid[r][c] = c1;
          if (Math.hypot(dx - 5.5, r - 8) < 1.0) grid[r][c] = c3;
          break;
        }
        case 'adire': {
          // Yoruba indigo resist grid with radiating dots & spirals
          if (r % 8 === 0 || c % 8 === 0) grid[r][c] = c1;
          else if ((r % 8 === 4 && c % 8 === 4)) grid[r][c] = c3;
          else if (Math.abs((r % 8) - 4) + Math.abs((c % 8) - 4) === 2) grid[r][c] = c1;
          else if ((r + c) % 4 === 0) grid[r][c] = c2;
          break;
        }
        case 'vyshyvka': {
          // Ukrainian 8-point geometric rose & diamond border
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
          // Kashmir paisley teardrop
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
          // Andean woven horizontal bands & mountain diamonds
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
          // Iconic Norwegian 8-petal winter star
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
          if ((r === 1 || r === N - 2) && (c % 2 === 0)) grid[r][c] = c1;
          break;
        }
        case 'tatreez': {
          // Palestinian red cypress / geometric star cross-stitch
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
          // Javanese four-petal palm-fruit symmetry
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
          // Korean Mondrian-like silk patchwork with gold seams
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
          // Braided fisherman cable relief in cream/oat wool
          const wave = Math.sin(r * 0.65) * 2.2;
          const cable1 = Math.abs(c - (7 + wave));
          const cable2 = Math.abs(c - (7 - wave));
          const cable3 = Math.abs(c - (16 + wave));
          const cable4 = Math.abs(c - (16 - wave));
          if (cable1 < 1.35 || cable3 < 1.35) grid[r][c] = '#ffffff';
          else if (cable2 < 1.35 || cable4 < 1.35) grid[r][c] = c1;
          else if (c === 11 || c === 12) grid[r][c] = (r % 2 === 0) ? c2 : c1;
          else if (c === 2 || c === N - 3) grid[r][c] = c2;
          break;
        }
      }
    }
  }

  const maxR = Math.ceil(N * Math.min(1, progress));
  for (let r = 0; r < maxR; r++) {
    for (let c = 0; c < N; c++) {
      drawVStitch(ctx, c * stitch, r * stitch, stitch, stitch * 0.94, grid[r][c], r * 23 + c * 7);
    }
  }
}

/**
 * Draws one of the 12 knitted cultural figures holding hands on the golden thread.
 */
export function drawPersonSprite(
  canvas: HTMLCanvasElement,
  person: PersonItem,
  progress = 1
): void {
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

  // Customize headwear row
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

  renderKnitSprite(
    canvas,
    mod,
    {
      h: person.hair,
      s: person.skin,
      k: '#12304d',
      t: person.top,
      b: person.bottom,
      a: person.accent,
    },
    4.6,
    progress,
    1
  );
}

/**
 * Draws the knitted cream moon for the night aurora sky.
 */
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

/**
 * Draws Santa's sleigh + 3 flying knitted reindeer.
 */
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
    1,
    2
  );
}

/**
 * Draws the tall knitted World Christmas Tree (fir boughs, gold topper star, draped garlands).
 */
export function drawWorldTree(canvas: HTMLCanvasElement, progress = 1): void {
  const cols = 56;
  const rows = 70;
  const stitch = 6.5;
  const w = cols * stitch;
  const h = rows * stitch;
  const dpr = Math.min(window.devicePixelRatio || 1, 2);

  if (canvas.width !== Math.round(w * dpr) || canvas.height !== Math.round(h * dpr)) {
    canvas.width = Math.round(w * dpr);
    canvas.height = Math.round(h * dpr);
    canvas.style.aspectRatio = `${w} / ${h}`;
  }
  const ctx = canvas.getContext('2d')!;
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.clearRect(0, 0, w, h);

  const cx = (cols - 1) / 2;
  const grid: Array<Array<string | null>> = Array.from({ length: rows }, () =>
    Array.from({ length: cols }, () => null)
  );

  // Golden topper star (rows 1..8)
  for (let r = 1; r <= 8; r++) {
    for (let c = 22; c <= 33; c++) {
      const dx = Math.abs(c - cx);
      const dy = Math.abs(r - 4.5);
      if (dx + dy <= 3.8 || (dx <= 1 && dy <= 4) || (dy <= 1 && dx <= 4)) {
        grid[r][c] = dx + dy < 1.8 ? '#fff3c4' : '#e9b43a';
      }
    }
  }

  // Tiered scalloped pine boughs (rows 8..59)
  for (let r = 8; r <= 59; r++) {
    const t = (r - 8) / 51;
    const tierWave = Math.sin(((r - 8) % 10) * 0.34) * 2.5;
    const halfW = 2 + t * 22 + tierWave;
    for (let c = Math.floor(cx - halfW); c <= Math.ceil(cx + halfW); c++) {
      if (c < 1 || c >= cols - 1) continue;
      const edgeDist = halfW - Math.abs(c - cx);
      // Draped golden garland sine ribbons
      const garland1 = Math.abs(r - (18 + Math.sin((c - cx) * 0.22 + 0.5) * 2.5));
      const garland2 = Math.abs(r - (32 + Math.sin((c - cx) * 0.18 - 0.5) * 3));
      const garland3 = Math.abs(r - (47 + Math.sin((c - cx) * 0.15 + 0.4) * 3.5));

      if (garland1 < 0.85 || garland2 < 0.85 || garland3 < 0.85) {
        grid[r][c] = '#e9b43a';
      } else if (edgeDist < 1.3 && (r % 10 === 7 || r % 10 === 8)) {
        grid[r][c] = '#fdf3e7'; // snow-dusted bough tips
      } else {
        grid[r][c] = (r + c) % 4 === 0 ? '#2f7a4d' : (r * 3 + c) % 5 === 0 ? '#1d5234' : '#24663f';
      }
    }
  }

  // Trunk & snowy skirt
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

  const maxR = Math.ceil(rows * Math.min(1, progress));
  for (let r = 0; r < maxR; r++) {
    for (let c = 0; c < cols; c++) {
      const col = grid[r][c];
      if (col) {
        drawVStitch(ctx, c * stitch, r * stitch, stitch, stitch * 0.94, col, r * 37 + c * 13);
      }
    }
  }
}

/**
 * Draws a knitted miniature ornament sprite for each of the 18 World Tree ornaments.
 */
export function drawOrnamentSprite(
  canvas: HTMLCanvasElement,
  item: OrnamentItem
): void {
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

  // Gold hanging loop at top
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
            if (dx <= 4 && dy <= 4.5) col = (dx === 0 || dy === 0) ? c1 : c2;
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
          if ((r <= 3 && dx <= 1) || (r > 3 && r <= 8 && dx <= 3) || (r > 8 && dx <= Math.max(0, 11 - r))) {
            col = r === 6 && dx <= 1 ? c2 : c1;
          }
          break;
        case 'karavaki':
          if ((r >= 8 && r <= 10 && dx <= 5 - (r - 8)) || (r >= 2 && r <= 7 && (c === mid || (c > mid && c - mid <= 8 - r)))) {
            col = r >= 8 ? c2 : c1;
          }
          break;
        case 'kinara':
          if (r === 10 && dx <= 4) col = c3;
          else if (r >= 4 && r <= 9 && (c === 3 || c === 6 || c === 9)) col = c === 6 ? '#1b2130' : c === 3 ? c1 : c2;
          else if (r === 3 && (c === 3 || c === 6 || c === 9)) col = '#fff3c4';
          break;
        case 'diya':
          if (r >= 7 && r <= 10 && dx <= 5 - (r - 7)) col = c1;
          else if (r >= 3 && r <= 6 && dx <= (r <= 4 ? 0.5 : 1.5)) col = r <= 4 ? c3 : c2;
          break;
        default:
          // Circular festive embroidered medallion with motif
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

/**
 * Draws the cozy knitted winter cabin with lit windows & stone chimney.
 */
export function drawCabin(canvas: HTMLCanvasElement, progress = 1): void {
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
  renderKnitSprite(
    canvas,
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
    6.4,
    progress,
    4
  );
}

/**
 * Draws the knitted snowman with top hat, scarf, carrot nose, and perched red cardinal bird.
 */
export function drawSnowman(canvas: HTMLCanvasElement, progress = 1): void {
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
  renderKnitSprite(
    canvas,
    art,
    {
      k: '#12304d',
      r: '#b41d24',
      g: '#e9b43a',
      w: '#fdf3e7',
      o: '#e87a24',
      t: '#6e4526',
    },
    6.4,
    progress,
    4
  );
}

/**
 * Draws the knitted "25" emblem for the finale signature card.
 */
export function drawTwentyFive(canvas: HTMLCanvasElement, progress = 1): void {
  const d2 = PIXEL_FONT['2'];
  const d5 = PIXEL_FONT['5'];
  const rows = d2.length;
  const art: string[] = [];
  for (let r = 0; r < rows; r++) {
    art.push(d2[r] + '..' + d5[r]);
  }
  renderKnitSprite(
    canvas,
    art,
    {
      '#': '#fdf3e7',
    },
    6.5,
    progress,
    4
  );
}

/**
 * Draws a small knitted wrapped holiday gift icon next to "25 December".
 */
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
  renderKnitSprite(
    canvas,
    art,
    {
      r: '#b41d24',
      g: '#e9b43a',
    },
    4.5,
    1,
    2
  );
}
