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
  createBeachPatchReveal,
  createCabinReveal,
  createHeartPatchReveal,
  createHeroTitleReveal,
  createPersonReveal,
  createQuiltSquareReveal,
  createReindeerReveal,
  createSnowmanReveal,
  createTwentyFiveReveal,
  createValleyVistaReveal,
  createWorldTreeReveal,
  drawGiftIcon,
  drawKnittedMoon,
  drawOrnamentSprite,
  drawSantaSleigh,
} from './engine/artworks';
import {
  generateKnitTextures,
  revokeKnitTextures,
  type BakedReveal,
  type KnitTextures,
} from './engine/knit';
import {
  ScrollStitchEngine,
  createSewingNeedle,
  startSnowEngine,
  type ScrollActConfig,
  type SewingNeedle,
} from './engine/scrollAndFX';

const reducedMotion =
  typeof window !== 'undefined' && typeof window.matchMedia === 'function'
    ? window.matchMedia('(prefers-reduced-motion: reduce)').matches
    : false;
const RTL_LANGS = new Set(['he', 'ar', 'fa']);

function scheduleIdle(cb: () => void): void {
  const ric = (window as unknown as { requestIdleCallback?: (fn: () => void, o?: { timeout: number }) => number })
    .requestIdleCallback;
  if (typeof ric === 'function') {
    ric(cb, { timeout: 500 });
  } else {
    window.setTimeout(cb, 32);
  }
}

function applyThemeCssColors(theme: KnitTheme): void {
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

  const metaTheme = document.querySelector<HTMLMetaElement>('meta[name="theme-color"]');
  if (metaTheme) metaTheme.content = theme.cardPrimary;
}

function applyTextureUrls(tex: KnitTextures): void {
  const root = document.documentElement.style;
  root.setProperty('--tex-page', `url("${tex.pageUrl}")`);
  root.setProperty('--tex-cream', `url("${tex.creamUrl}")`);
  root.setProperty('--tex-blue', `url("${tex.blueUrl}")`);
  root.setProperty('--tex-red', `url("${tex.redUrl}")`);
  root.setProperty('--tex-night', `url("${tex.nightUrl}")`);
  root.setProperty('--tex-band', `url("${tex.bandUrl}")`);
  root.setProperty('--tex-scroll', `url("${tex.scrollTrackUrl}")`);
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
    const pct = 3 + ((i + 0.5) / count) * 94;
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

function mountQuilt(): BakedReveal[] {
  const grid = document.getElementById('quilt-grid');
  const originEl = document.getElementById('label-origin');
  const titleEl = document.getElementById('label-title');
  const descEl = document.getElementById('label-desc');
  if (!grid || !originEl || !titleEl || !descEl) return [];

  const reveals: BakedReveal[] = [];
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
    reveals.push(createQuiltSquareReveal(canvas, item));
  });

  select(0);
  return reveals;
}

function mountPeople(): BakedReveal[] {
  const list = document.getElementById('people-grid');
  if (!list) return [];

  const reveals: BakedReveal[] = [];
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
    reveals.push(createPersonReveal(canvas, person));
  });

  return reveals;
}

interface OrnamentEntry {
  btn: HTMLButtonElement;
  canvas: HTMLCanvasElement;
  item: (typeof ORNAMENT_ITEMS)[number];
  yRatio: number;
  painted: boolean;
}

function mountOrnaments(): OrnamentEntry[] {
  const layer = document.getElementById('ornament-layer');
  const cultureEl = document.getElementById('say-culture');
  const greetingEl = document.getElementById('say-greeting');
  const nameEl = document.getElementById('say-name');
  const descEl = document.getElementById('say-desc');
  if (!layer || !cultureEl || !greetingEl || !nameEl || !descEl) return [];

  const entries: OrnamentEntry[] = [];

  const select = (idx: number) => {
    const item = ORNAMENT_ITEMS[idx];
    entries.forEach((e, bi) => e.btn.setAttribute('aria-pressed', String(bi === idx)));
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
    btn.className = reducedMotion ? 'ornament-btn on' : 'ornament-btn';
    btn.style.left = `${item.x}%`;
    btn.style.top = `${item.y}%`;
    btn.style.setProperty('--i', String(idx));
    btn.setAttribute('aria-label', `${item.name} (${item.culture}) — ${item.greeting}`);
    btn.setAttribute('aria-pressed', idx === 0 ? 'true' : 'false');

    const canvas = document.createElement('canvas');
    canvas.setAttribute('aria-hidden', 'true');
    btn.appendChild(canvas);

    btn.addEventListener('click', () => select(idx));
    layer.appendChild(btn);
    entries.push({ btn, canvas, item, yRatio: item.y / 100, painted: false });
  });

  select(0);
  return entries;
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
  let currentTextures: KnitTextures | null = null;
  let heroProgress = reducedMotion ? 1 : 0;

  // Apply instant CSS colors immediately before async blob textures finish (~5ms)
  applyThemeCssColors(activeTheme);
  const copy = readCopyFromUrl();
  applyCopy(copy);

  let themeGen = 0;
  const loadThemeTextures = async (theme: KnitTheme, updateLights: boolean) => {
    const gen = ++themeGen;
    const nextTex = await generateKnitTextures(theme);
    if (gen !== themeGen) {
      revokeKnitTextures(nextTex);
      return;
    }
    const prev = currentTextures;
    currentTextures = nextTex;
    applyTextureUrls(nextTex);
    if (updateLights || !document.getElementById('string-lights')?.hasChildNodes()) {
      mountStringLights(nextTex.bulbUrls);
    }
    revokeKnitTextures(prev);
  };
  void loadThemeTextures(activeTheme, true);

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

  // Hero artworks baked immediately for instant first paint
  const heroTitleReveal = createHeroTitleReveal(heroTitleCanvas, () => activeTheme);
  const reindeerReveal = createReindeerReveal(heroReindeerCanvas);
  const vistaReveal = createValleyVistaReveal(heroVistaCanvas);

  // Below-the-fold artworks wrapped in lazy bake-once BakedReveal controllers
  const beachReveal = createBeachPatchReveal(beachCanvas);
  const heartReveal = createHeartPatchReveal(heartCanvas);
  const quiltReveals = mountQuilt();
  const peopleReveals = mountPeople();
  const ornamentEntries = mountOrnaments();
  const treeReveal = createWorldTreeReveal(treeCanvas);
  const cabinReveal = createCabinReveal(cabinCanvas);
  const snowmanReveal = createSnowmanReveal(snowmanCanvas);
  const twentyFiveReveal = createTwentyFiveReveal(twentyFiveCanvas);

  // Lazy painter helper for static emblems and offscreen pre-baking
  let nightStaticPainted = false;
  const paintNightStatic = () => {
    if (nightStaticPainted) return;
    nightStaticPainted = true;
    drawKnittedMoon(moonCanvas);
    drawSantaSleigh(sleighCanvas);
    for (const entry of ornamentEntries) {
      if (!entry.painted) {
        entry.painted = true;
        drawOrnamentSprite(entry.canvas, entry.item);
      }
    }
  };

  let finaleStaticPainted = false;
  const paintFinaleStatic = () => {
    if (finaleStaticPainted) return;
    finaleStaticPainted = true;
    drawGiftIcon(giftCanvas);
  };

  // Pre-bake below-the-fold acts lazily when approaching viewport or idle
  const warmTasks: Array<{ el: Element; run: () => void; done?: boolean }> = [
    { el: beachCanvas, run: () => beachReveal.ensureBaked() },
    { el: heartCanvas, run: () => heartReveal.ensureBaked() },
    {
      el: document.querySelector('.act-quilt')!,
      run: () => quiltReveals.forEach((r) => r.ensureBaked()),
    },
    {
      el: document.querySelector('.act-people')!,
      run: () => peopleReveals.forEach((r) => r.ensureBaked()),
    },
    {
      el: document.querySelector('.act-world')!,
      run: () => {
        treeReveal.ensureBaked();
        paintNightStatic();
      },
    },
    {
      el: document.querySelector('.act-finale')!,
      run: () => {
        cabinReveal.ensureBaked();
        snowmanReveal.ensureBaked();
        twentyFiveReveal.ensureBaked();
        paintFinaleStatic();
      },
    },
  ];

  if (reducedMotion || !('IntersectionObserver' in window)) {
    warmTasks.forEach((t) => {
      t.done = true;
      t.run();
    });
  } else {
    const warmObserver = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (!entry.isIntersecting) continue;
          const task = warmTasks.find((t) => t.el === entry.target && !t.done);
          if (task) {
            task.done = true;
            warmObserver.unobserve(entry.target);
            scheduleIdle(task.run);
          }
        }
      },
      { rootMargin: '1400px 0px' }
    );
    warmTasks.forEach((t) => t.el && warmObserver.observe(t.el));
  }

  // Hero smooth intro animation using baked offscreen layers (< 0.5ms/frame)
  const drainWarmQueue = () => {
    const next = warmTasks.find((t) => !t.done);
    if (!next) return;
    next.done = true;
    scheduleIdle(() => {
      next.run();
      drainWarmQueue();
    });
  };

  if (reducedMotion) {
    heroProgress = 1;
    heroTitleReveal.set(1);
    reindeerReveal.set(1);
    vistaReveal.set(1);
  } else {
    const start = performance.now();
    const duration = 1200;
    const animateHero = (now: number) => {
      const t = Math.min(1, (now - start) / duration);
      heroProgress = 1 - Math.pow(1 - t, 3);
      heroTitleReveal.set(heroProgress);
      reindeerReveal.set(Math.min(1, heroProgress * 1.18));
      vistaReveal.set(Math.min(1, Math.max(0, (heroProgress - 0.08) / 0.92)));
      if (t < 1) {
        requestAnimationFrame(animateHero);
      } else {
        drainWarmQueue();
      }
    };
    requestAnimationFrame(animateHero);
  }

  // Create plunging SVG sewing needles for each `.needle-anchor`
  const needles: Record<string, SewingNeedle> = {};
  document.querySelectorAll<HTMLElement>('.needle-anchor').forEach((anchor) => {
    const key = anchor.dataset.needle;
    if (key) needles[key] = createSewingNeedle(anchor);
  });

  const sewnCanvases: Record<string, HTMLCanvasElement> = {};
  document.querySelectorAll<HTMLCanvasElement>('canvas.sewn').forEach((canvas) => {
    const key = canvas.dataset.sewn;
    if (key) sewnCanvases[key] = canvas;
  });

  const actEl = (name: string) => document.querySelector<HTMLElement>(`.act[data-act="${name}"]`);
  const actConfigs: ScrollActConfig[] = [];

  const m1 = actEl('moment1');
  if (m1) {
    actConfigs.push({
      name: 'moment1',
      el: m1,
      stage: m1.querySelector<HTMLElement>('.sticky-stage'),
      routes: [
        ...(sewnCanvases.moment1 ? [{ canvas: sewnCanvases.moment1, needle: needles.moment1, mode: 'rect' as const }] : []),
        ...(sewnCanvases.patch1 ? [{ canvas: sewnCanvases.patch1, mode: 'rect' as const, speed: 1.15 }] : []),
      ],
      onProgress: (p) => {
        beachReveal.set(Math.max(0.18, Math.min(1, p * 1.35)));
      },
    });
  }

  const m2 = actEl('moment2');
  if (m2) {
    actConfigs.push({
      name: 'moment2',
      el: m2,
      stage: m2.querySelector<HTMLElement>('.sticky-stage'),
      routes: [
        ...(sewnCanvases.moment2 ? [{ canvas: sewnCanvases.moment2, needle: needles.moment2, mode: 'rect' as const }] : []),
        ...(sewnCanvases.patch2 ? [{ canvas: sewnCanvases.patch2, mode: 'rect' as const, speed: 1.15 }] : []),
      ],
      onProgress: (p) => {
        heartReveal.set(Math.max(0.18, Math.min(1, p * 1.35)));
      },
    });
  }

  const qEl = actEl('quilt');
  if (qEl) {
    actConfigs.push({
      name: 'quilt',
      el: qEl,
      stage: qEl.querySelector<HTMLElement>('.sticky-stage'),
      routes: sewnCanvases.quilt
        ? [{ canvas: sewnCanvases.quilt, needle: needles.quilt, mode: 'rect' }]
        : [],
      onProgress: (p) => {
        for (let i = 0; i < quiltReveals.length; i++) {
          const tileP = reducedMotion ? 1 : Math.max(0.16, Math.min(1, (p * 1.45 - i * 0.045) * 1.9));
          quiltReveals[i].set(tileP);
        }
      },
    });
  }

  const pEl = actEl('people');
  if (pEl) {
    actConfigs.push({
      name: 'people',
      el: pEl,
      stage: pEl.querySelector<HTMLElement>('.sticky-stage'),
      routes: sewnCanvases.people
        ? [{ canvas: sewnCanvases.people, needle: needles.people, mode: 'people' }]
        : [],
      onProgress: (p) => {
        for (let i = 0; i < peopleReveals.length; i++) {
          const personP = reducedMotion ? 1 : Math.max(0.16, Math.min(1, (p * 1.5 - i * 0.04) * 2.0));
          peopleReveals[i].set(personP);
        }
      },
    });
  }

  const wEl = actEl('world');
  if (wEl) {
    actConfigs.push({
      name: 'world',
      el: wEl,
      stage: wEl.querySelector<HTMLElement>('.sticky-stage'),
      routes: [],
      onProgress: (p) => {
        const treeP = reducedMotion ? 1 : Math.max(0.12, Math.min(1, p * 1.5));
        if (treeP > 0 && !nightStaticPainted) paintNightStatic();
        treeReveal.set(treeP);
        for (const entry of ornamentEntries) {
          const show = reducedMotion || treeP >= entry.yRatio + 0.02;
          entry.btn.classList.toggle('on', show);
        }
      },
    });
  }

  const fEl = actEl('finale');
  if (fEl) {
    actConfigs.push({
      name: 'finale',
      el: fEl,
      stage: fEl.querySelector<HTMLElement>('.sticky-stage'),
      noExitFade: true,
      routes: sewnCanvases.finale
        ? [{ canvas: sewnCanvases.finale, needle: needles.finale, mode: 'rect' }]
        : [],
      onProgress: (p) => {
        if (p > 0 && !finaleStaticPainted) paintFinaleStatic();
        const fp = Math.max(0.18, Math.min(1, p * 1.45));
        cabinReveal.set(fp);
        snowmanReveal.set(fp);
        twentyFiveReveal.set(fp);
      },
    });
  }

  new ScrollStitchEngine(actConfigs, reducedMotion);

  // Pause off-screen CSS keyframe animations so GPU stays idle outside the viewport
  if (!reducedMotion && 'IntersectionObserver' in window) {
    const animTargets = document.querySelectorAll<HTMLElement>(
      '.hero, .act-people, .night, .act-finale'
    );
    const animObs = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          entry.target.classList.toggle('anim-paused', !entry.isIntersecting);
        }
      },
      { rootMargin: '120px 0px' }
    );
    animTargets.forEach((el) => animObs.observe(el));
  }

  // Single-canvas sprite-cached snow & gold dust engine
  const snowCanvas = document.getElementById('snow') as HTMLCanvasElement;
  const snow = startSnowEngine(snowCanvas, reducedMotion, () => activeTheme.isDarkPage);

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

  // Full re-knit theme switcher (revokes old blob URLs & re-bakes hero title)
  const selectTheme = (nextId: ThemeId) => {
    if (nextId === activeThemeId) return;
    activeThemeId = nextId;
    activeTheme = THEMES[nextId];
    applyThemeCssColors(activeTheme);
    void loadThemeTextures(activeTheme, false);
    heroTitleReveal.retheme();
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
}

if (document.getElementById('hero-title')) {
  init();
}
