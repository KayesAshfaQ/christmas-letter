/**
 * Procedural Fair-Isle Knitwear & Embroidery Synthesis Engine
 * Renders V-stitch wool loops, Fair-Isle repeating bands, 3D red twisted yarn,
 * dashed gold running-stitch borders, and pixel-knit sprite illustrations.
 */

import { THEMES, type KnitTheme } from '../data/themes';

export interface KnitTextures {
  pageUrl: string;
  creamUrl: string;
  blueUrl: string;
  redUrl: string;
  nightUrl: string;
  bandUrl: string;
  scrollTrackUrl: string;
  bulbUrls: string[];
}

function clamp(v: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, v));
}

export function hexToRgb(hex: string): [number, number, number] {
  const clean = hex.replace('#', '');
  const num = parseInt(clean.length === 3
    ? clean.split('').map((c) => c + c).join('')
    : clean, 16);
  return [(num >> 16) & 255, (num >> 8) & 255, num & 255];
}

export function shade(hex: string, delta: number): string {
  const [r, g, b] = hexToRgb(hex);
  return `rgb(${clamp(r + delta, 0, 255)}, ${clamp(g + delta, 0, 255)}, ${clamp(b + delta, 0, 255)})`;
}

/**
 * Draws a single realistic wool V-stitch cell at (x, y) with size (w, h).
 */
export function drawVStitch(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  color: string,
  seed = 0
): void {
  const jitter = ((Math.sin(seed * 12.9898) * 43758.5453) % 1) * 7 - 3.5;
  const base = shade(color, jitter);
  const hi = shade(color, 20 + jitter);
  const lo = shade(color, -26 + jitter);

  const cx = x + w * 0.5;
  const topY = y + h * 0.1;
  const botY = y + h * 0.94;
  const lw = Math.max(1.15, w * 0.34);

  // Subtle recessed shadow underneath the stitch
  ctx.strokeStyle = lo;
  ctx.lineWidth = lw;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(x + w * 0.22, topY + 0.6);
  ctx.lineTo(cx, botY + 0.6);
  ctx.lineTo(x + w * 0.78, topY + 0.6);
  ctx.stroke();

  // Left yarn leg (brighter lit side)
  ctx.strokeStyle = hi;
  ctx.lineWidth = lw * 0.92;
  ctx.beginPath();
  ctx.moveTo(x + w * 0.22, topY);
  ctx.lineTo(cx - w * 0.03, botY);
  ctx.stroke();

  // Right yarn leg (core tone)
  ctx.strokeStyle = base;
  ctx.lineWidth = lw * 0.92;
  ctx.beginPath();
  ctx.moveTo(x + w * 0.78, topY);
  ctx.lineTo(cx + w * 0.03, botY);
  ctx.stroke();
}

/**
 * Generates a tileable knit fabric pattern canvas and returns a data URL.
 */
function makeFabricTile(baseHex: string, cols = 6, rows = 6, cellW = 6, cellH = 5.5): string {
  const dpr = 2;
  const w = Math.round(cols * cellW);
  const h = Math.round(rows * cellH);
  const c = document.createElement('canvas');
  c.width = w * dpr;
  c.height = h * dpr;
  const ctx = c.getContext('2d')!;
  ctx.scale(dpr, dpr);

  // Warm recessed fabric backing
  ctx.fillStyle = shade(baseHex, -12);
  ctx.fillRect(0, 0, w, h);

  for (let r = 0; r < rows; r++) {
    for (let col = 0; col < cols; col++) {
      drawVStitch(
        ctx,
        col * cellW,
        r * cellH,
        cellW,
        cellH,
        baseHex,
        r * 31 + col * 17 + 1
      );
    }
  }
  return c.toDataURL('image/png');
}

/**
 * Generates the signature Fair-Isle repeating divider band:
 * Deep blue knit strip with cream snowflakes, pine trees, small hearts, and green palm trees.
 */
function makeFairIsleBand(theme: KnitTheme): string {
  // 19 rows tall x 128 cols wide at 3px/stitch -> 384 x 57 px
  const stitchW = 3;
  const stitchH = 3;
  const cols = 128;
  const rows = 19;
  const dpr = 2;

  const c = document.createElement('canvas');
  c.width = cols * stitchW * dpr;
  c.height = rows * stitchH * dpr;
  const ctx = c.getContext('2d')!;
  ctx.scale(dpr, dpr);

  const bg = theme.bandBg;
  const cream = theme.bandPattern;
  const green = theme.bandPalm;
  const trunk = theme.bandTrunk;
  const gold = theme.gold;

  // Grid storing color codes
  const grid: string[][] = Array.from({ length: rows }, () =>
    Array.from({ length: cols }, () => bg)
  );

  // Top & bottom dotted cream selvedge edging
  for (let x = 0; x < cols; x++) {
    if (x % 2 === 0) {
      grid[0][x] = cream;
      grid[rows - 1][x] = cream;
    }
  }

  const stamp = (ox: number, oy: number, art: string[], map: Record<string, string>) => {
    for (let r = 0; r < art.length; r++) {
      for (let x = 0; x < art[r].length; x++) {
        const ch = art[r][x];
        const col = map[ch];
        if (col && oy + r >= 0 && oy + r < rows) {
          const gx = (ox + x + cols) % cols;
          grid[oy + r][gx] = col;
        }
      }
    }
  };

  const snowflake = [
    '.....#.....',
    '..#..#..#..',
    '...#.#.#...',
    '.#..###..#.',
    '..#######..',
    '###.###.###',
    '..#######..',
    '.#..###..#.',
    '...#.#.#...',
    '..#..#..#..',
    '.....#.....',
  ];

  const pine = [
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
    '...###...',
  ];

  const palm = [
    '..gg..gg..',
    '.gggggggg.',
    'gg.gggg.gg',
    'g...tt...g',
    '....tt....',
    '...tt.....',
    '...tt.....',
    '...tt.....',
    '....tt....',
    '....tt....',
    '...tttt...',
  ];

  const miniV = [
    '#...#',
    '.#.#.',
    '..#..',
  ];

  // Repeat pattern across 128 cols: snowflake, miniV, pine, miniV, snowflake, miniV, palm, miniV (64-col cycle x 2)
  for (let cycle = 0; cycle < 2; cycle++) {
    const base = cycle * 64;
    stamp(base + 3, 4, snowflake, { '#': cream });
    stamp(base + 16, 8, miniV, { '#': cream });
    stamp(base + 23, 4, pine, { '#': cream });
    stamp(base + 34, 8, miniV, { '#': gold });
    stamp(base + 40, 4, snowflake, { '#': cream });
    stamp(base + 52, 8, miniV, { '#': cream });
    stamp(base + 56, 4, palm, { g: green, t: trunk });
  }

  ctx.fillStyle = shade(bg, -15);
  ctx.fillRect(0, 0, cols * stitchW, rows * stitchH);

  for (let r = 0; r < rows; r++) {
    for (let x = 0; x < cols; x++) {
      drawVStitch(ctx, x * stitchW, r * stitchH, stitchW, stitchH, grid[r][x], r * 19 + x * 7);
    }
  }

  return c.toDataURL('image/png');
}

function makeBulbSprite(hex: string): string {
  const c = document.createElement('canvas');
  c.width = 28;
  c.height = 36;
  const ctx = c.getContext('2d')!;
  // Glow halo
  const grad = ctx.createRadialGradient(14, 21, 2, 14, 21, 13);
  grad.addColorStop(0, hex);
  grad.addColorStop(0.55, hex + '88');
  grad.addColorStop(1, 'transparent');
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.arc(14, 21, 13, 0, Math.PI * 2);
  ctx.fill();

  // Socket cap
  ctx.fillStyle = '#2a3c4d';
  ctx.fillRect(10.5, 4, 7, 5);
  // Bulb body
  ctx.fillStyle = hex;
  ctx.beginPath();
  ctx.ellipse(14, 19, 5.5, 8.5, 0, 0, Math.PI * 2);
  ctx.fill();
  // Specular highlight
  ctx.fillStyle = 'rgba(255,255,255,0.75)';
  ctx.beginPath();
  ctx.ellipse(12, 16, 1.8, 3.2, -0.25, 0, Math.PI * 2);
  ctx.fill();

  return c.toDataURL('image/png');
}

export function generateKnitTextures(theme: KnitTheme = THEMES.classic): KnitTextures {
  return {
    pageUrl: makeFabricTile(theme.pageBg, 6, 6, 6, 5.5),
    creamUrl: makeFabricTile('#fdf3e7', 6, 6, 6, 5.5),
    blueUrl: makeFabricTile(theme.cardPrimary, 6, 6, 6, 5.5),
    redUrl: makeFabricTile(theme.cardAccent, 6, 6, 6, 5.5),
    nightUrl: makeFabricTile(theme.nightBg, 6, 6, 6, 5.5),
    bandUrl: makeFairIsleBand(theme),
    scrollTrackUrl: makeFabricTile(theme.scrollTrack, 4, 4, 6, 5.5),
    bulbUrls: [
      makeBulbSprite('#f4c84a'),
      makeBulbSprite('#e84545'),
      makeBulbSprite('#4ec47d'),
      makeBulbSprite('#6ec5f5'),
      makeBulbSprite('#f59842'),
    ],
  };
}

/**
 * Renders a 2D ASCII pixel matrix onto a canvas using authentic V-stitches.
 * `progress` (0..1) controls how many non-empty stitches are currently stitched in.
 */
export function renderKnitSprite(
  canvas: HTMLCanvasElement,
  art: string[],
  palette: Record<string, string>,
  stitchSize = 5,
  progress = 1,
  pad = 2
): void {
  const rows = art.length;
  const cols = Math.max(...art.map((r) => r.length));
  const w = cols * stitchSize + pad * 2;
  const h = rows * stitchSize + pad * 2;
  const dpr = Math.min(window.devicePixelRatio || 1, 2);

  if (canvas.width !== Math.round(w * dpr) || canvas.height !== Math.round(h * dpr)) {
    canvas.width = Math.round(w * dpr);
    canvas.height = Math.round(h * dpr);
    canvas.style.aspectRatio = `${w} / ${h}`;
  }

  const ctx = canvas.getContext('2d')!;
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.clearRect(0, 0, w, h);

  // Collect drawable cells
  const cells: Array<{ r: number; c: number; color: string }> = [];
  for (let r = 0; r < rows; r++) {
    const row = art[r];
    for (let c = 0; c < row.length; c++) {
      const color = palette[row[c]];
      if (color) cells.push({ r, c, color });
    }
  }

  const limit = Math.ceil(cells.length * clamp(progress, 0, 1));
  for (let i = 0; i < limit; i++) {
    const { r, c, color } = cells[i];
    drawVStitch(
      ctx,
      pad + c * stitchSize,
      pad + r * stitchSize,
      stitchSize,
      stitchSize * 0.94,
      color,
      r * 37 + c * 13
    );
  }
}

/**
 * Draws a thick 3D twisted red yarn cord along a polyline of sampled points.
 */
export function drawTwistedYarnPath(
  ctx: CanvasRenderingContext2D,
  points: Array<[number, number]>,
  thickness = 11,
  baseHex = '#b41d24',
  progress = 1
): void {
  if (points.length < 2) return;
  const count = Math.max(2, Math.floor(points.length * clamp(progress, 0, 1)));

  // Soft shadow on cream knit fabric
  ctx.save();
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.strokeStyle = 'rgba(72, 16, 20, 0.28)';
  ctx.lineWidth = thickness + 2;
  ctx.beginPath();
  ctx.moveTo(points[0][0] + 2, points[0][1] + 4);
  for (let i = 1; i < count; i++) ctx.lineTo(points[i][0] + 2, points[i][1] + 4);
  ctx.stroke();

  // Deep crimson core rope
  ctx.strokeStyle = shade(baseHex, -26);
  ctx.lineWidth = thickness;
  ctx.beginPath();
  ctx.moveTo(points[0][0], points[0][1]);
  for (let i = 1; i < count; i++) ctx.lineTo(points[i][0], points[i][1]);
  ctx.stroke();

  // Main red yarn body
  ctx.strokeStyle = baseHex;
  ctx.lineWidth = thickness * 0.84;
  ctx.beginPath();
  ctx.moveTo(points[0][0] - 0.6, points[0][1] - 0.8);
  for (let i = 1; i < count; i++) ctx.lineTo(points[i][0] - 0.6, points[i][1] - 0.8);
  ctx.stroke();

  // Twisted diagonal ply ridges along the rope
  let accDist = 0;
  const step = thickness * 0.44;
  for (let i = 1; i < count; i++) {
    const [x0, y0] = points[i - 1];
    const [x1, y1] = points[i];
    const dx = x1 - x0;
    const dy = y1 - y0;
    const dist = Math.hypot(dx, dy);
    if (dist < 0.01) continue;
    accDist += dist;
    if (accDist >= step) {
      accDist = 0;
      const angle = Math.atan2(dy, dx);
      const nx = Math.cos(angle + Math.PI * 0.55) * (thickness * 0.42);
      const ny = Math.sin(angle + Math.PI * 0.55) * (thickness * 0.42);

      // Dark ply groove
      ctx.strokeStyle = shade(baseHex, -42);
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(x1 - nx, y1 - ny);
      ctx.lineTo(x1 + nx, y1 + ny);
      ctx.stroke();

      // Bright wool ply catchlight
      ctx.strokeStyle = shade(baseHex, 38);
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.moveTo(x1 - nx * 0.65 - 0.8, y1 - ny * 0.65 - 0.8);
      ctx.lineTo(x1 + nx * 0.45 - 0.8, y1 + ny * 0.45 - 0.8);
      ctx.stroke();
    }
  }
  ctx.restore();
}

/**
 * Draws an animated gold running-stitch path on a `.sewn` overlay canvas
 * and returns the current stitch tip { x, y, angle } for positioning the SVG sewing needle.
 */
export function drawRunningStitchPath(
  canvas: HTMLCanvasElement,
  pathPoints: Array<[number, number]>,
  progress: number,
  color = '#e9b43a',
  shadow = '#7d5310'
): { x: number; y: number; angle: number } | null {
  const rect = canvas.getBoundingClientRect();
  const w = Math.max(1, Math.round(rect.width));
  const h = Math.max(1, Math.round(rect.height));
  const dpr = Math.min(window.devicePixelRatio || 1, 2);

  if (canvas.width !== Math.round(w * dpr) || canvas.height !== Math.round(h * dpr)) {
    canvas.width = Math.round(w * dpr);
    canvas.height = Math.round(h * dpr);
  }

  const ctx = canvas.getContext('2d')!;
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.clearRect(0, 0, w, h);

  if (pathPoints.length < 2 || progress <= 0.002) return null;

  // Compute cumulative arc length
  const cum: number[] = [0];
  for (let i = 1; i < pathPoints.length; i++) {
    const d = Math.hypot(
      pathPoints[i][0] - pathPoints[i - 1][0],
      pathPoints[i][1] - pathPoints[i - 1][1]
    );
    cum.push(cum[i - 1] + d);
  }
  const totalLen = cum[cum.length - 1];
  const targetLen = totalLen * clamp(progress, 0, 1);

  const sampleAt = (s: number): [number, number, number] => {
    const clamped = clamp(s, 0, totalLen);
    let idx = 1;
    while (idx < cum.length - 1 && cum[idx] < clamped) idx++;
    const segLen = Math.max(0.001, cum[idx] - cum[idx - 1]);
    const t = (clamped - cum[idx - 1]) / segLen;
    const x = pathPoints[idx - 1][0] + (pathPoints[idx][0] - pathPoints[idx - 1][0]) * t;
    const y = pathPoints[idx - 1][1] + (pathPoints[idx][1] - pathPoints[idx - 1][1]) * t;
    const angle = Math.atan2(
      pathPoints[idx][1] - pathPoints[idx - 1][1],
      pathPoints[idx][0] - pathPoints[idx - 1][0]
    );
    return [x, y, angle];
  };

  // Draw dashed hand stitches (9px stitch, 6px gap)
  const dash = 9;
  const gap = 6;
  const stride = dash + gap;

  ctx.lineCap = 'round';
  for (let s = 0; s < targetLen; s += stride) {
    const end = Math.min(s + dash, targetLen);
    if (end - s < 1.5) break;
    const [x0, y0] = sampleAt(s);
    const [x1, y1] = sampleAt(end);

    // Pinhole / shadow
    ctx.strokeStyle = shadow;
    ctx.lineWidth = 3.2;
    ctx.beginPath();
    ctx.moveTo(x0, y0 + 1);
    ctx.lineTo(x1, y1 + 1);
    ctx.stroke();

    // Gold thread stitch
    ctx.strokeStyle = color;
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.moveTo(x0, y0);
    ctx.lineTo(x1, y1);
    ctx.stroke();

    // Specular sheen
    ctx.strokeStyle = 'rgba(255,248,220,0.55)';
    ctx.lineWidth = 0.9;
    ctx.beginPath();
    ctx.moveTo(x0, y0 - 0.5);
    ctx.lineTo(x1, y1 - 0.5);
    ctx.stroke();
  }

  const [tx, ty, angle] = sampleAt(targetLen);
  return { x: tx, y: ty, angle };
}
