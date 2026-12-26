import { drawSingleStitchSegment } from './knit';

// ============================================================
// SINGLE-CANVAS SPRITE-CACHED SNOW & GOLD DUST ENGINE
// ============================================================
interface Flake {
  x: number; // normalized 0..1
  y: number; // normalized -0.06..1.05
  vx: number;
  vy: number;
  phase: number;
  kind: 0 | 1 | 2; // dot | cross | star
  alpha: number;
}

interface DustMote {
  x: number; // normalized 0..1
  y: number; // normalized 0..1
  vx: number;
  vy: number;
  phase: number;
  scale: number;
}

export interface SnowController {
  boost: () => number;
  reset: () => number;
  destroy: () => void;
}

function makeFlakeSprite(kind: 0 | 1 | 2, color: string): HTMLCanvasElement {
  const s = kind === 2 ? 3 : kind === 1 ? 3 : 3;
  const grid = kind === 2 ? 7 : kind === 1 ? 3 : 2;
  const size = grid * s + 2;
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = color;

  if (kind === 0) {
    ctx.fillRect(1, 1, s * 1.4, s * 1.4);
  } else if (kind === 1) {
    ctx.fillRect(1, 1 + s, s * 3, s);
    ctx.fillRect(1 + s, 1, s, s * 3);
  } else {
    const cx = 3;
    const cy = 3;
    const ox = 1;
    const oy = 1;
    for (let i = -3; i <= 3; i++) {
      ctx.fillRect(ox + (cx + i) * s, oy + cy * s, s, s);
      ctx.fillRect(ox + cx * s, oy + (cy + i) * s, s, s);
    }
    for (let i = -2; i <= 2; i++) {
      if (i === 0) continue;
      ctx.fillRect(ox + (cx + i) * s, oy + (cy + i) * s, s, s);
      ctx.fillRect(ox + (cx + i) * s, oy + (cy - i) * s, s, s);
    }
  }
  return c;
}

function makeDustSprite(): HTMLCanvasElement {
  const size = 16;
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d')!;
  const grad = ctx.createRadialGradient(8, 8, 1, 8, 8, 8);
  grad.addColorStop(0, 'rgba(255, 224, 130, 0.95)');
  grad.addColorStop(0.45, 'rgba(233, 180, 58, 0.45)');
  grad.addColorStop(1, 'rgba(233, 180, 58, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);
  return c;
}

/**
 * Single-canvas sprite-cached snow & warm gold dust engine.
 * - Pre-renders snowflake shapes once into offscreen canvases (drawImage blits).
 * - Uses dt-based motion, caps DPR at 1.5, caches .night bounds on resize/scroll.
 * - Pauses automatically when the tab is hidden.
 */
export function startSnowEngine(
  snowCanvas: HTMLCanvasElement,
  reducedMotion: boolean,
  isDarkPage: () => boolean = () => false
): SnowController {
  if (reducedMotion) {
    return { boost: () => 0, reset: () => 0, destroy: () => {} };
  }

  let W = window.innerWidth;
  let H = window.innerHeight;
  let dpr = Math.min(window.devicePixelRatio || 1, 1.5);
  let pw = Math.round(W * dpr);
  let ph = Math.round(H * dpr);

  const ctx = snowCanvas.getContext('2d')!;
  const nightEl = document.querySelector<HTMLElement>('.night');

  // Pre-rendered sprite banks (light-theme blue & dark-theme cream)
  const blueSprites = [
    makeFlakeSprite(0, 'rgba(30, 80, 120, 0.62)'),
    makeFlakeSprite(1, 'rgba(30, 80, 120, 0.68)'),
    makeFlakeSprite(2, 'rgba(30, 80, 120, 0.65)'),
  ];
  const creamSprites = [
    makeFlakeSprite(0, 'rgba(253, 246, 235, 0.85)'),
    makeFlakeSprite(1, 'rgba(253, 246, 235, 0.9)'),
    makeFlakeSprite(2, 'rgba(253, 246, 235, 0.85)'),
  ];
  const dustSprite = makeDustSprite();

  const BASE_FLAKE_COUNT = window.innerWidth < 700 ? 22 : 34;

  const resize = () => {
    W = document.documentElement.clientWidth || window.innerWidth;
    H = window.innerHeight;
    dpr = Math.min(window.devicePixelRatio || 1, 1.5);
    pw = Math.round(W * dpr);
    ph = Math.round(H * dpr);
    snowCanvas.width = pw;
    snowCanvas.height = ph;
  };
  resize();
  window.addEventListener('resize', resize, { passive: true });

  // Track .night vertical range without forcing layout every animation frame
  let nightTopDoc = Infinity;
  let nightBottomDoc = -Infinity;
  const measureNight = () => {
    if (!nightEl) return;
    const r = nightEl.getBoundingClientRect();
    nightTopDoc = r.top + window.scrollY;
    nightBottomDoc = r.bottom + window.scrollY;
  };
  measureNight();
  window.addEventListener('resize', measureNight, { passive: true });
  document.fonts?.ready.then(measureNight);

  const makeFlake = (randomY = true): Flake => {
    const roll = Math.random();
    const kind: 0 | 1 | 2 = roll < 0.28 ? 2 : roll < 0.68 ? 1 : 0;
    return {
      x: Math.random(),
      y: randomY ? Math.random() : -0.05 - Math.random() * 0.12,
      vx: (Math.random() - 0.5) * 0.018,
      vy: 0.042 + Math.random() * 0.068,
      phase: Math.random() * Math.PI * 2,
      kind,
      alpha: 0.52 + Math.random() * 0.48,
    };
  };

  const flakes: Flake[] = Array.from({ length: BASE_FLAKE_COUNT }, () => makeFlake(true));
  const motes: DustMote[] = Array.from({ length: 18 }, () => ({
    x: Math.random(),
    y: Math.random(),
    vx: (Math.random() - 0.5) * 0.008,
    vy: -0.012 - Math.random() * 0.018,
    phase: Math.random() * Math.PI * 2,
    scale: 0.65 + Math.random() * 0.65,
  }));

  let raf = 0;
  let last = performance.now();
  let tick = 0;
  let paused = document.hidden;

  const loop = (now: number) => {
    if (paused) {
      raf = 0;
      return;
    }
    const dt = Math.min(0.05, Math.max(0.001, (now - last) / 1000));
    last = now;
    tick += dt;

    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, pw, ph);

    const darkTheme = isDarkPage();
    const sy = window.scrollY;
    const nightTopScreen = (nightTopDoc - sy) * dpr;
    const nightBotScreen = (nightBottomDoc - sy) * dpr;

    // 1. Dust motes (soft radial gold sprites)
    for (let i = 0; i < motes.length; i++) {
      const m = motes[i];
      m.x += m.vx * dt + Math.sin(tick * 0.65 + m.phase) * 0.002 * dt;
      m.y += m.vy * dt;
      if (m.y < -0.02) {
        m.y = 1.02;
        m.x = Math.random();
      }
      ctx.globalAlpha = 0.25 + 0.28 * Math.sin(tick * 1.9 + m.phase);
      const size = 12 * m.scale * dpr;
      ctx.drawImage(dustSprite, m.x * pw - size * 0.5, m.y * ph - size * 0.5, size, size);
    }

    // 2. Cross-stitch snowflakes (single drawImage blit per flake)
    for (let i = 0; i < flakes.length; i++) {
      const f = flakes[i];
      f.y += f.vy * dt;
      f.x += f.vx * dt + Math.sin(tick * 1.15 + f.phase) * 0.012 * dt;
      if (f.y > 1.05) {
        f.y = -0.05;
        f.x = Math.random();
      }
      if (f.x < -0.04) f.x = 1.03;
      if (f.x > 1.04) f.x = -0.03;

      const py = f.y * ph;
      const onDark = darkTheme || (py >= nightTopScreen && py <= nightBotScreen);
      const sprite = onDark ? creamSprites[f.kind] : blueSprites[f.kind];
      ctx.globalAlpha = f.alpha;
      const drawX = Math.round(f.x * pw);
      const drawY = Math.round(py);
      ctx.drawImage(
        sprite,
        drawX,
        drawY,
        sprite.width * (dpr * 0.72),
        sprite.height * (dpr * 0.72)
      );
    }
    ctx.globalAlpha = 1;

    raf = requestAnimationFrame(loop);
  };

  const onVis = () => {
    paused = document.hidden;
    if (paused && raf) {
      cancelAnimationFrame(raf);
      raf = 0;
    } else if (!paused && !raf) {
      last = performance.now();
      raf = requestAnimationFrame(loop);
    }
  };
  document.addEventListener('visibilitychange', onVis);

  if (!paused) {
    last = performance.now();
    raf = requestAnimationFrame(loop);
  }

  return {
    boost: () => {
      const add = Math.min(48, Math.max(0, 180 - flakes.length));
      for (let i = 0; i < add; i++) {
        const f = makeFlake(false);
        f.y = -Math.random() * 0.45;
        f.vy *= 1.3;
        flakes.push(f);
      }
      return flakes.length;
    },
    reset: () => {
      flakes.length = Math.min(flakes.length, BASE_FLAKE_COUNT);
      return flakes.length;
    },
    destroy: () => {
      if (raf) cancelAnimationFrame(raf);
      window.removeEventListener('resize', resize);
      window.removeEventListener('resize', measureNight);
      document.removeEventListener('visibilitychange', onVis);
    },
  };
}

// ============================================================
// PLUNGING SVG SEWING NEEDLE & LIVE GOLD TAIL
// ============================================================
export interface SewingNeedle {
  root: HTMLDivElement;
  body: SVGSVGElement;
  shadow: HTMLElement;
  tailPaths: [SVGPathElement, SVGPathElement];
}

export function createSewingNeedle(container: HTMLElement): SewingNeedle {
  const ns = 'http://www.w3.org/2000/svg';
  const root = document.createElement('div');
  root.className = 'needle';
  root.setAttribute('aria-hidden', 'true');

  const tail = document.createElementNS(ns, 'svg');
  tail.setAttribute('class', 'tail');
  const tailShadow = document.createElementNS(ns, 'path');
  const tailGold = document.createElementNS(ns, 'path');
  tail.append(tailShadow, tailGold);

  const shadow = document.createElement('b');
  shadow.className = 'needle-shadow';

  const body = document.createElementNS(ns, 'svg');
  body.setAttribute('class', 'needle-body');
  body.setAttribute('viewBox', '0 0 120 16');
  const shaft = document.createElementNS(ns, 'path');
  // Tapered needle pointing RIGHT to sharp tip (119, 8) with carved eye near left end
  shaft.setAttribute(
    'd',
    'M3 8Q4 3.6 12 4L70 5.4L119 8L70 10.6L12 12Q4 12.4 3 8ZM8 8Q9 9.7 13 9.6L22 9.2Q24 8 22 6.8L13 6.4Q9 6.3 8 8Z'
  );
  shaft.setAttribute('fill', 'url(#steel)');
  shaft.setAttribute('stroke', '#4d596b');
  shaft.setAttribute('stroke-width', '0.7');
  shaft.setAttribute('fill-rule', 'evenodd');
  body.appendChild(shaft);

  root.append(tail, shadow, body);
  container.appendChild(root);

  return { root, body, shadow, tailPaths: [tailShadow, tailGold] };
}

// ============================================================
// PATH GEOMETRY & RESAMPLING
// ============================================================
const SAMPLE_STEP = 3; // px between evenly resampled polyline points
const STITCH_PITCH = 15; // 9px stitch + 6px gap
const STITCH_RATIO = 0.6;

function resamplePolyline(raw: Array<[number, number]>, step = SAMPLE_STEP): Array<[number, number]> {
  if (raw.length < 2) return raw.slice();
  const cum: number[] = [0];
  for (let i = 1; i < raw.length; i++) {
    cum.push(cum[i - 1] + Math.hypot(raw[i][0] - raw[i - 1][0], raw[i][1] - raw[i - 1][1]));
  }
  const total = cum[cum.length - 1];
  const count = Math.max(2, Math.floor(total / step));
  const out: Array<[number, number]> = [];
  let seg = 1;
  for (let i = 0; i <= count; i++) {
    const s = (i / count) * total;
    while (seg < cum.length - 1 && cum[seg] < s) seg++;
    const segLen = Math.max(0.0001, cum[seg] - cum[seg - 1]);
    const t = (s - cum[seg - 1]) / segLen;
    out.push([
      raw[seg - 1][0] + (raw[seg][0] - raw[seg - 1][0]) * t,
      raw[seg - 1][1] + (raw[seg][1] - raw[seg - 1][1]) * t,
    ]);
  }
  return out;
}

export function buildRectPath(w: number, h: number, inset = 5, radius = 16): Array<[number, number]> {
  const x0 = inset;
  const y0 = inset;
  const x1 = w - inset;
  const y1 = h - inset;
  const r = Math.min(radius, (x1 - x0) / 4, (y1 - y0) / 4);
  const pts: Array<[number, number]> = [];
  const arc = (cx: number, cy: number, a0: number, a1: number, steps = 8) => {
    for (let i = 0; i <= steps; i++) {
      const a = a0 + (a1 - a0) * (i / steps);
      pts.push([cx + Math.cos(a) * r, cy + Math.sin(a) * r]);
    }
  };
  pts.push([x0 + r, y0], [x1 - r, y0]);
  arc(x1 - r, y0 + r, -Math.PI / 2, 0);
  pts.push([x1, y1 - r]);
  arc(x1 - r, y1 - r, 0, Math.PI / 2);
  pts.push([x0 + r, y1]);
  arc(x0 + r, y1 - r, Math.PI / 2, Math.PI);
  pts.push([x0, y0 + r]);
  arc(x0 + r, y0 + r, Math.PI, Math.PI * 1.5);
  return pts;
}

/**
 * Dynamically builds a serpentine golden thread path linking EVERY rendered row
 * of cultural figures at exact hand height (2 rows on desktop, 3 rows on mobile).
 */
export function buildPeopleThreadPath(
  canvas: HTMLCanvasElement,
  w: number,
  h: number
): Array<[number, number]> {
  const sewnRect = canvas.getBoundingClientRect();
  const items = Array.from(
    canvas.parentElement?.querySelectorAll<HTMLElement>('.person-item') ?? []
  );

  const rowYs: number[] = [];
  for (const item of items) {
    const sprite = item.querySelector('canvas');
    const r = (sprite ?? item).getBoundingClientRect();
    const handY = r.top - sewnRect.top + r.height * 0.44;
    const existing = rowYs.findIndex((ry) => Math.abs(ry - handY) < 32);
    if (existing === -1) {
      rowYs.push(handY);
    } else {
      rowYs[existing] = (rowYs[existing] + handY) * 0.5;
    }
  }
  rowYs.sort((a, b) => a - b);

  const rows = rowYs.length > 0 ? rowYs : [h * 0.27, h * 0.74];
  const padX = Math.max(10, Math.min(20, w * 0.035));
  const pts: Array<[number, number]> = [];
  const segsPerRow = 28;

  rows.forEach((yRow, rIdx) => {
    const leftToRight = rIdx % 2 === 0;
    const startX = leftToRight ? padX : w - padX;
    const endX = leftToRight ? w - padX : padX;

    for (let i = rIdx === 0 ? 0 : 1; i <= segsPerRow; i++) {
      const t = i / segsPerRow;
      const x = startX + (endX - startX) * t;
      const wave = Math.sin(t * Math.PI * 6) * 4.5;
      pts.push([x, yRow + wave]);
    }

    if (rIdx < rows.length - 1) {
      const nextY = rows[rIdx + 1];
      const curveDir = leftToRight ? 1 : -1;
      const bulge = Math.min(7, padX * 0.55);
      for (let i = 1; i <= 12; i++) {
        const t = i / 12;
        const y = yRow + (nextY - yRow) * t;
        const x = endX + Math.sin(t * Math.PI) * bulge * curveDir;
        pts.push([x, y]);
      }
    }
  });

  return pts;
}

// ============================================================
// CACHED-GEOMETRY, DAMPED SCROLL STITCH ENGINE
// ============================================================
export interface SewnRouteConfig {
  canvas: HTMLCanvasElement;
  needle?: SewingNeedle;
  mode: 'rect' | 'people';
  /** Optional speed multiplier relative to act progress (e.g. 1.15 for patches). */
  speed?: number;
}

export interface ScrollActConfig {
  name: string;
  el: HTMLElement;
  stage?: HTMLElement | null;
  routes: SewnRouteConfig[];
  noExitFade?: boolean;
  onProgress?: (p: number) => void;
}

interface MeasuredRoute extends SewnRouteConfig {
  w: number;
  h: number;
  pts: Array<[number, number]>;
  holes: Array<[number, number]>;
  drawn: number;
  angle: number;
  needleW: number;
}

interface MeasuredAct extends ScrollActConfig {
  measuredRoutes: MeasuredRoute[];
  top: number;
  end: number;
  from: number;
  to: number;
  p: number;
  exitStyled: boolean;
}

export class ScrollStitchEngine {
  private acts: MeasuredAct[] = [];
  private reducedMotion: boolean;
  private raf = 0;
  private lastTime = 0;
  private vh = window.innerHeight;
  private resizeTimer = 0;
  private ro: ResizeObserver | null = null;
  private onScrollBound: () => void;
  private onResizeBound: () => void;

  constructor(configs: ScrollActConfig[], reducedMotion: boolean) {
    this.reducedMotion = reducedMotion;
    this.acts = configs.map((c) => ({
      ...c,
      measuredRoutes: c.routes.map((r) => ({
        ...r,
        w: 0,
        h: 0,
        pts: [],
        holes: [],
        drawn: -1,
        angle: 0,
        needleW: r.needle ? r.needle.root.clientWidth || 136 : 136,
      })),
      top: 0,
      end: 0,
      from: 0,
      to: 1,
      p: reducedMotion ? 1 : 0,
      exitStyled: false,
    }));

    this.onScrollBound = () => this.wake();
    this.onResizeBound = () => {
      clearTimeout(this.resizeTimer);
      this.resizeTimer = window.setTimeout(() => this.measureAll(), 120);
    };

    this.measureAll();
    window.addEventListener('scroll', this.onScrollBound, { passive: true });
    window.addEventListener('resize', this.onResizeBound, { passive: true });
    document.fonts?.ready.then(() => this.measureAll());

    if ('ResizeObserver' in window) {
      this.ro = new ResizeObserver(this.onResizeBound);
      this.ro.observe(document.body);
    }
  }

  measureAll(): void {
    this.vh = window.innerHeight;
    const sy = window.scrollY;
    const isMobile = window.innerWidth <= 760;

    for (const act of this.acts) {
      // Clear exit depth inline styles before measuring exact geometry
      if (act.stage) {
        act.stage.style.transform = '';
        act.stage.style.opacity = '';
        act.exitStyled = false;
      }

      const rect = act.el.getBoundingClientRect();
      act.top = rect.top + sy;
      act.end = act.top + rect.height;

      // Calibrate so stitching begins cleanly upon entering viewport and finishes before exit
      act.from = Math.max(0, act.top - this.vh * 0.82);
      act.to = Math.max(
        act.from + (isMobile ? 220 : 280),
        act.end - this.vh * (isMobile ? 0.52 : 0.72)
      );

      for (const route of act.measuredRoutes) {
        const cr = route.canvas.getBoundingClientRect();
        route.w = Math.max(1, Math.round(cr.width));
        route.h = Math.max(1, Math.round(cr.height));
        route.needleW = route.needle ? route.needle.root.clientWidth || (isMobile ? 76 : 136) : 136;

        const raw =
          route.mode === 'people'
            ? buildPeopleThreadPath(route.canvas, route.w, route.h)
            : buildRectPath(route.w, route.h);
        route.pts = resamplePolyline(raw, SAMPLE_STEP);

        const holes: Array<[number, number]> = [];
        const pitchIdx = Math.max(2, Math.round(STITCH_PITCH / SAMPLE_STEP));
        const dashIdx = Math.max(1, Math.round(pitchIdx * STITCH_RATIO));
        for (let i = 0; i + dashIdx < route.pts.length; i += pitchIdx) {
          holes.push([i, i + dashIdx]);
        }
        route.holes = holes;
        route.drawn = -1;
      }
    }

    this.wake();
  }

  private drawIncrementalStitches(route: MeasuredRoute, ptIdx: number, nearView: boolean): void {
    const canvas = route.canvas;
    if (!nearView) {
      if (canvas.width > 0 || canvas.height > 0) {
        canvas.width = 0;
        canvas.height = 0;
        route.drawn = -1;
      }
      return;
    }

    let targetHoles = 0;
    const holes = route.holes;
    while (targetHoles < holes.length && holes[targetHoles][1] <= ptIdx) {
      targetHoles++;
    }
    if (targetHoles === route.drawn) return;

    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const ctx = canvas.getContext('2d')!;
    const needReset = route.drawn < 0 || targetHoles < route.drawn;
    if (needReset) {
      canvas.width = Math.round(route.w * dpr);
      canvas.height = Math.round(route.h * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, route.w, route.h);
      route.drawn = 0;
    }

    for (let i = route.drawn; i < targetHoles; i++) {
      const [a, b] = holes[i];
      drawSingleStitchSegment(ctx, route.pts[a], route.pts[b]);
    }
    route.drawn = targetHoles;
  }

  private updateNeedle(
    route: MeasuredRoute,
    ptIdx: number,
    inView: boolean,
    dt: number
  ): void {
    const needle = route.needle;
    if (!needle) return;
    const maxIdx = route.pts.length - 1;
    const active = !this.reducedMotion && inView && ptIdx > 1 && ptIdx < maxIdx - 1;
    needle.root.classList.toggle('on', active);
    if (!active) return;

    const idx = Math.max(0, Math.min(maxIdx, Math.round(ptIdx)));
    const cur = route.pts[idx];
    const pPrev = route.pts[Math.max(0, idx - 6)];
    const pNext = route.pts[Math.min(maxIdx, idx + 6)];
    const targetAngle = Math.atan2(pNext[1] - pPrev[1], pNext[0] - pPrev[0]);

    // Shortest-angle exponential damping
    const diff = Math.atan2(
      Math.sin(targetAngle - route.angle),
      Math.cos(targetAngle - route.angle)
    );
    route.angle += diff * (1 - Math.exp(-dt * 14));

    // Sinusoidal plunge in & out of knit cloth matching stitch pitch
    const phase = ((ptIdx * SAMPLE_STEP) % STITCH_PITCH) / STITCH_PITCH;
    const plunge = Math.abs(Math.sin(phase * Math.PI));
    const nw = route.needleW;
    const ang = route.angle;

    const bodyTransform = `translate(${(cur[0] - nw).toFixed(1)}px, ${(cur[1] - plunge * 5).toFixed(1)}px) rotate(${ang.toFixed(4)}rad)`;
    needle.body.style.transform = bodyTransform;
    needle.body.style.clipPath = `inset(-20% ${((1 - plunge) * 18).toFixed(1)}% -20% -10%)`;

    needle.shadow.style.transform = `translate(${(cur[0] - nw + plunge * 5).toFixed(1)}px, ${(cur[1] + 4 + plunge * 6).toFixed(1)}px) rotate(${ang.toFixed(4)}rad)`;
    needle.shadow.style.opacity = (0.32 - plunge * 0.14).toFixed(2);

    // Live trailing gold thread curved from the last completed stitch hole to the needle eye
    const eyeX = cur[0] - Math.cos(ang) * nw * 0.88;
    const eyeY = cur[1] - plunge * 5 - Math.sin(ang) * nw * 0.88;
    const lastHolePt =
      route.drawn > 0 ? route.pts[route.holes[route.drawn - 1][1]] : null;

    let d: string;
    if (lastHolePt && Math.hypot(lastHolePt[0] - eyeX, lastHolePt[1] - eyeY) < nw * 2.2) {
      const mx = (lastHolePt[0] + eyeX) * 0.5;
      const my = (lastHolePt[1] + eyeY) * 0.5 + 14 + plunge * 9;
      d = `M${lastHolePt[0].toFixed(1)} ${lastHolePt[1].toFixed(1)}Q${mx.toFixed(1)} ${my.toFixed(1)} ${eyeX.toFixed(1)} ${eyeY.toFixed(1)}`;
    } else {
      const tx = -Math.cos(ang) * 28;
      const ty = 22 + plunge * 6;
      const ex = -Math.cos(ang) * 52 - 8;
      d = `M${eyeX.toFixed(1)} ${eyeY.toFixed(1)}q${tx.toFixed(1)} ${ty.toFixed(1)} ${ex.toFixed(1)} 10t-30 14`;
    }

    needle.tailPaths[0].setAttribute('d', d);
    needle.tailPaths[1].setAttribute('d', d);
  }

  private tick = (now: number): void => {
    const dt = Math.min(0.05, Math.max(0.001, (now - this.lastTime) / 1000));
    this.lastTime = now;
    const sy = window.scrollY;
    const isDesktop = window.innerWidth > 760;
    let keepGoing = false;

    for (const act of this.acts) {
      const target = this.reducedMotion
        ? 1
        : Math.max(0, Math.min(1, (sy - act.from) / (act.to - act.from)));
      const diff = target - act.p;
      if (this.reducedMotion || Math.abs(diff) < 0.0008) {
        act.p = target;
      } else {
        act.p += diff * (1 - Math.exp(-dt * 7.5));
        keepGoing = true;
      }

      const nearView = act.top < sy + this.vh * 2.2 && act.end > sy - this.vh * 1.1;
      const inView = act.top < sy + this.vh && act.end > sy;

      for (const route of act.measuredRoutes) {
        const rp = Math.max(0, Math.min(1, act.p * (route.speed ?? 1)));
        const ptIdx = rp * Math.max(0, route.pts.length - 1);
        this.drawIncrementalStitches(route, ptIdx, nearView);
        this.updateNeedle(route, ptIdx, inView, dt);
        // Keep loop briefly alive while needle angle settles smoothly near active scroll
        if (!this.reducedMotion && Math.abs(diff) >= 0.0008) {
          keepGoing = true;
        }
      }

      act.onProgress?.(act.p);

      // Subtle sticky exit scale & fade depth on desktop (matches reference site)
      if (act.stage && isDesktop && !this.reducedMotion && !act.noExitFade) {
        const exitT = Math.max(0, Math.min(1, (sy - (act.end - this.vh)) / (this.vh * 0.9)));
        if (exitT > 0.001) {
          act.stage.style.transform = `scale(${(1 - exitT * 0.055).toFixed(4)})`;
          act.stage.style.opacity = (1 - exitT * exitT).toFixed(3);
          act.exitStyled = true;
        } else if (act.exitStyled) {
          act.stage.style.transform = '';
          act.stage.style.opacity = '';
          act.exitStyled = false;
        }
      } else if (act.stage && act.exitStyled) {
        act.stage.style.transform = '';
        act.stage.style.opacity = '';
        act.exitStyled = false;
      }
    }

    if (keepGoing) {
      this.raf = requestAnimationFrame(this.tick);
    } else {
      this.raf = 0;
    }
  };

  wake(): void {
    if (!this.raf) {
      this.lastTime = performance.now();
      this.raf = requestAnimationFrame(this.tick);
    }
  }

  destroy(): void {
    if (this.raf) cancelAnimationFrame(this.raf);
    clearTimeout(this.resizeTimer);
    window.removeEventListener('scroll', this.onScrollBound);
    window.removeEventListener('resize', this.onResizeBound);
    this.ro?.disconnect();
  }
}
