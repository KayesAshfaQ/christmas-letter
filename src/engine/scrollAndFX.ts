import { drawRunningStitchPath } from './knit';

interface Flake {
  x: number;
  y: number;
  size: number;
  speedY: number;
  driftX: number;
  phase: number;
  kind: 'star' | 'cross' | 'dot';
  alpha: number;
}

interface DustMote {
  x: number;
  y: number;
  r: number;
  vx: number;
  vy: number;
  phase: number;
}

export interface SnowController {
  boost: () => number;
  reset: () => number;
  destroy: () => void;
}

/**
 * Starts the full-viewport cross-stitch snowflake (#snow) & floating dust (#dust) overlays.
 */
export function startSnowEngine(
  snowCanvas: HTMLCanvasElement,
  dustCanvas: HTMLCanvasElement,
  reducedMotion: boolean,
  isDarkPage: () => boolean = () => false
): SnowController {
  if (reducedMotion) {
    return { boost: () => 0, reset: () => 0, destroy: () => {} };
  }

  let W = window.innerWidth;
  let H = window.innerHeight;
  const dpr = Math.min(window.devicePixelRatio || 1, 2);

  const resize = () => {
    W = window.innerWidth;
    H = window.innerHeight;
    for (const c of [snowCanvas, dustCanvas]) {
      c.width = Math.round(W * dpr);
      c.height = Math.round(H * dpr);
    }
  };
  resize();
  window.addEventListener('resize', resize);

  const sctx = snowCanvas.getContext('2d')!;
  const dctx = dustCanvas.getContext('2d')!;
  const nightEl = document.querySelector<HTMLElement>('.night');

  const BASE_FLAKE_COUNT = 42;

  const makeFlake = (randomY = true): Flake => {
    const roll = Math.random();
    return {
      x: Math.random() * W,
      y: randomY ? Math.random() * H : -24 - Math.random() * 60,
      size: roll < 0.25 ? 2.6 + Math.random() * 1.4 : roll < 0.65 ? 1.8 + Math.random() * 1 : 1.5,
      speedY: 0.45 + Math.random() * 0.95,
      driftX: (Math.random() - 0.5) * 0.45,
      phase: Math.random() * Math.PI * 2,
      kind: roll < 0.28 ? 'star' : roll < 0.68 ? 'cross' : 'dot',
      alpha: 0.35 + Math.random() * 0.48,
    };
  };

  const flakes: Flake[] = Array.from({ length: BASE_FLAKE_COUNT }, () => makeFlake(true));
  const motes: DustMote[] = Array.from({ length: 24 }, () => ({
    x: Math.random() * W,
    y: Math.random() * H,
    r: 1.2 + Math.random() * 1.8,
    vx: (Math.random() - 0.5) * 0.18,
    vy: -0.08 - Math.random() * 0.15,
    phase: Math.random() * Math.PI * 2,
  }));

  const drawPixelFlake = (f: Flake, onDark: boolean) => {
    const s = f.size;
    const col = onDark
      ? `rgba(253, 246, 235, ${f.alpha})`
      : `rgba(30, 80, 120, ${f.alpha * 0.68})`;
    sctx.fillStyle = col;

    const px = Math.round(f.x);
    const py = Math.round(f.y);

    if (f.kind === 'dot') {
      sctx.fillRect(px, py, s * 1.6, s * 1.6);
      return;
    }

    if (f.kind === 'cross') {
      sctx.fillRect(px - s, py, s * 3, s);
      sctx.fillRect(px, py - s, s, s * 3);
      return;
    }

    // 8-arm knitted cross-stitch snowflake
    for (let i = -3; i <= 3; i++) {
      sctx.fillRect(px + i * s, py, s, s);
      sctx.fillRect(px, py + i * s, s, s);
    }
    for (let i = -2; i <= 2; i++) {
      if (i === 0) continue;
      sctx.fillRect(px + i * s, py + i * s, s, s);
      sctx.fillRect(px + i * s, py - i * s, s, s);
    }
    // Branch tips
    const tips = [
      [-2, -3], [2, -3], [-2, 3], [2, 3],
      [-3, -2], [-3, 2], [3, -2], [3, 2],
    ];
    for (const [tx, ty] of tips) {
      sctx.fillRect(px + tx * s, py + ty * s, s * 0.9, s * 0.9);
    }
  };

  let raf = 0;
  let tick = 0;

  const loop = () => {
    tick += 0.016;
    sctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    sctx.clearRect(0, 0, W, H);

    // Read .night layout bounds ONCE per frame instead of once per snowflake
    const darkTheme = isDarkPage();
    const nightRect = !darkTheme && nightEl ? nightEl.getBoundingClientRect() : null;
    const nightTop = nightRect ? nightRect.top : Infinity;
    const nightBottom = nightRect ? nightRect.bottom : -Infinity;

    for (const f of flakes) {
      f.y += f.speedY;
      f.x += f.driftX + Math.sin(tick * 1.1 + f.phase) * 0.35;
      if (f.y > H + 30) {
        f.y = -20;
        f.x = Math.random() * W;
      }
      if (f.x < -30) f.x = W + 20;
      if (f.x > W + 30) f.x = -20;

      const onDark = darkTheme || (f.y >= nightTop && f.y <= nightBottom);
      drawPixelFlake(f, onDark);
    }

    dctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    dctx.clearRect(0, 0, W, H);
    for (const m of motes) {
      m.x += m.vx + Math.sin(tick * 0.6 + m.phase) * 0.12;
      m.y += m.vy;
      if (m.y < -10) {
        m.y = H + 10;
        m.x = Math.random() * W;
      }
      const glow = 0.25 + 0.25 * Math.sin(tick * 1.8 + m.phase);
      dctx.fillStyle = `rgba(233, 180, 58, ${glow})`;
      dctx.beginPath();
      dctx.arc(m.x, m.y, m.r, 0, Math.PI * 2);
      dctx.fill();
    }

    raf = requestAnimationFrame(loop);
  };
  raf = requestAnimationFrame(loop);

  return {
    boost: () => {
      const add = Math.min(54, Math.max(0, 210 - flakes.length));
      for (let i = 0; i < add; i++) {
        const f = makeFlake(false);
        f.y = -Math.random() * (H * 0.6);
        f.speedY *= 1.25;
        flakes.push(f);
      }
      return flakes.length;
    },
    reset: () => {
      flakes.length = Math.min(flakes.length, BASE_FLAKE_COUNT);
      return flakes.length;
    },
    destroy: () => {
      cancelAnimationFrame(raf);
      window.removeEventListener('resize', resize);
    },
  };
}

/**
 * Builds an SVG steel sewing needle with curved trailing gold embroidery thread.
 */
export function createSewingNeedle(container: HTMLElement): SVGSVGElement {
  const ns = 'http://www.w3.org/2000/svg';
  const svg = document.createElementNS(ns, 'svg');
  svg.setAttribute('class', 'needle-svg');
  svg.setAttribute('viewBox', '-10 -65 140 130');
  svg.setAttribute('aria-hidden', 'true');

  // Trailing gold thread tail emerging from the needle eye
  const tail = document.createElementNS(ns, 'path');
  tail.setAttribute('class', 'tail');
  tail.setAttribute('d', 'M 86,-2 C 110,-28 118,16 144,-6');
  tail.setAttribute('fill', 'none');
  tail.setAttribute('stroke', '#e9b43a');
  tail.setAttribute('stroke-width', '2.6');
  tail.setAttribute('stroke-linecap', 'round');

  // Needle steel shaft tapering to sharp tip at (0,0)
  const shaft = document.createElementNS(ns, 'path');
  shaft.setAttribute('d', 'M 0,0 L 82,-4.4 C 92,-4.4 95,-2 95,0 C 95,2 92,4.4 82,4.4 Z');
  shaft.setAttribute('fill', 'url(#steel)');
  shaft.setAttribute('stroke', '#445565');
  shaft.setAttribute('stroke-width', '0.7');

  // Eye hole of the needle
  const eye = document.createElementNS(ns, 'ellipse');
  eye.setAttribute('cx', '83');
  eye.setAttribute('cy', '0');
  eye.setAttribute('rx', '5.5');
  eye.setAttribute('ry', '1.45');
  eye.setAttribute('fill', '#12304d');

  // Gold loop passing through the eye
  const knot = document.createElementNS(ns, 'path');
  knot.setAttribute('d', 'M 79,0 Q 84,-4 89,-1');
  knot.setAttribute('fill', 'none');
  knot.setAttribute('stroke', '#e9b43a');
  knot.setAttribute('stroke-width', '2.4');
  knot.setAttribute('stroke-linecap', 'round');

  svg.append(tail, shaft, eye, knot);
  container.appendChild(svg);
  return svg;
}

/**
 * Generates a rounded-rectangle perimeter path around a `.sewn` canvas.
 */
export function buildRectPath(w: number, h: number, inset = 5, radius = 16): Array<[number, number]> {
  const x0 = inset;
  const y0 = inset;
  const x1 = w - inset;
  const y1 = h - inset;
  const r = Math.min(radius, (x1 - x0) / 4, (y1 - y0) / 4);
  const pts: Array<[number, number]> = [];
  const arc = (cx: number, cy: number, a0: number, a1: number, steps = 6) => {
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

  // Measure actual rendered row hand-Y coordinates relative to the sewn canvas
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

  // Fallback if not yet laid out
  const rows = rowYs.length > 0 ? rowYs : [h * 0.27, h * 0.74];

  const padX = Math.max(12, Math.min(20, w * 0.03));
  const pts: Array<[number, number]> = [];
  const segsPerRow = 24;

  rows.forEach((yRow, rIdx) => {
    const leftToRight = rIdx % 2 === 0;
    const startX = leftToRight ? padX : w - padX;
    const endX = leftToRight ? w - padX : padX;

    // Horizontal weave across hands on this row
    for (let i = rIdx === 0 ? 0 : 1; i <= segsPerRow; i++) {
      const t = i / segsPerRow;
      const x = startX + (endX - startX) * t;
      const wave = Math.sin(t * Math.PI * 6) * 4.5;
      pts.push([x, yRow + wave]);
    }

    // Smooth curved vertical bridge to next row
    if (rIdx < rows.length - 1) {
      const nextY = rows[rIdx + 1];
      const curveDir = leftToRight ? 1 : -1;
      const bulge = Math.min(9, padX * 0.7);
      for (let i = 1; i <= 10; i++) {
        const t = i / 10;
        const y = yRow + (nextY - yRow) * t;
        const x = endX + Math.sin(t * Math.PI) * bulge * curveDir;
        pts.push([x, y]);
      }
    }
  });

  return pts;
}

export interface NeedleJob {
  canvas: HTMLCanvasElement;
  needle?: SVGSVGElement;
  mode: 'rect' | 'people';
}

export function renderNeedleProgress(job: NeedleJob, progress: number): void {
  const rect = job.canvas.getBoundingClientRect();
  if (rect.width < 10 || rect.height < 10) return;

  const path =
    job.mode === 'people'
      ? buildPeopleThreadPath(job.canvas, rect.width, rect.height)
      : buildRectPath(rect.width, rect.height);

  const tip = drawRunningStitchPath(job.canvas, path, progress);
  if (!job.needle) return;

  if (!tip || progress <= 0.015 || progress >= 0.995) {
    job.needle.classList.remove('active');
    return;
  }

  job.needle.classList.add('active');
  // Angle needle pointing toward stitch direction with slight hand-sewing tilt
  const deg = (tip.angle * 180) / Math.PI + 148;
  const bob = Math.sin(progress * Math.PI * 36) * 4;
  job.needle.style.transform = `translate(${tip.x.toFixed(1)}px, ${(tip.y + bob).toFixed(1)}px) rotate(${deg.toFixed(1)}deg)`;
}
