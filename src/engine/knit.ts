/**
 * Procedural Fair-Isle Knitwear & Embroidery Synthesis Engine
 * Uses cached offscreen V-stitch tiles, bake-once feathered reveal layers,
 * blob-URL knit fabric synthesis, and incremental gold running-stitch drawing.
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
  /** Tracked blob URLs created via URL.createObjectURL so theme switches can revoke them cleanly. */
  blobUrls: string[];
}

function clamp(v: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, v));
}

export function hexToRgb(hex: string): [number, number, number] {
  const clean = hex.replace('#', '');
  const num = parseInt(
    clean.length === 3
      ? clean
          .split('')
          .map((c) => c + c)
          .join('')
      : clean,
    16
  );
  return [(num >> 16) & 255, (num >> 8) & 255, num & 255];
}

function parseRgb(color: string): [number, number, number] {
  const trimmed = color.trim();
  if (trimmed.startsWith('rgb')) {
    const match = trimmed.match(/rgba?\(\s*([\d.]+)\s*,\s*([\d.]+)\s*,\s*([\d.]+)/i);
    if (match) {
      return [
        clamp(Math.round(Number(match[1])), 0, 255),
        clamp(Math.round(Number(match[2])), 0, 255),
        clamp(Math.round(Number(match[3])), 0, 255),
      ];
    }
  }
  return hexToRgb(trimmed);
}

export function shade(color: string, delta: number): string {
  const [r, g, b] = parseRgb(color);
  return `rgb(${clamp(Math.round(r + delta), 0, 255)}, ${clamp(Math.round(g + delta), 0, 255)}, ${clamp(Math.round(b + delta), 0, 255)})`;
}

// ============================================================
// CACHED SINGLE V-STITCH TILE ENGINE
// ============================================================
const stitchTileCache = new Map<string, HTMLCanvasElement>();
const VARIANT_DELTAS = [-3, 0, 3];

function getStitchTile(color: string, w: number, h: number, variant: number): HTMLCanvasElement {
  const pw = Math.max(2, Math.round(w * 2));
  const ph = Math.max(2, Math.round(h * 2));
  const key = `${color}|${pw}|${ph}|${variant}`;
  const cached = stitchTileCache.get(key);
  if (cached) return cached;

  const tile = document.createElement('canvas');
  tile.width = pw;
  tile.height = ph;
  const tctx = tile.getContext('2d')!;

  const jitter = VARIANT_DELTAS[variant];
  const base = shade(color, jitter);
  const hi = shade(color, 20 + jitter);
  const lo = shade(color, -26 + jitter);

  const cx = pw * 0.5;
  const topY = ph * 0.1;
  const botY = ph * 0.94;
  const lw = Math.max(1.5, pw * 0.34);

  tctx.lineCap = 'round';

  // Subtle recessed shadow underneath the stitch
  tctx.strokeStyle = lo;
  tctx.lineWidth = lw;
  tctx.beginPath();
  tctx.moveTo(pw * 0.22, topY + ph * 0.08);
  tctx.lineTo(cx, botY + ph * 0.06);
  tctx.lineTo(pw * 0.78, topY + ph * 0.08);
  tctx.stroke();

  // Left yarn leg (brighter lit side)
  tctx.strokeStyle = hi;
  tctx.lineWidth = lw * 0.92;
  tctx.beginPath();
  tctx.moveTo(pw * 0.22, topY);
  tctx.lineTo(cx - pw * 0.03, botY);
  tctx.stroke();

  // Right yarn leg (core tone)
  tctx.strokeStyle = base;
  tctx.lineWidth = lw * 0.92;
  tctx.beginPath();
  tctx.moveTo(pw * 0.78, topY);
  tctx.lineTo(cx + pw * 0.03, botY);
  tctx.stroke();

  // Guard cache growth across repeated theme switches
  if (stitchTileCache.size > 1600) {
    stitchTileCache.clear();
  }
  stitchTileCache.set(key, tile);
  return tile;
}

/**
 * Draws a single wool V-stitch cell at (x, y) with size (w, h) by stamping a cached tile.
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
  const variant = Math.abs(Math.floor(seed)) % 3;
  const tile = getStitchTile(color, w, h, variant);
  ctx.drawImage(tile, x, y, w, h);
}

// ============================================================
// BAKE-ONCE FEATURED REVEAL CONTROLLER
// ============================================================
export type RevealDirection = 'ltr' | 'ttb';

export class BakedReveal {
  readonly canvas: HTMLCanvasElement;
  readonly logicalW: number;
  readonly logicalH: number;
  readonly direction: RevealDirection;
  private bakeFn: (ctx: CanvasRenderingContext2D, w: number, h: number) => void;
  private baked: HTMLCanvasElement | null = null;
  private bakedW = 0;
  private bakedH = 0;
  private lastProgress = -1;

  constructor(
    canvas: HTMLCanvasElement,
    logicalW: number,
    logicalH: number,
    direction: RevealDirection,
    bakeFn: (ctx: CanvasRenderingContext2D, w: number, h: number) => void
  ) {
    this.canvas = canvas;
    this.logicalW = logicalW;
    this.logicalH = logicalH;
    this.direction = direction;
    this.bakeFn = bakeFn;
    this.canvas.style.aspectRatio = `${logicalW} / ${logicalH}`;
  }

  ensureBaked(): HTMLCanvasElement {
    if (this.baked) return this.baked;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const bw = Math.max(1, Math.round(this.logicalW * dpr));
    const bh = Math.max(1, Math.round(this.logicalH * dpr));
    const off = document.createElement('canvas');
    off.width = bw;
    off.height = bh;
    const octx = off.getContext('2d')!;
    octx.setTransform(dpr, 0, 0, dpr, 0, 0);
    this.bakeFn(octx, this.logicalW, this.logicalH);
    this.baked = off;
    this.bakedW = bw;
    this.bakedH = bh;
    return off;
  }

  invalidate(): void {
    this.baked = null;
    this.bakedW = 0;
    this.bakedH = 0;
    this.lastProgress = -1;
    this.canvas.classList.remove('done');
  }

  get progress(): number {
    return this.lastProgress;
  }

  set(rawProgress: number): void {
    const p = clamp(rawProgress, 0, 1);
    const snapEdge = (p <= 0.002 && this.lastProgress !== 0) || (p >= 0.998 && this.lastProgress !== 1);
    if (!snapEdge && this.lastProgress >= 0 && Math.abs(p - this.lastProgress) < 0.002) {
      return;
    }
    this.lastProgress = p <= 0.002 ? 0 : p >= 0.998 ? 1 : p;
    this.canvas.classList.toggle('done', this.lastProgress >= 1);

    if (this.lastProgress === 0) {
      if (this.canvas.width > 0 && this.canvas.height > 0) {
        const ctx = this.canvas.getContext('2d');
        if (ctx) {
          ctx.setTransform(1, 0, 0, 1, 0, 0);
          ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);
        }
      }
      return;
    }

    const baked = this.ensureBaked();
    const bw = this.bakedW;
    const bh = this.bakedH;

    if (this.canvas.width !== bw || this.canvas.height !== bh) {
      this.canvas.width = bw;
      this.canvas.height = bh;
    }

    const ctx = this.canvas.getContext('2d')!;
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.globalCompositeOperation = 'source-over';
    ctx.clearRect(0, 0, bw, bh);

    // Fast path: fully stitched artwork is a single unmasked blit
    if (this.lastProgress >= 1) {
      ctx.drawImage(baked, 0, 0);
      return;
    }

    if (this.direction === 'ltr') {
      const soft = Math.max(8, bw * 0.14);
      const edge = p * (bw + soft);
      const drawW = Math.min(bw, Math.ceil(edge));
      if (drawW <= 0) return;
      ctx.drawImage(baked, 0, 0, drawW, bh, 0, 0, drawW, bh);
      if (edge < bw + soft) {
        const start = Math.max(0, edge - soft);
        const end = Math.min(bw, Math.max(start + 1, edge));
        ctx.globalCompositeOperation = 'destination-in';
        const grad = ctx.createLinearGradient(start, 0, end, 0);
        grad.addColorStop(0, 'rgba(0,0,0,1)');
        grad.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.fillStyle = grad;
        ctx.fillRect(0, 0, drawW, bh);
        ctx.globalCompositeOperation = 'source-over';
      }
    } else {
      const soft = Math.max(8, bh * 0.14);
      const edge = p * (bh + soft);
      const drawH = Math.min(bh, Math.ceil(edge));
      if (drawH <= 0) return;
      ctx.drawImage(baked, 0, 0, bw, drawH, 0, 0, bw, drawH);
      if (edge < bh + soft) {
        const start = Math.max(0, edge - soft);
        const end = Math.min(bh, Math.max(start + 1, edge));
        ctx.globalCompositeOperation = 'destination-in';
        const grad = ctx.createLinearGradient(0, start, 0, end);
        grad.addColorStop(0, 'rgba(0,0,0,1)');
        grad.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.fillStyle = grad;
        ctx.fillRect(0, 0, bw, drawH);
        ctx.globalCompositeOperation = 'source-over';
      }
    }
  }
}

// ============================================================
// BLOB-URL KNIT FABRIC & FAIR-ISLE BAND SYNTHESIS
// ============================================================
function canvasToUrl(c: HTMLCanvasElement, blobUrls: string[]): Promise<string> {
  if (typeof c.toBlob === 'function' && typeof URL.createObjectURL === 'function') {
    return new Promise((resolve) => {
      c.toBlob((blob) => {
        if (blob) {
          const url = URL.createObjectURL(blob);
          blobUrls.push(url);
          resolve(url);
        } else {
          resolve(c.toDataURL('image/png'));
        }
      }, 'image/png');
    });
  }
  return Promise.resolve(c.toDataURL('image/png'));
}

export function revokeKnitTextures(tex: KnitTextures | null): void {
  if (!tex || typeof URL.revokeObjectURL !== 'function') return;
  for (const url of tex.blobUrls) {
    URL.revokeObjectURL(url);
  }
  tex.blobUrls.length = 0;
}

function makeFabricTileCanvas(
  baseHex: string,
  cols = 6,
  rows = 6,
  cellW = 6,
  cellH = 5.5
): HTMLCanvasElement {
  const dpr = 2;
  const w = Math.round(cols * cellW);
  const h = Math.round(rows * cellH);
  const c = document.createElement('canvas');
  c.width = w * dpr;
  c.height = h * dpr;
  const ctx = c.getContext('2d')!;
  ctx.scale(dpr, dpr);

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
  return c;
}

function makeFairIsleBandCanvas(theme: KnitTheme): HTMLCanvasElement {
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

  const grid: string[][] = Array.from({ length: rows }, () =>
    Array.from({ length: cols }, () => bg)
  );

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

  const miniV = ['#...#', '.#.#.', '..#..'];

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
  return c;
}

function makeBulbSpriteCanvas(hex: string): HTMLCanvasElement {
  const c = document.createElement('canvas');
  c.width = 28;
  c.height = 36;
  const ctx = c.getContext('2d')!;
  const grad = ctx.createRadialGradient(14, 21, 2, 14, 21, 13);
  grad.addColorStop(0, hex);
  grad.addColorStop(0.55, hex + '88');
  grad.addColorStop(1, 'transparent');
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.arc(14, 21, 13, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = '#2a3c4d';
  ctx.fillRect(10.5, 4, 7, 5);
  ctx.fillStyle = hex;
  ctx.beginPath();
  ctx.ellipse(14, 19, 5.5, 8.5, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.75)';
  ctx.beginPath();
  ctx.ellipse(12, 16, 1.8, 3.2, -0.25, 0, Math.PI * 2);
  ctx.fill();
  return c;
}

export async function generateKnitTextures(
  theme: KnitTheme = THEMES.classic
): Promise<KnitTextures> {
  const blobUrls: string[] = [];
  const [pageUrl, creamUrl, blueUrl, redUrl, nightUrl, bandUrl, scrollTrackUrl, ...bulbUrls] =
    await Promise.all([
      canvasToUrl(makeFabricTileCanvas(theme.pageBg, 6, 6, 6, 5.5), blobUrls),
      canvasToUrl(makeFabricTileCanvas('#fdf3e7', 6, 6, 6, 5.5), blobUrls),
      canvasToUrl(makeFabricTileCanvas(theme.cardPrimary, 6, 6, 6, 5.5), blobUrls),
      canvasToUrl(makeFabricTileCanvas(theme.cardAccent, 6, 6, 6, 5.5), blobUrls),
      canvasToUrl(makeFabricTileCanvas(theme.nightBg, 6, 6, 6, 5.5), blobUrls),
      canvasToUrl(makeFairIsleBandCanvas(theme), blobUrls),
      canvasToUrl(makeFabricTileCanvas(theme.scrollTrack, 4, 4, 6, 5.5), blobUrls),
      ...['#f4c84a', '#e84545', '#4ec47d', '#6ec5f5', '#f59842'].map((hex) =>
        canvasToUrl(makeBulbSpriteCanvas(hex), blobUrls)
      ),
    ]);

  return {
    pageUrl,
    creamUrl,
    blueUrl,
    redUrl,
    nightUrl,
    bandUrl,
    scrollTrackUrl,
    bulbUrls,
    blobUrls,
  };
}

/**
 * Stamps a 2D ASCII pixel matrix onto a CanvasRenderingContext2D using cached V-stitch tiles.
 */
export function paintKnitSprite(
  ctx: CanvasRenderingContext2D,
  art: string[],
  palette: Record<string, string>,
  stitchSize = 5,
  pad = 2
): void {
  for (let r = 0; r < art.length; r++) {
    const row = art[r];
    for (let c = 0; c < row.length; c++) {
      const color = palette[row[c]];
      if (color) {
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
  }
}

/**
 * Renders a static 2D ASCII pixel matrix once onto a target canvas.
 */
export function renderKnitSprite(
  canvas: HTMLCanvasElement,
  art: string[],
  palette: Record<string, string>,
  stitchSize = 5,
  pad = 2
): void {
  const rows = art.length;
  const cols = Math.max(...art.map((r) => r.length));
  const w = cols * stitchSize + pad * 2;
  const h = rows * stitchSize + pad * 2;
  const dpr = Math.min(window.devicePixelRatio || 1, 2);

  canvas.width = Math.round(w * dpr);
  canvas.height = Math.round(h * dpr);
  canvas.style.aspectRatio = `${w} / ${h}`;

  const ctx = canvas.getContext('2d')!;
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.clearRect(0, 0, w, h);
  paintKnitSprite(ctx, art, palette, stitchSize, pad);
}

/**
 * Draws a thick 3D twisted yarn cord along a polyline of sampled points.
 */
export function drawTwistedYarnPath(
  ctx: CanvasRenderingContext2D,
  points: Array<[number, number]>,
  thickness = 11,
  baseHex = '#b41d24'
): void {
  if (points.length < 2) return;

  ctx.save();
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  // Soft drop shadow on knit fabric
  ctx.strokeStyle = 'rgba(72, 16, 20, 0.28)';
  ctx.lineWidth = thickness + 2;
  ctx.beginPath();
  ctx.moveTo(points[0][0] + 2, points[0][1] + 4);
  for (let i = 1; i < points.length; i++) ctx.lineTo(points[i][0] + 2, points[i][1] + 4);
  ctx.stroke();

  // Deep crimson core rope
  ctx.strokeStyle = shade(baseHex, -26);
  ctx.lineWidth = thickness;
  ctx.beginPath();
  ctx.moveTo(points[0][0], points[0][1]);
  for (let i = 1; i < points.length; i++) ctx.lineTo(points[i][0], points[i][1]);
  ctx.stroke();

  // Main yarn body
  ctx.strokeStyle = baseHex;
  ctx.lineWidth = thickness * 0.84;
  ctx.beginPath();
  ctx.moveTo(points[0][0] - 0.6, points[0][1] - 0.8);
  for (let i = 1; i < points.length; i++) ctx.lineTo(points[i][0] - 0.6, points[i][1] - 0.8);
  ctx.stroke();

  // Twisted diagonal ply ridges along the rope
  const grooveCol = shade(baseHex, -42);
  const catchCol = shade(baseHex, 38);
  let accDist = 0;
  const step = thickness * 0.44;
  for (let i = 1; i < points.length; i++) {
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

      ctx.strokeStyle = grooveCol;
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(x1 - nx, y1 - ny);
      ctx.lineTo(x1 + nx, y1 + ny);
      ctx.stroke();

      ctx.strokeStyle = catchCol;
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
 * Draws a single dashed gold running-stitch segment (4-pass tactile embroidery).
 * Used incrementally by ScrollStitchEngine so previously drawn stitches are never redrawn.
 */
export function drawSingleStitchSegment(
  ctx: CanvasRenderingContext2D,
  p0: [number, number],
  p1: [number, number],
  color = '#e3ab30',
  shadow = '#7d5310'
): void {
  ctx.lineCap = 'round';
  const passes: Array<[string, number, number]> = [
    ['rgba(18, 32, 58, 0.25)', 5.0, 1.8],
    [shadow, 3.8, 0.4],
    [color, 2.9, 0],
    ['#fff1b8', 1.0, -0.7],
  ];
  for (const [stroke, width, dy] of passes) {
    ctx.strokeStyle = stroke;
    ctx.lineWidth = width;
    ctx.beginPath();
    ctx.moveTo(p0[0], p0[1] + dy);
    ctx.lineTo(p1[0], p1[1] + dy);
    ctx.stroke();
  }
}
