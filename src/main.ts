import '@fontsource-variable/manrope';
import './style.css';

import {
  DEFAULT_COPY,
  ORNAMENT_ITEMS,
  PEOPLE_ITEMS,
  QUILT_ITEMS,
  readCopyFromUrl,
  type CardCopy,
} from './data/content';
import {
  THEMES,
  THEME_LIST,
  readThemeFromUrl,
  type KnitTheme,
  type ThemeId,
} from './data/themes';
import {
  drawBeachPatch,
  drawCabin,
  drawGiftIcon,
  drawGlobalValleyVista,
  drawHeartPatch,
  drawHeroTitle,
  drawKnittedMoon,
  drawOrnamentSprite,
  drawPersonSprite,
  drawQuiltSquare,
  drawReindeer,
  drawSantaSleigh,
  drawSnowman,
  drawTwentyFive,
  drawWorldTree,
} from './engine/artworks';
import { generateKnitTextures } from './engine/knit';
import {
  createSewingNeedle,
  renderNeedleProgress,
  startSnowEngine,
  type NeedleJob,
} from './engine/scrollAndFX';

const reducedMotion =
  typeof window !== 'undefined' && typeof window.matchMedia === 'function'
    ? window.matchMedia('(prefers-reduced-motion: reduce)').matches
    : false;
const RTL_LANGS = new Set(['he', 'ar', 'fa']);

function applyThemeTextures(theme: KnitTheme): string[] {
  const tex = generateKnitTextures(theme);
  const root = document.documentElement.style;
  document.documentElement.dataset.theme = theme.id;

  root.setProperty('--page-bg', theme.pageBg);
  root.setProperty('--ink', theme.ink);
  root.setProperty('--sub-ink', theme.subInk);
  root.setProperty('--blue', theme.cardPrimary);
  root.setProperty('--red', theme.cardAccent);
  root.setProperty('--red-dark', theme.cardAccentDark);
  root.setProperty('--night', theme.nightBg);
  root.setProperty('--ink-light', theme.inkLight);
  root.setProperty('--gold', theme.gold);
  root.setProperty('--gold-text', theme.goldText);
  root.setProperty('--gold-dark', theme.goldDark);
  root.setProperty('--scrollbar-thumb', theme.scrollThumb);
  root.setProperty('--scrollbar-track', theme.scrollTrack);

  root.setProperty('--tex-page', `url("${tex.pageUrl}")`);
  root.setProperty('--tex-cream', `url("${tex.creamUrl}")`);
  root.setProperty('--tex-blue', `url("${tex.blueUrl}")`);
  root.setProperty('--tex-red', `url("${tex.redUrl}")`);
  root.setProperty('--tex-night', `url("${tex.nightUrl}")`);
  root.setProperty('--tex-band', `url("${tex.bandUrl}")`);
  root.setProperty('--tex-scroll', `url("${tex.scrollTrackUrl}")`);

  const metaTheme = document.querySelector<HTMLMetaElement>('meta[name="theme-color"]');
  if (metaTheme) metaTheme.content = theme.cardPrimary;

  return tex.bulbUrls;
}

export function populateWordSpans(el: HTMLElement, text: string, isReduced = reducedMotion): void {
  el.textContent = '';
  const words = text.split(/\s+/).filter(Boolean);
  words.forEach((word, i) => {
    const span = document.createElement('span');
    span.className = 'w';
    span.textContent = word;
    span.style.transitionDelay = `${Math.min(i * 14, 340)}ms`;
    if (isReduced) span.classList.add('in');
    el.appendChild(span);
    if (i < words.length - 1) {
      el.appendChild(document.createTextNode(' '));
    }
  });
}

function applyCopy(copy: CardCopy): void {
  const badge = document.getElementById('card-badge');
  const greeting = document.getElementById('card-greeting');
  const m1 = document.getElementById('moment1-text');
  const m2 = document.getElementById('moment2-text');
  const finaleHeading = document.getElementById('finale-heading');
  const signoff = document.getElementById('finale-signoff');
  const sender = document.getElementById('finale-sender');

  if (badge) badge.textContent = copy.badge;
  if (greeting) greeting.textContent = copy.greeting;
  if (m1) populateWordSpans(m1, copy.moment1);
  if (m2) populateWordSpans(m2, copy.moment2);
  if (finaleHeading) finaleHeading.textContent = copy.finaleHeading;
  if (signoff) signoff.textContent = copy.signoff;
  if (sender) sender.textContent = copy.sender;
}

function mountStringLights(bulbUrls: string[]): void {
  const container = document.getElementById('string-lights');
  if (!container) return;
  container.textContent = '';

  const ns = 'http://www.w3.org/2000/svg';
  const svg = document.createElementNS(ns, 'svg');
  svg.setAttribute('viewBox', '0 0 1200 44');
  svg.setAttribute('preserveAspectRatio', 'none');

  const wire = document.createElementNS(ns, 'path');
  wire.setAttribute(
    'd',
    'M 0,6 Q 150,42 300,10 Q 450,42 600,10 Q 750,42 900,10 Q 1050,42 1200,8'
  );
  wire.setAttribute('fill', 'none');
  wire.setAttribute('stroke', '#0e2438');
  wire.setAttribute('stroke-width', '2.5');
  svg.appendChild(wire);
  container.appendChild(svg);

  const count = 24;
  for (let i = 0; i < count; i++) {
    const pct = ((i + 0.5) / count) * 100;
    const archPhase = (pct / 25) % 1;
    const sag = 8 + Math.sin(archPhase * Math.PI) * 26;
    const bulb = document.createElement('span');
    bulb.className = 'bulb-sprite';
    bulb.style.left = `${pct}%`;
    bulb.style.top = `${sag}px`;
    bulb.style.background = `url("${bulbUrls[i % bulbUrls.length]}") center / contain no-repeat`;
    bulb.style.animationDelay = `${(i % 5) * -0.5}s`;
    container.appendChild(bulb);
  }
}

function mountQuilt(): Array<{ canvas: HTMLCanvasElement; item: (typeof QUILT_ITEMS)[number] }> {
  const grid = document.getElementById('quilt-grid');
  const originEl = document.getElementById('label-origin');
  const titleEl = document.getElementById('label-title');
  const descEl = document.getElementById('label-desc');
  if (!grid || !originEl || !titleEl || !descEl) return [];

  const entries: Array<{ canvas: HTMLCanvasElement; item: (typeof QUILT_ITEMS)[number] }> = [];
  const buttons: HTMLButtonElement[] = [];

  const select = (idx: number) => {
    const item = QUILT_ITEMS[idx];
    buttons.forEach((b, bi) => b.setAttribute('aria-pressed', String(bi === idx)));
    originEl.textContent = item.origin;
    titleEl.textContent = item.name;
    descEl.textContent = item.description;
  };

  QUILT_ITEMS.forEach((item, idx) => {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'quilt-tile';
    btn.setAttribute('aria-label', `${item.name} from ${item.origin}`);
    btn.setAttribute('aria-pressed', idx === 0 ? 'true' : 'false');

    const canvas = document.createElement('canvas');
    canvas.setAttribute('aria-hidden', 'true');
    btn.appendChild(canvas);

    btn.addEventListener('click', () => select(idx));
    grid.appendChild(btn);
    buttons.push(btn);
    entries.push({ canvas, item });
  });

  select(0);
  return entries;
}

function mountPeople(): Array<{ canvas: HTMLCanvasElement; person: (typeof PEOPLE_ITEMS)[number] }> {
  const list = document.getElementById('people-grid');
  if (!list) return [];

  const entries: Array<{ canvas: HTMLCanvasElement; person: (typeof PEOPLE_ITEMS)[number] }> = [];
  PEOPLE_ITEMS.forEach((person, idx) => {
    const li = document.createElement('li');
    li.className = 'person-item';
    li.style.setProperty('--i', String(idx));

    const canvas = document.createElement('canvas');
    canvas.setAttribute('aria-hidden', 'true');

    const label = document.createElement('span');
    label.className = 'person-region';
    label.textContent = person.region;

    li.append(canvas, label);
    list.appendChild(li);
    entries.push({ canvas, person });
  });

  return entries;
}

function mountOrnaments(): void {
  const layer = document.getElementById('ornament-layer');
  const cultureEl = document.getElementById('say-culture');
  const greetingEl = document.getElementById('say-greeting');
  const nameEl = document.getElementById('say-name');
  const descEl = document.getElementById('say-desc');
  if (!layer || !cultureEl || !greetingEl || !nameEl || !descEl) return;

  const buttons: HTMLButtonElement[] = [];

  const select = (idx: number) => {
    const item = ORNAMENT_ITEMS[idx];
    buttons.forEach((b, bi) => b.setAttribute('aria-pressed', String(bi === idx)));
    cultureEl.textContent = item.culture;
    greetingEl.textContent = item.greeting;
    greetingEl.setAttribute('lang', item.lang);
    greetingEl.setAttribute('dir', RTL_LANGS.has(item.lang) ? 'rtl' : 'ltr');
    nameEl.textContent = item.name;
    descEl.textContent = item.description;
  };

  ORNAMENT_ITEMS.forEach((item, idx) => {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'ornament-btn';
    btn.style.left = `${item.x}%`;
    btn.style.top = `${item.y}%`;
    btn.style.setProperty('--i', String(idx));
    btn.setAttribute('aria-label', `${item.name} (${item.culture}) — ${item.greeting}`);
    btn.setAttribute('aria-pressed', idx === 0 ? 'true' : 'false');

    const canvas = document.createElement('canvas');
    canvas.setAttribute('aria-hidden', 'true');
    drawOrnamentSprite(canvas, item);
    btn.appendChild(canvas);

    btn.addEventListener('click', () => select(idx));
    layer.appendChild(btn);
    buttons.push(btn);
  });

  select(0);
}

function setupPersonalizeDialog(
  currentCopy: CardCopy,
  getThemeId: () => ThemeId,
  onSelectTheme: (id: ThemeId) => void
): void {
  const dialog = document.getElementById('personalize-dialog') as HTMLDialogElement | null;
  const openBtn = document.getElementById('personalize-btn');
  const closeBtn = document.getElementById('dialog-close');
  const form = document.getElementById('personalize-form') as HTMLFormElement | null;
  const copyBtn = document.getElementById('copy-link-btn');
  const statusEl = document.getElementById('share-status');
  const themePicker = document.getElementById('theme-picker');

  const inputTag = document.getElementById('input-tag') as HTMLInputElement | null;
  const inputTo = document.getElementById('input-to') as HTMLInputElement | null;
  const inputM1 = document.getElementById('input-m1') as HTMLTextAreaElement | null;
  const inputM2 = document.getElementById('input-m2') as HTMLTextAreaElement | null;
  const inputFrom = document.getElementById('input-from') as HTMLInputElement | null;

  if (!dialog || !openBtn || !closeBtn || !form || !copyBtn || !statusEl) return;

  // Mount the 3 knitwear theme swatch buttons
  const themeButtons: Array<{ id: ThemeId; btn: HTMLButtonElement }> = [];
  if (themePicker) {
    THEME_LIST.forEach((t) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'theme-btn';
      btn.dataset.themeChoice = t.id;
      btn.setAttribute('aria-pressed', String(t.id === getThemeId()));

      const dots = document.createElement('span');
      dots.className = 'theme-dots';
      dots.setAttribute('aria-hidden', 'true');
      t.swatch.forEach((hex) => {
        const dot = document.createElement('span');
        dot.className = 'theme-dot';
        dot.style.backgroundColor = hex;
        dots.appendChild(dot);
      });

      const label = document.createElement('span');
      label.textContent = t.label;

      btn.append(dots, label);
      btn.addEventListener('click', () => {
        onSelectTheme(t.id);
        themeButtons.forEach((entry) =>
          entry.btn.setAttribute('aria-pressed', String(entry.id === t.id))
        );
      });

      themePicker.appendChild(btn);
      themeButtons.push({ id: t.id, btn });
    });
  }

  const syncInputs = (copy: CardCopy) => {
    if (inputTag) inputTag.value = copy.badge;
    if (inputTo) {
      const cleaned = copy.greeting.replace(/^Dear\s+/i, '').replace(/,$/, '');
      inputTo.value = cleaned === 'friends' ? '' : cleaned;
    }
    if (inputM1) inputM1.value = copy.moment1;
    if (inputM2) inputM2.value = copy.moment2;
    if (inputFrom) inputFrom.value = copy.sender;
    const activeTheme = getThemeId();
    themeButtons.forEach((entry) =>
      entry.btn.setAttribute('aria-pressed', String(entry.id === activeTheme))
    );
  };

  const readForm = (): { copy: CardCopy; url: string } => {
    const tag = inputTag?.value.trim() || DEFAULT_COPY.badge;
    const to = inputTo?.value.trim() || '';
    const m1 = inputM1?.value.trim() || DEFAULT_COPY.moment1;
    const m2 = inputM2?.value.trim() || DEFAULT_COPY.moment2;
    const from = inputFrom?.value.trim() || DEFAULT_COPY.sender;
    const theme = getThemeId();

    const params = new URLSearchParams();
    if (theme !== 'classic') params.set('theme', theme);
    if (tag !== DEFAULT_COPY.badge) params.set('tag', tag);
    if (to) params.set('to', to);
    if (m1 !== DEFAULT_COPY.moment1) params.set('m1', m1);
    if (m2 !== DEFAULT_COPY.moment2) params.set('m2', m2);
    if (from !== DEFAULT_COPY.sender) params.set('from', from);

    const qs = params.toString();
    const url = `${window.location.origin}${window.location.pathname}${qs ? '?' + qs : ''}`;

    return {
      copy: {
        ...DEFAULT_COPY,
        badge: tag,
        greeting: to ? `Dear ${to},` : DEFAULT_COPY.greeting,
        moment1: m1,
        moment2: m2,
        sender: from,
      },
      url,
    };
  };

  openBtn.addEventListener('click', () => {
    statusEl.textContent = '';
    syncInputs(currentCopy);
    dialog.showModal();
  });

  closeBtn.addEventListener('click', () => dialog.close());

  form.addEventListener('submit', (e) => {
    e.preventDefault();
    const { copy, url } = readForm();
    Object.assign(currentCopy, copy);
    applyCopy(currentCopy);
    document.querySelectorAll('.words .w').forEach((w) => w.classList.add('in'));
    window.history.replaceState({}, '', url);
    dialog.close();
  });

  copyBtn.addEventListener('click', async () => {
    const { copy, url } = readForm();
    Object.assign(currentCopy, copy);
    applyCopy(currentCopy);
    document.querySelectorAll('.words .w').forEach((w) => w.classList.add('in'));
    window.history.replaceState({}, '', url);
    try {
      await navigator.clipboard.writeText(url);
      statusEl.textContent = 'Shareable link copied to clipboard!';
    } catch {
      statusEl.textContent = 'Link updated in your browser address bar.';
    }
  });
}

function init(): void {
  let activeThemeId: ThemeId = readThemeFromUrl();
  let activeTheme: KnitTheme = THEMES[activeThemeId];
  let heroProgress = reducedMotion ? 1 : 0;

  const bulbUrls = applyThemeTextures(activeTheme);
  const copy = readCopyFromUrl();
  applyCopy(copy);
  mountStringLights(bulbUrls);

  // Canvas references
  const heroTitleCanvas = document.getElementById('hero-title') as HTMLCanvasElement;
  const heroReindeerCanvas = document.getElementById('hero-reindeer') as HTMLCanvasElement;
  const heroVistaCanvas = document.getElementById('hero-vista') as HTMLCanvasElement;
  const beachCanvas = document.getElementById('patch-beach') as HTMLCanvasElement;
  const heartCanvas = document.getElementById('patch-heart') as HTMLCanvasElement;
  const moonCanvas = document.getElementById('night-moon') as HTMLCanvasElement;
  const sleighCanvas = document.getElementById('night-sleigh') as HTMLCanvasElement;
  const treeCanvas = document.getElementById('world-tree') as HTMLCanvasElement;
  const cabinCanvas = document.getElementById('finale-cabin') as HTMLCanvasElement;
  const snowmanCanvas = document.getElementById('finale-snowman') as HTMLCanvasElement;
  const twentyFiveCanvas = document.getElementById('finale-25') as HTMLCanvasElement;
  const giftCanvas = document.getElementById('finale-gift') as HTMLCanvasElement;

  const quiltEntries = mountQuilt();
  const peopleEntries = mountPeople();
  mountOrnaments();

  // Static night/finale emblems
  drawKnittedMoon(moonCanvas);
  drawSantaSleigh(sleighCanvas);
  drawGiftIcon(giftCanvas);

  // Create SVG sewing needles for each `.needle-anchor`
  const needles: Record<string, SVGSVGElement> = {};
  document.querySelectorAll<HTMLElement>('.needle-anchor').forEach((anchor) => {
    const key = anchor.dataset.needle;
    if (key) needles[key] = createSewingNeedle(anchor);
  });

  const sewnJobs: Record<string, NeedleJob> = {};
  document.querySelectorAll<HTMLCanvasElement>('canvas.sewn').forEach((canvas) => {
    const key = canvas.dataset.sewn;
    if (key) {
      sewnJobs[key] = {
        canvas,
        needle: needles[key],
        mode: key === 'people' ? 'people' : 'rect',
      };
    }
  });

  // Hero progressive stitch-in animation on page load
  if (reducedMotion) {
    heroProgress = 1;
    drawHeroTitle(heroTitleCanvas, 1, activeTheme);
    drawReindeer(heroReindeerCanvas, 1);
    drawGlobalValleyVista(heroVistaCanvas, 1);
  } else {
    const start = performance.now();
    const duration = 1400;
    const animateHero = (now: number) => {
      const t = Math.min(1, (now - start) / duration);
      heroProgress = 1 - Math.pow(1 - t, 3);
      drawHeroTitle(heroTitleCanvas, heroProgress, activeTheme);
      drawReindeer(heroReindeerCanvas, Math.min(1, heroProgress * 1.15));
      drawGlobalValleyVista(heroVistaCanvas, Math.min(1, Math.max(0, (heroProgress - 0.1) / 0.9)));
      if (t < 1) requestAnimationFrame(animateHero);
    };
    requestAnimationFrame(animateHero);
  }

  // Ambient Snow & Dust Engine + escalating "Let it snow" cycle with reset
  const snowCanvas = document.getElementById('snow') as HTMLCanvasElement;
  const dustCanvas = document.getElementById('dust') as HTMLCanvasElement;
  const snow = startSnowEngine(snowCanvas, dustCanvas, reducedMotion, () => activeTheme.isDarkPage);

  const moreBtn = document.getElementById('more');
  let snowLevel = 0;
  const snowLabels = [
    'Let it snow',
    'More snow! ❄',
    'Winter flurry! ❄❄',
    'Full blizzard! ❄❄❄ (Calm snow)',
  ];
  moreBtn?.addEventListener('click', () => {
    if (snowLevel >= 3) {
      snowLevel = 0;
      snow.reset();
    } else {
      snowLevel++;
      snow.boost();
    }
    if (moreBtn) moreBtn.textContent = snowLabels[snowLevel];
  });

  // Full re-knit theme switcher
  const selectTheme = (nextId: ThemeId) => {
    if (nextId === activeThemeId) return;
    activeThemeId = nextId;
    activeTheme = THEMES[nextId];
    applyThemeTextures(activeTheme);
    drawHeroTitle(heroTitleCanvas, Math.max(heroProgress, 1), activeTheme);
  };

  setupPersonalizeDialog(copy, () => activeThemeId, selectTheme);

  // Immediately stitch in Moment 1 & 2 paragraphs as soon as cards enter viewport
  const revealWordsEl = (el: Element) => {
    el.querySelectorAll('.w').forEach((w) => w.classList.add('in'));
  };

  if (!reducedMotion && 'IntersectionObserver' in window) {
    const wordObserver = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            revealWordsEl(entry.target);
            wordObserver.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.08 }
    );
    document.querySelectorAll('.words').forEach((el) => wordObserver.observe(el));
  } else {
    document.querySelectorAll('.words').forEach(revealWordsEl);
  }

  // Per-canvas progress memoization to avoid redundant repaints once stitched
  const canvasProgCache = new Map<HTMLCanvasElement, number>();
  const paintIfChanged = (
    canvas: HTMLCanvasElement,
    progress: number,
    drawFn: (p: number) => void
  ) => {
    const quant = Math.round(Math.max(0, Math.min(1, progress)) * 40) / 40;
    const prev = canvasProgCache.get(canvas);
    if (prev === quant || (prev === 1 && quant >= 1)) return;
    canvasProgCache.set(canvas, quant);
    drawFn(quant);
  };

  const lastActProg: Record<string, number> = {};

  const computeActProgress = (el: HTMLElement): number => {
    if (reducedMotion) return 1;
    const rect = el.getBoundingClientRect();
    const vh = window.innerHeight;
    const totalTravel = Math.max(vh * 0.65, rect.height - vh * 0.45);
    const raw = (vh * 0.85 - rect.top) / totalTravel;
    return Math.max(0, Math.min(1, raw));
  };

  const updateScrollActs = () => {
    const acts = document.querySelectorAll<HTMLElement>('.act[data-act]');
    acts.forEach((act) => {
      const name = act.dataset.act!;
      const p = computeActProgress(act);
      const quant = Math.round(p * 120) / 120;
      if (lastActProg[name] === quant) return;
      lastActProg[name] = quant;

      switch (name) {
        case 'moment1':
          if (sewnJobs.moment1) renderNeedleProgress(sewnJobs.moment1, p);
          if (sewnJobs.patch1) renderNeedleProgress(sewnJobs.patch1, Math.min(1, p * 1.15));
          paintIfChanged(beachCanvas, Math.max(0.2, p * 1.25), (v) =>
            drawBeachPatch(beachCanvas, v)
          );
          break;

        case 'moment2':
          if (sewnJobs.moment2) renderNeedleProgress(sewnJobs.moment2, p);
          if (sewnJobs.patch2) renderNeedleProgress(sewnJobs.patch2, Math.min(1, p * 1.15));
          paintIfChanged(heartCanvas, Math.max(0.2, p * 1.25), (v) =>
            drawHeartPatch(heartCanvas, v)
          );
          break;

        case 'quilt':
          if (sewnJobs.quilt) renderNeedleProgress(sewnJobs.quilt, p);
          quiltEntries.forEach(({ canvas, item }, idx) => {
            const tileP = reducedMotion
              ? 1
              : Math.max(0.2, Math.min(1, (p * 1.4 - idx * 0.045) * 1.8));
            paintIfChanged(canvas, tileP, (v) => drawQuiltSquare(canvas, item, v));
          });
          break;

        case 'people':
          if (sewnJobs.people) renderNeedleProgress(sewnJobs.people, p);
          peopleEntries.forEach(({ canvas, person }, idx) => {
            const personP = reducedMotion
              ? 1
              : Math.max(0.2, Math.min(1, (p * 1.45 - idx * 0.04) * 1.9));
            paintIfChanged(canvas, personP, (v) => drawPersonSprite(canvas, person, v));
          });
          break;

        case 'world':
          paintIfChanged(treeCanvas, Math.max(0.2, p * 1.4), (v) =>
            drawWorldTree(treeCanvas, v)
          );
          break;

        case 'finale':
          if (sewnJobs.finale) renderNeedleProgress(sewnJobs.finale, p);
          paintIfChanged(cabinCanvas, Math.max(0.2, p * 1.35), (v) =>
            drawCabin(cabinCanvas, v)
          );
          paintIfChanged(snowmanCanvas, Math.max(0.2, p * 1.35), (v) =>
            drawSnowman(snowmanCanvas, v)
          );
          paintIfChanged(twentyFiveCanvas, Math.max(0.2, p * 1.35), (v) =>
            drawTwentyFive(twentyFiveCanvas, v)
          );
          break;
      }
    });
  };

  let ticking = false;
  const onScroll = () => {
    if (!ticking) {
      ticking = true;
      requestAnimationFrame(() => {
        updateScrollActs();
        ticking = false;
      });
    }
  };

  window.addEventListener('scroll', onScroll, { passive: true });
  window.addEventListener('resize', () => {
    Object.keys(lastActProg).forEach((k) => delete lastActProg[k]);
    updateScrollActs();
  });

  // Initial draw
  updateScrollActs();
}

// Guard auto-init during Vitest unit test imports when DOM skeleton isn't mounted
if (document.getElementById('hero-title')) {
  init();
}
