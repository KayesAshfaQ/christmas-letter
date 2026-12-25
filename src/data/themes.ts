export type ThemeId = 'classic' | 'forest' | 'midnight';

export interface KnitTheme {
  id: ThemeId;
  label: string;
  swatch: [string, string, string]; // preview colors for UI swatch
  isDarkPage: boolean;
  pageBg: string;
  ink: string;
  subInk: string;
  cardPrimary: string;
  cardAccent: string;
  cardAccentDark: string;
  nightBg: string;
  inkLight: string;
  gold: string;
  goldText: string;
  goldDark: string;
  bandBg: string;
  bandPattern: string;
  bandPalm: string;
  bandTrunk: string;
  heroMerry: string;
  heroYarn: string;
  heroPine: string;
  scrollTrack: string;
  scrollThumb: string;
}

export const THEMES: Record<ThemeId, KnitTheme> = {
  classic: {
    id: 'classic',
    label: 'Classic Fair-Isle',
    swatch: ['#fdf3e7', '#1e5078', '#b41d24'],
    isDarkPage: false,
    pageBg: '#fdf3e7',
    ink: '#12304d',
    subInk: '#1e5078',
    cardPrimary: '#1e5078',
    cardAccent: '#b41d24',
    cardAccentDark: '#7d1218',
    nightBg: '#173f63',
    inkLight: '#fdf6eb',
    gold: '#e9b43a',
    goldText: '#ffe7a3',
    goldDark: '#7d5310',
    bandBg: '#1e5078',
    bandPattern: '#fdf3e7',
    bandPalm: '#3a8c54',
    bandTrunk: '#d8c3a5',
    heroMerry: '#1e5078',
    heroYarn: '#c01e26',
    heroPine: '#1e5078',
    scrollTrack: '#184163',
    scrollThumb: '#b41d24',
  },
  forest: {
    id: 'forest',
    label: 'Forest Pine',
    swatch: ['#f6f3e8', '#1b4d3e', '#a61f2d'],
    isDarkPage: false,
    pageBg: '#f6f3e8',
    ink: '#102e25',
    subInk: '#1b4d3e',
    cardPrimary: '#1b4d3e',
    cardAccent: '#a61f2d',
    cardAccentDark: '#70121c',
    nightBg: '#12332a',
    inkLight: '#fdf6eb',
    gold: '#e5b23a',
    goldText: '#ffe8a3',
    goldDark: '#734c0e',
    bandBg: '#1b4d3e',
    bandPattern: '#f6f3e8',
    bandPalm: '#5ea86b',
    bandTrunk: '#d8c3a5',
    heroMerry: '#1b4d3e',
    heroYarn: '#b42230',
    heroPine: '#1b4d3e',
    scrollTrack: '#153d31',
    scrollThumb: '#a61f2d',
  },
  midnight: {
    id: 'midnight',
    label: 'Midnight Gold',
    swatch: ['#13263d', '#1f3b5c', '#e9b43a'],
    isDarkPage: true,
    pageBg: '#13263d',
    ink: '#fdf6eb',
    subInk: '#c8def2',
    cardPrimary: '#1f3b5c',
    cardAccent: '#9e1b24',
    cardAccentDark: '#6b1017',
    nightBg: '#0c1a2b',
    inkLight: '#fdf6eb',
    gold: '#e9b43a',
    goldText: '#ffe7a3',
    goldDark: '#7d5310',
    bandBg: '#0e2036',
    bandPattern: '#ffe7a3',
    bandPalm: '#4ea876',
    bandTrunk: '#d8c3a5',
    heroMerry: '#fdf3e7',
    heroYarn: '#d93840',
    heroPine: '#ffe7a3',
    scrollTrack: '#0c1a2b',
    scrollThumb: '#e9b43a',
  },
};

export const THEME_LIST: KnitTheme[] = [
  THEMES.classic,
  THEMES.forest,
  THEMES.midnight,
];

export function isThemeId(value: string | null | undefined): value is ThemeId {
  return value === 'classic' || value === 'forest' || value === 'midnight';
}

export function readThemeFromUrl(search = window.location.search): ThemeId {
  const params = new URLSearchParams(search);
  const raw = params.get('theme')?.trim().toLowerCase();
  return isThemeId(raw) ? raw : 'classic';
}
