import { describe, expect, it } from 'vitest';
import {
  DEFAULT_COPY,
  ORNAMENT_ITEMS,
  PEOPLE_ITEMS,
  QUILT_ITEMS,
  readCopyFromUrl,
} from '../data/content';
import { THEME_LIST, THEMES, isThemeId, readThemeFromUrl } from '../data/themes';
import { hexToRgb, shade } from '../engine/knit';
import { populateWordSpans } from '../main';

function relativeLuminance(hex: string): number {
  const [r, g, b] = hexToRgb(hex).map((v) => {
    const s = v / 255;
    return s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

function contrastRatio(fgHex: string, bgHex: string): number {
  const l1 = relativeLuminance(fgHex);
  const l2 = relativeLuminance(bgHex);
  const light = Math.max(l1, l2);
  const dark = Math.min(l1, l2);
  return (light + 0.05) / (dark + 0.05);
}

describe('URL copy & theme hydration', () => {
  it('uses personalized AshfaQ defaults when query string is empty', () => {
    const copy = readCopyFromUrl('');
    expect(copy.sender).toBe('AshfaQ');
    expect(copy.greeting).toBe(DEFAULT_COPY.greeting);
    expect(copy.badge).toBe(DEFAULT_COPY.badge);
  });

  it('hydrates custom recipient, sender, badge, and messages from query params', () => {
    const copy = readCopyFromUrl(
      '?to=%20Maya%20&from=Kayes&tag=Warm+Wishes&m1=First+note&m2=Second+note'
    );
    expect(copy.greeting).toBe('Dear Maya,');
    expect(copy.sender).toBe('Kayes');
    expect(copy.badge).toBe('Warm Wishes');
    expect(copy.moment1).toBe('First note');
    expect(copy.moment2).toBe('Second note');
  });

  it('falls back to defaults when params are blank whitespace', () => {
    const copy = readCopyFromUrl('?to=%20%20&from=%20&tag=');
    expect(copy.greeting).toBe(DEFAULT_COPY.greeting);
    expect(copy.sender).toBe('AshfaQ');
    expect(copy.badge).toBe(DEFAULT_COPY.badge);
  });

  it('parses valid themes case-insensitively and falls back to classic', () => {
    expect(readThemeFromUrl('?theme=forest')).toBe('forest');
    expect(readThemeFromUrl('?theme=MIDNIGHT')).toBe('midnight');
    expect(readThemeFromUrl('?theme=classic')).toBe('classic');
    expect(readThemeFromUrl('?theme=invalid')).toBe('classic');
    expect(readThemeFromUrl('')).toBe('classic');
    expect(isThemeId('forest')).toBe(true);
    expect(isThemeId('neon')).toBe(false);
  });
});

describe('DOM word rendering & XSS safety', () => {
  it('renders malicious HTML payloads safely as plain text with preserved spaces', () => {
    const p = document.createElement('p');
    const payload = 'Hello <script>alert(1)</script> & <img src=x onerror=alert(2)> friends';
    populateWordSpans(p, payload, true);

    expect(p.querySelectorAll('script')).toHaveLength(0);
    expect(p.querySelectorAll('img')).toHaveLength(0);
    expect(p.textContent).toBe(payload);
    expect(p.querySelectorAll('span.w.in').length).toBeGreaterThanOrEqual(5);
  });
});

describe('Cultural datasets & RTL integrity', () => {
  it('contains 12 unique quilt tiles, 12 unique people, and 18 unique ornaments', () => {
    expect(QUILT_ITEMS).toHaveLength(12);
    expect(new Set(QUILT_ITEMS.map((q) => q.id)).size).toBe(12);

    expect(PEOPLE_ITEMS).toHaveLength(12);
    expect(new Set(PEOPLE_ITEMS.map((p) => p.id)).size).toBe(12);

    expect(ORNAMENT_ITEMS).toHaveLength(18);
    expect(new Set(ORNAMENT_ITEMS.map((o) => o.id)).size).toBe(18);
  });

  it('keeps all 18 ornament coordinates within safe tree bounds and includes RTL langs', () => {
    const langs = new Set(ORNAMENT_ITEMS.map((o) => o.lang));
    expect(langs.has('he')).toBe(true);
    expect(langs.has('fa')).toBe(true);
    expect(langs.has('ar')).toBe(true);

    for (const o of ORNAMENT_ITEMS) {
      expect(o.x).toBeGreaterThanOrEqual(18);
      expect(o.x).toBeLessThanOrEqual(82);
      expect(o.y).toBeGreaterThanOrEqual(15);
      expect(o.y).toBeLessThanOrEqual(80);
    }
  });

  it('keeps 44x44px ornament hitboxes non-overlapping on a 320px mobile tree (285x356.25)', () => {
    for (let i = 0; i < ORNAMENT_ITEMS.length; i++) {
      for (let j = i + 1; j < ORNAMENT_ITEMS.length; j++) {
        const a = ORNAMENT_ITEMS[i];
        const b = ORNAMENT_ITEMS[j];
        const dx = Math.abs(a.x - b.x) * 2.85;
        const dy = Math.abs(a.y - b.y) * 3.5625;
        expect(dx >= 44 || dy >= 44, `${a.id} overlaps ${b.id} (${dx.toFixed(1)}x${dy.toFixed(1)})`).toBe(true);
      }
    }
  });
});

describe('WCAG 2.1 AA contrast across all 3 knitwear themes', () => {
  for (const theme of THEME_LIST) {
    it(`meets >= 4.5:1 text contrast on all surfaces for "${theme.id}"`, () => {
      expect(contrastRatio(theme.ink, theme.pageBg)).toBeGreaterThanOrEqual(4.5);
      expect(contrastRatio(theme.subInk, theme.pageBg)).toBeGreaterThanOrEqual(4.5);
      expect(contrastRatio(theme.inkLight, theme.cardPrimary)).toBeGreaterThanOrEqual(4.5);
      expect(contrastRatio(theme.inkLight, theme.cardAccent)).toBeGreaterThanOrEqual(4.5);
      expect(contrastRatio(theme.inkLight, theme.nightBg)).toBeGreaterThanOrEqual(4.5);
      expect(contrastRatio(theme.goldText, theme.cardPrimary)).toBeGreaterThanOrEqual(4.5);
      expect(contrastRatio(theme.goldText, theme.cardAccent)).toBeGreaterThanOrEqual(4.5);
      expect(contrastRatio(theme.heroMerry, theme.pageBg)).toBeGreaterThanOrEqual(4.5);
    });
  }

  it('exports all 3 expected themes in THEMES map', () => {
    expect(Object.keys(THEMES)).toEqual(['classic', 'forest', 'midnight']);
  });
});

describe('Knit color helpers', () => {
  it('converts 3-digit and 6-digit hex colors and clamps shaded channels', () => {
    expect(hexToRgb('#fff')).toEqual([255, 255, 255]);
    expect(hexToRgb('#1e5078')).toEqual([30, 80, 120]);
    expect(shade('#000000', -50)).toBe('rgb(0, 0, 0)');
    expect(shade('#ffffff', 50)).toBe('rgb(255, 255, 255)');
  });

  it('parses rgb(...) strings safely in shade() without producing NaN', () => {
    expect(shade('rgb(200, 100, 50)', -18)).toBe('rgb(182, 82, 32)');
    expect(shade('rgb(5, 250, 100)', 20)).toBe('rgb(25, 255, 120)');
  });
});
